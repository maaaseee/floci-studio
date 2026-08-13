package main

import (
	"net"
	"os/exec"
	"runtime"
	"strings"
	"time"
)

// CheckEmulatorStatus verifica si el emulador Floci-az está activo y aceptando conexiones.
// Realiza un chequeo TCP rápido en el puerto 4577 (Azurite/Floci-az) y, de manera complementaria,
// consulta si el contenedor Docker 'floci-az' está en estado 'running'.
func (a *App) CheckEmulatorStatus() bool {
	// 1. Chequeo TCP rápido
	conn, err := net.DialTimeout("tcp", "127.0.0.1:4577", 800*time.Millisecond)
	if err == nil {
		conn.Close()
		a.writeLog("HEALTH", "Chequeo TCP exitoso en puerto 4577. Emulador en línea.")
		return true
	}

	// 2. Chequeo de contenedor Docker 'floci-az' corriendo
	var cmd *exec.Cmd
	if runtime.GOOS == "windows" {
		cmd = exec.Command("powershell", "-Command", "docker ps --filter \"name=floci-az\" --filter \"status=running\" --format \"{{.Names}}\"")
	} else {
		cmd = exec.Command("bash", "-c", "docker ps --filter 'name=floci-az' --filter 'status=running' --format '{{.Names}}'")
	}
	hideConsoleWindow(cmd)
	out, err := cmd.Output()
	if err == nil && strings.Contains(string(out), "floci-az") {
		a.writeLog("HEALTH", "El puerto 4577 no responde, pero el contenedor docker 'floci-az' está marcado como RUNNING.")
		return true
	}

	a.writeLog("HEALTH", "El emulador está inactivo (puerto 4577 cerrado y contenedor Docker 'floci-az' no detectado o apagado).")
	return false
}

// StartEmulator intenta iniciar el emulador Floci-az.
// Si existe un contenedor de docker 'floci-az' (sea apagado o no), ejecuta 'docker start floci-az'.
// Si no existe, realiza un fallback al comando CLI 'floci start'.
func (a *App) StartEmulator() string {
	a.writeLog("EMULATOR", "Iniciando comando para levantar el emulador...")

	// 1. Verificar si el contenedor docker 'floci-az' existe (apagado o corriendo)
	var cmdCheck *exec.Cmd
	if runtime.GOOS == "windows" {
		cmdCheck = exec.Command("powershell", "-Command", "docker ps -a --filter \"name=floci-az\" --format \"{{.Names}}\"")
	} else {
		cmdCheck = exec.Command("bash", "-c", "docker ps -a --filter 'name=floci-az' --format '{{.Names}}'")
	}
	hideConsoleWindow(cmdCheck)
	out, err := cmdCheck.Output()
	hasDockerContainer := err == nil && strings.Contains(string(out), "floci-az")

	var cmdStart *exec.Cmd
	if hasDockerContainer {
		a.writeLog("EMULATOR", "Se detectó el contenedor Docker 'floci-az'. Ejecutando 'docker start'...")
		if runtime.GOOS == "windows" {
			cmdStart = exec.Command("powershell", "-Command", "docker start floci-az")
		} else {
			cmdStart = exec.Command("bash", "-c", "docker start floci-az")
		}
	} else {
		a.writeLog("EMULATOR", "No se encontró un contenedor docker. Usando fallback 'floci start'...")
		if runtime.GOOS == "windows" {
			cmdStart = exec.Command("powershell", "-Command", "Start-Process floci -ArgumentList 'start' -WindowStyle Hidden")
		} else {
			cmdStart = exec.Command("bash", "-c", "floci start &")
		}
	}
	hideConsoleWindow(cmdStart)

	startErr := cmdStart.Start()
	if startErr != nil {
		a.writeLog("EMULATOR", "Error al ejecutar el comando de inicio: "+startErr.Error())
		return "error: " + startErr.Error()
	}

	a.writeLog("EMULATOR", "Comando de inicio enviado. Esperando respuesta del puerto (máx 5 segundos)...")
	for i := 0; i < 5; i++ {
		time.Sleep(1 * time.Second)
		if a.CheckEmulatorStatus() {
			return "ok"
		}
	}

	return "timeout: el emulador tardó demasiado en responder. Revisa si Docker Desktop está encendido."
}
