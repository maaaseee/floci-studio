//go:build windows
package main

import (
	"os/exec"
	"syscall"
)

// hideConsoleWindow configura los atributos de creación del subproceso en Windows
// para que se ejecute de forma 100% invisible en segundo plano, sin abrir terminales.
func hideConsoleWindow(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{
		HideWindow:    true,
		CreationFlags: 0x08000000, // CREATE_NO_WINDOW (Constante de la API de Windows)
	}
}
