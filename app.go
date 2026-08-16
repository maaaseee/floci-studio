package main

import (
	"context"
	"fmt"
	"os/exec"
	"runtime"
	"strings"

	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

// DefaultFlociConnectionString es la cadena de conexión PÚBLICA oficial de Azurite/Floci-az.
// Esta AccountKey está documentada públicamente por Microsoft y NO es un secreto de producción.
// Referencia: https://learn.microsoft.com/azure/storage/common/storage-use-azurite#well-known-storage-account-and-key
const DefaultFlociConnectionString = "DefaultEndpointsProtocol=http;AccountName=devstoreaccount1;AccountKey=Eby8vdM0gYhg5KBndGypW19voHm3OPBdownVLnnE4rNs6SPhmGLN6mX0sgWye16XPx1Dfg0BC3D3IRUtz6d1w==;BlobEndpoint=http://127.0.0.1:4577/devstoreaccount1;"

// App struct representa el backend de Wails
type App struct {
	ctx              context.Context
	connectionString string
}

// NewApp crea una nueva instancia de App
func NewApp() *App {
	return &App{}
}

// startup se ejecuta al iniciar la aplicación Wails
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
	a.writeLog("INFO", "Iniciando Floci-az Studio...")

	// Intentamos descubrir el connection string dinámico con "floci az env"
	connStr, err := a.discoverConnectionString()
	if err == nil && connStr != "" {
		a.connectionString = connStr
		a.writeLog("INFO", "Connection String dinámica leída con éxito: "+connStr)
	} else {
		// Fallback hardcodeado oficial si el comando falla o no está en el PATH
		a.connectionString = DefaultFlociConnectionString
		a.writeLog("WARNING", fmt.Sprintf("Fallo al ejecutar 'floci az env' (%v). Usando Connection String pública por defecto.", err))
	}
}

// GetConnectionString retorna la cadena de conexión activa
func (a *App) GetConnectionString() string {
	return a.connectionString
}

// CheckFlociInstalled verifica si la herramienta CLI 'floci' o 'floci-az' está instalada en el PATH del sistema.
func (a *App) CheckFlociInstalled() bool {
	return a.checkCommandExists("floci") || a.checkCommandExists("floci-az")
}

// checkCommandExists valida la existencia de un comando en la shell del sistema.
func (a *App) checkCommandExists(name string) bool {
	var cmd *exec.Cmd
	if runtime.GOOS == "windows" {
		// Get-Command en PowerShell es mucho más preciso detectando scripts de Python en PATH de usuario
		cmd = exec.Command("powershell", "-Command", "Get-Command "+name)
	} else {
		cmd = exec.Command("which", name)
	}
	hideConsoleWindow(cmd)
	out, err := cmd.CombinedOutput()
	if err == nil {
		a.writeLog("SYSTEM", fmt.Sprintf("Comando '%s' encontrado en el PATH. Detalle: %s", name, strings.TrimSpace(string(out))))
		return true
	} else {
		a.writeLog("SYSTEM", fmt.Sprintf("Get-Command falló para '%s'. Err: %v | Salida: %s", name, err, strings.TrimSpace(string(out))))
	}

	// Segundo chequeo ejecutando directamente con --help
	var cmd2 *exec.Cmd
	if runtime.GOOS == "windows" {
		cmd2 = exec.Command("powershell", "-Command", name+" --help")
	} else {
		cmd2 = exec.Command("bash", "-c", name+" --help")
	}
	hideConsoleWindow(cmd2)
	out2, err2 := cmd2.CombinedOutput()
	if err2 == nil {
		a.writeLog("SYSTEM", fmt.Sprintf("Comando '%s --help' ejecutado con éxito. Salida: %s", name, strings.TrimSpace(string(out2))))
		return true
	} else {
		a.writeLog("SYSTEM", fmt.Sprintf("Fallo al ejecutar '%s --help'. Err: %v | Salida: %s", name, err2, strings.TrimSpace(string(out2))))
	}

	return false
}

// OpenOfficialWebsite abre el navegador del sistema con la URL oficial de floci-az.
func (a *App) OpenOfficialWebsite() {
	if a.ctx != nil {
		wailsRuntime.BrowserOpenURL(a.ctx, "https://floci.io/az/")
	}
}

// OpenURL abre cualquier URL en el navegador del sistema.
func (a *App) OpenURL(url string) {
	if a.ctx != nil {
		wailsRuntime.BrowserOpenURL(a.ctx, url)
	}
}

