//go:build !windows
package main

import (
	"os/exec"
)

// hideConsoleWindow no realiza ninguna acción en sistemas no-Windows (macOS y Linux)
// dado que en dichos entornos los subprocesos de consola no abren ventanas flotantes.
func hideConsoleWindow(cmd *exec.Cmd) {}
