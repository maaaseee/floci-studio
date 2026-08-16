package main



// writeLog escribe logs formateados con timestamp en un archivo local en disco.
// Prioriza guardar los logs en el directorio raíz de la aplicación ("studio-execution.log")
// para que el usuario pueda consultarlos de inmediato. Si falla, hace fallback al home.
func (a *App) writeLog(level string, message string) {
	// No-op: Se eliminaron los logs persistentes en archivo para evitar la creación de studio-execution.log
}
