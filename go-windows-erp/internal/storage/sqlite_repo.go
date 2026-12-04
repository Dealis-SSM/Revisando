package storage

import (
	"database/sql"
	"fmt"
	"io"
	"os"
	"sync"

	"forjaerp.local/windows-native/internal/domain"
	_ "modernc.org/sqlite"
)

type SQLiteRepository struct {
	mu     sync.RWMutex
	db     *sql.DB
	dbPath string
}

func NewSQLiteRepository(dbPath string) (*SQLiteRepository, error) {
	dsn := fmt.Sprintf("file:%s?_pragma=journal_mode(WAL)&_pragma=synchronous(NORMAL)&_pragma=foreign_keys(ON)&_pragma=busy_timeout(5000)", dbPath)
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, fmt.Errorf("error abriendo SQLite local: %w", err)
	}
	repo := &SQLiteRepository{db: db, dbPath: dbPath}
	if err := repo.runMigrations(); err != nil {
		return nil, err
	}
	return repo, nil
}

func (r *SQLiteRepository) runMigrations() error {
	schema := `
	CREATE TABLE IF NOT EXISTS work_orders (
		id TEXT PRIMARY KEY,
		code TEXT UNIQUE NOT NULL,
		product_sku TEXT NOT NULL,
		product_name TEXT NOT NULL,
		client_name TEXT NOT NULL,
		machine_id TEXT NOT NULL,
		machine_name TEXT NOT NULL,
		batch_code TEXT NOT NULL,
		target_qty INTEGER NOT NULL,
		produced_qty INTEGER NOT NULL DEFAULT 0,
		scrap_qty INTEGER NOT NULL DEFAULT 0,
		priority TEXT NOT NULL,
		status TEXT NOT NULL,
		due_date TEXT NOT NULL,
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);
	CREATE TABLE IF NOT EXISTS inventory_items (
		sku TEXT PRIMARY KEY,
		name TEXT NOT NULL,
		category TEXT NOT NULL,
		stock_current REAL NOT NULL DEFAULT 0,
		stock_min REAL NOT NULL DEFAULT 0,
		unit TEXT NOT NULL,
		location TEXT NOT NULL,
		unit_cost_usd REAL NOT NULL DEFAULT 0,
		supplier TEXT NOT NULL,
		updated_at TEXT NOT NULL
	);
	CREATE TABLE IF NOT EXISTS productos_estrumetal (
		id INTEGER PRIMARY KEY,
		nombre TEXT NOT NULL,
		etiqueta TEXT NOT NULL,
		volumen TEXT NOT NULL,
		alambre_2 REAL DEFAULT 0,
		alambre_3 REAL DEFAULT 0,
		alambre_4 REAL DEFAULT 0,
		alambre_5 REAL DEFAULT 0,
		varilla_6 REAL DEFAULT 0,
		varilla_9 REAL DEFAULT 0,
		galv_8 REAL DEFAULT 0,
		galv_10 REAL DEFAULT 0,
		galv_12 REAL DEFAULT 0,
		material_pen REAL NOT NULL,
		ht_cotizar REAL NOT NULL,
		desgaste_uso_100 REAL NOT NULL,
		ci_unit REAL NOT NULL,
		costo_unit REAL NOT NULL,
		piso_variable REAL NOT NULL,
		precio_lista REAL NOT NULL,
		precio_markup_jefe REAL NOT NULL,
		estado TEXT NOT NULL
	);
	CREATE TABLE IF NOT EXISTS clientes_sunat (
		id INTEGER PRIMARY KEY,
		razon_social TEXT NOT NULL,
		ruc TEXT NOT NULL,
		facturas_n INTEGER DEFAULT 0,
		facturado_hist REAL DEFAULT 0,
		vencido_hoy REAL DEFAULT 0,
		dias_pago_prom REAL DEFAULT 0,
		semaforo TEXT NOT NULL,
		estado_cuenta TEXT NOT NULL,
		avisos TEXT NOT NULL
	);
	CREATE TABLE IF NOT EXISTS calendario_ferias_peru (
		id INTEGER PRIMARY KEY,
		evento TEXT NOT NULL,
		fecha_inicio INTEGER,
		fecha_fin INTEGER,
		fechas_dias TEXT,
		periodo TEXT,
		disponibilidad TEXT,
		ciudad TEXT,
		sede TEXT,
		sector TEXT,
		encaje TEXT,
		rol TEXT,
		objetivo TEXT,
		organizador TEXT,
		costo_acceso TEXT,
		estado TEXT,
		fecha_verificada TEXT,
		fuente TEXT
	);
	CREATE TABLE IF NOT EXISTS pendientes_celindi (
		id INTEGER PRIMARY KEY,
		pendiente TEXT NOT NULL,
		area TEXT NOT NULL,
		prioridad TEXT NOT NULL,
		deadline INTEGER,
		estado TEXT NOT NULL,
		fuente TEXT,
		notas TEXT
	);
	CREATE TABLE IF NOT EXISTS facturas_pendientes_emitir (
		id TEXT PRIMARY KEY,
		codigo_orden_cotiz TEXT NOT NULL,
		cliente_id INTEGER NOT NULL,
		razon_social TEXT NOT NULL,
		ruc TEXT NOT NULL,
		concepto_producto TEXT NOT NULL,
		origen TEXT NOT NULL,
		condicion_pago TEXT NOT NULL,
		dias_credito INTEGER NOT NULL DEFAULT 30,
		total_facturar_pen REAL NOT NULL,
		detraccion_pct REAL NOT NULL DEFAULT 10,
		neto_cobrar_pen REAL NOT NULL,
		puede_emitir INTEGER NOT NULL DEFAULT 1,
		bloqueo_motivo TEXT,
		deuda_vencida_cliente_pen REAL DEFAULT 0
	);
	CREATE TABLE IF NOT EXISTS facturas_emitidas_credito (
		id TEXT PRIMARY KEY,
		serie_numero TEXT UNIQUE NOT NULL,
		cliente_id INTEGER NOT NULL,
		razon_social TEXT NOT NULL,
		ruc TEXT NOT NULL,
		concepto TEXT NOT NULL,
		fecha_emision TEXT NOT NULL,
		fecha_vencimiento TEXT NOT NULL,
		fecha_pago_real TEXT,
		condicion_credito TEXT NOT NULL,
		dias_credito_pactado INTEGER NOT NULL DEFAULT 30,
		dias_demora_pago INTEGER DEFAULT 0,
		dias_vencido_hoy INTEGER DEFAULT 0,
		importe_total_pen REAL NOT NULL,
		importe_neto_pen REAL NOT NULL,
		monto_pagado_pen REAL NOT NULL DEFAULT 0,
		saldo_debe_pen REAL NOT NULL,
		estado TEXT NOT NULL,
		medio_pago TEXT,
		nro_operacion TEXT
	);
	`
	_, err := r.db.Exec(schema)
	return err
}

