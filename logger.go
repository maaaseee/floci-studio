package main

import (
	"fmt"
	"os"
	"path/filepath"
	"time"
)

// writeLog escribe logs formateados con timestamp en un archivo local en disco.
// Prioriza guardar los logs en el directorio raíz de la aplicación ("studio-execution.log")
// para que el usuario pueda consultarlos de inmediato. Si falla, hace fallback al home.
func (a *App) writeLog(level string, message string) {
	logPath := "studio-execution.log"
	f, err := os.OpenFile(logPath, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0644)
	if err != nil {
		// Fallback si no hay permisos de escritura en la carpeta raíz
		home, errHome := os.UserHomeDir()
		if errHome != nil {
			home = os.TempDir()
		}
		logDir := filepath.Join(home, ".floci-studio")
		_ = os.MkdirAll(logDir, 0755)
		logPath = filepath.Join(logDir, "studio-execution.log")
		f, err = os.OpenFile(logPath, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0644)
		if err != nil {
			return
		}
	}
	defer f.Close()

	timestamp := time.Now().Format("2006-01-02 15:04:05")
	logLine := fmt.Sprintf("[%s] [%s] %s\n", timestamp, level, message)
	_, _ = f.WriteString(logLine)
}
