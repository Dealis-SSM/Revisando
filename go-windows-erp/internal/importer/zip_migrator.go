package importer

import (
	"archive/zip"
	"fmt"
	"io"
	"path/filepath"
	"regexp"
	"strings"

	"forjaerp.local/windows-native/internal/domain"
)

var (
	reCreateTable = regexp.MustCompile(`(?i)CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[\"\x60\[]?([a-zA-Z0-9_]+)[\"\x60\]]?`)
	reStructOrCls = regexp.MustCompile(`(?i)(?:type\s+([A-Z][a-zA-Z0-9_]+)\s+struct|class\s+([A-Z][a-zA-Z0-9_]+)|interface\s+([A-Z][a-zA-Z0-9_]+))`)
)

// AnalyzeAndMigrateZip inspecciona un archivo .ZIP del sistema previo de la fábrica y genera módulos Go + Gio UI equivalentes.
func AnalyzeAndMigrateZip(zipFilePath string) ([]domain.ImportedZipModule, error) {
	r, err := zip.OpenReader(zipFilePath)
	if err != nil {
		return nil, fmt.Errorf("no se pudo abrir el archivo .zip: %w", err)
	}
	defer r.Close()

	var modules []domain.ImportedZipModule
	for _, f := range r.File {
		if f.FileInfo().IsDir() {
			continue
		}
		ext := strings.ToLower(filepath.Ext(f.Name))
		base := filepath.Base(f.Name)

		var content string
		if f.UncompressedSize64 < 512*1024 {
			rc, err := f.Open()
			if err == nil {
				buf, _ := io.ReadAll(rc)
				content = string(buf)
				rc.Close()
			}
		}

		switch ext {
		case ".sql":
			matches := reCreateTable.FindAllStringSubmatch(content, -1)
			var tables []string
			for _, m := range matches {
				if len(m) > 1 {
					tables = append(tables, m[1])
				}
			}
			if len(tables) == 0 {
				tables = []string{strings.TrimSuffix(base, ext)}
			}
			modules = append(modules, domain.ImportedZipModule{
				Name:           fmt.Sprintf("Esquema SQL (%s)", base),
				SourcePath:     f.Name,
				DetectedType:   "Tabla SQL",
				FieldsOrRoutes: tables,
				GeneratedGoPkg: fmt.Sprintf("internal/storage/migrated_%s.go", sanitizeIdent(base)),
			})
		case ".go", ".ts", ".tsx", ".js", ".py", ".cs", ".php":
			matches := reStructOrCls.FindAllStringSubmatch(content, -1)
			var symbols []string
			for _, m := range matches {
				for _, group := range m[1:] {
					if group != "" {
						symbols = append(symbols, group)
					}
				}
			}
			if len(symbols) == 0 {
				symbols = []string{strings.TrimSuffix(base, ext)}
			}
			modules = append(modules, domain.ImportedZipModule{
				Name:           strings.TrimSuffix(base, ext),
				SourcePath:     f.Name,
				DetectedType:   "Módulo / Controlador",
				FieldsOrRoutes: symbols,
				GeneratedGoPkg: fmt.Sprintf("internal/ui/migrated_%s_view.go", sanitizeIdent(base)),
			})
		}
	}
	return modules, nil
}

func sanitizeIdent(name string) string {
	ext := filepath.Ext(name)
	clean := strings.ToLower(strings.TrimSuffix(name, ext))
	re := regexp.MustCompile(`[^a-z0-9_]+`)
	return re.ReplaceAllString(clean, "_")
}