func (r *SQLiteRepository) RegistrarCobroFactura(facturaID string, montoAbono float64, fechaPago string, medioPago string, nroOperacion string) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	tx, err := r.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	_, err = tx.Exec(`
		UPDATE facturas_emitidas_credito
		SET monto_pagado_pen = monto_pagado_pen + ?,
		    saldo_debe_pen = MAX(0, saldo_debe_pen - ?),
		    estado = CASE WHEN (saldo_debe_pen - ?) <= 0.01 THEN 'Pagada' ELSE 'Pago Parcial' END,
		    fecha_pago_real = ?,
		    medio_pago = ?,
		    nro_operacion = ?
		WHERE id = ?
	`, montoAbono, montoAbono, montoAbono, fechaPago, medioPago, nroOperacion, facturaID)
	if err != nil {
		return err
	}
	return tx.Commit()
}

func (r *SQLiteRepository) SearchFeriasPeru(query string, periodo string, sector string, soloEncajeAlto bool, soloPuedoIr bool) ([]domain.FeriaPeruEvent, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	sqlStr := `SELECT id, evento, COALESCE(fecha_inicio,0), COALESCE(fecha_fin,0), fechas_dias, periodo, disponibilidad, ciudad, sede, sector, encaje, rol, objetivo, organizador, costo_acceso, estado, fecha_verificada, fuente FROM calendario_ferias_peru WHERE 1=1`
	var args []interface{}

	if query != "" {
		sqlStr += ` AND (LOWER(evento) LIKE LOWER(?) OR LOWER(sede) LIKE LOWER(?) OR LOWER(organizador) LIKE LOWER(?) OR LOWER(objetivo) LIKE LOWER(?))`
		q := "%" + query + "%"
		args = append(args, q, q, q, q)
	}
	if periodo != "" && periodo != "Todas" {
		sqlStr += ` AND periodo = ?`
		args = append(args, periodo)
	}
	if sector != "" {
		sqlStr += ` AND sector = ?`
		args = append(args, sector)
	}
	if soloEncajeAlto {
		sqlStr += ` AND encaje = 'Alto'`
	}
	if soloPuedoIr {
		sqlStr += ` AND (disponibilidad LIKE 'SÍ%' OR disponibilidad LIKE 'Parcial%')`
	}
	sqlStr += ` ORDER BY fecha_inicio ASC`

	rows, err := r.db.Query(sqlStr, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var result []domain.FeriaPeruEvent
	for rows.Next() {
		var f domain.FeriaPeruEvent
		if err := rows.Scan(&f.ID, &f.Evento, &f.FechaInicioUnix, &f.FechaFinUnix, &f.FechasDias, &f.Periodo, &f.Disponibilidad, &f.Ciudad, &f.Sede, &f.Sector, &f.Encaje, &f.Rol, &f.Objetivo, &f.Organizador, &f.CostoAcceso, &f.Estado, &f.FechaVerificada, &f.FuenteURL); err == nil {
			result = append(result, f)
		}
	}
	return result, nil
}

func (r *SQLiteRepository) BackupDatabaseToFile(destPath string) error {
	r.mu.RLock()
	defer r.mu.RUnlock()
	if _, err := r.db.Exec(`PRAGMA wal_checkpoint(FULL);`); err != nil {
		return err
	}
	srcFile, err := os.Open(r.dbPath)
	if err != nil {
		return err
	}
	defer srcFile.Close()
	dstFile, err := os.Create(destPath)
	if err != nil {
		return err
	}
	defer dstFile.Close()
	_, err = io.Copy(dstFile, srcFile)
	return err
}

func (r *SQLiteRepository) Close() error {
	return r.db.Close()
}

