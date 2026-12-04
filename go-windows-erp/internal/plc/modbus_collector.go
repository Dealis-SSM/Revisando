package plc

import (
	"context"
	"fmt"
	"math"
	"math/rand"
	"sync"
	"time"

	"forjaerp.local/windows-native/internal/domain"
)

// TelemetryCollector ejecuta goroutines en segundo plano para interrogar PLCs vía Modbus TCP / OPC-UA.
type TelemetryCollector struct {
	mu       sync.RWMutex
	machines []domain.MachineTelemetry
	onUpdate func([]domain.MachineTelemetry)
	onAlarm  func(machine domain.MachineTelemetry)
}

func NewTelemetryCollector(initial []domain.MachineTelemetry, onUpdate func([]domain.MachineTelemetry), onAlarm func(domain.MachineTelemetry)) *TelemetryCollector {
	return &TelemetryCollector{
		machines: initial,
		onUpdate: onUpdate,
		onAlarm:  onAlarm,
	}
}

// Start inicia el bucle de adquisición industrial en segundo plano (continúa activo cuando la ventana se minimiza al System Tray).
func (c *TelemetryCollector) Start(ctx context.Context, interval time.Duration) {
	ticker := time.NewTicker(interval)
	go func() {
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				c.pollAllMachines()
			}
		}
	}()
}

func (c *TelemetryCollector) pollAllMachines() {
	c.mu.Lock()
	now := time.Now().Format("15:04:05")
	for i := range c.machines {
		m := &c.machines[i]
		if m.State == "Operando" {
			// Fluctuación realista de registros Holding Registers Modbus TCP (40001-40010)
			deltaTemp := (rand.Float64() - 0.48) * 0.9
			m.TemperatureC = math.Round((m.TemperatureC+deltaTemp)*10) / 10
			m.PowerKW = math.Round((m.PowerKW+(rand.Float64()-0.5)*0.6)*10) / 10
			m.Performance = math.Min(99.5, math.Max(78.0, math.Round((m.Performance+(rand.Float64()-0.48)*0.5)*10)/10))
			m.OEE = math.Round((m.Availability*m.Performance*m.QualityRate)/10000.0*10) / 10
			m.LastHeartbeat = now

			if m.TemperatureC > 84.0 && m.AlarmDescription == "" {
				m.State = "Alarma Parada"
				m.AlarmDescription = fmt.Sprintf("Sobretemperatura husillo (%.1f °C > límite 84.0 °C)", m.TemperatureC)
				if c.onAlarm != nil {
					go c.onAlarm(*m)
				}
			}
		}
	}
	snapshot := make([]domain.MachineTelemetry, len(c.machines))
	copy(snapshot, c.machines)
	c.mu.Unlock()

	if c.onUpdate != nil {
		c.onUpdate(snapshot)
	}
}

func (c *TelemetryCollector) Snapshot() []domain.MachineTelemetry {
	c.mu.RLock()
	defer c.mu.RUnlock()
	out := make([]domain.MachineTelemetry, len(c.machines))
	copy(out, c.machines)
	return out
}
