package main

import (
	"fmt"
	"os/exec"
	"runtime"
	"strings"
)

// discoverConnectionString ejecuta el comando CLI de floci para obtener el connection string
func (a *App) discoverConnectionString() (string, error) {
	var cmd *exec.Cmd
	if runtime.GOOS == "windows" {
		cmd = exec.Command("powershell", "-Command", "floci az env")
	} else {
		cmd = exec.Command("bash", "-c", "floci az env")
	}
	hideConsoleWindow(cmd)

	out, err := cmd.Output()
	if err != nil {
		return "", err
	}

	raw := strings.TrimSpace(string(out))
	if raw == "" {
		return "", fmt.Errorf("salida vacía de floci az env")
	}

	// Separar la salida por saltos de línea para procesar únicamente la línea de exportación
	// y descartar comentarios tipo "# Run: eval $(floci az env)"
	lines := strings.Split(raw, "\n")
	var envLine string
	for _, l := range lines {
		trimmed := strings.TrimSpace(l)
		if strings.Contains(trimmed, "AZURE_STORAGE_CONNECTION_STRING") {
			envLine = trimmed
			break
		}
	}
	if envLine == "" {
		// Fallback por si la salida no contiene la variable explícita
		envLine = strings.TrimSpace(lines[0])
	}

	idx := strings.Index(envLine, "=")
	if idx == -1 {
		return envLine, nil
	}

	val := envLine[idx+1:]
	// Quitar comillas externas y espacios que vienen de la definición de variable
	val = strings.Trim(val, `"' `)

	// Asegurar que termine con punto y coma ';'
	if !strings.HasSuffix(val, ";") {
		val += ";"
	}

	return val, nil
}
