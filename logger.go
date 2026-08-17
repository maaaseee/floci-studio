package main

import (
	"fmt"
	"os"
	"path/filepath"
	"time"
)

// writeLog escribe logs formateados con timestamp en un archivo en la carpeta de la app en el home del usuario (~/.floci-studio/studio-execution.log).
func (a *App) writeLog(level string, message string) {
	home, err := os.UserHomeDir()
	if err != nil {
		return
	}
	dir := filepath.Join(home, ".floci-studio")
	// Asegurar que el directorio .floci-studio existe
	_ = os.MkdirAll(dir, 0755)

	logFile := filepath.Join(dir, "studio-execution.log")
	f, err := os.OpenFile(logFile, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0644)
	if err != nil {
		return
	}
	defer f.Close()

	timestamp := time.Now().Format("2006-01-02 15:04:05")
	_, _ = fmt.Fprintf(f, "[%s] [%s] %s\n", timestamp, level, message)
}
