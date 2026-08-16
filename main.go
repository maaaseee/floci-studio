package main

import (
	"embed"
	"os"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
)

//go:embed all:frontend
var assets embed.FS

func main() {
	// Desactivar sugerencias de texto, corrector ortográfico y autocompletado nativo de WebView2 en Windows
	os.Setenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", "--disable-features=AutofillKeyboardAccessory,WebviewAutofill --disable-spellcheck")

	// 1. Crear una instancia de la estructura App que tiene la lógica de backend
	app := NewApp()

	// 2. Configurar y arrancar Wails
	err := wails.Run(&options.App{
		Title:            "Floci-az Studio - Learning Terminal",
		WindowStartState: options.Maximised,
		Width:            1024,
		Height:           720,
		AssetServer: &assetserver.Options{
			Assets: assets,
		},
		BackgroundColour: &options.RGBA{R: 27, G: 38, B: 59, A: 1},
		OnStartup:        app.startup,
		Bind: []interface{}{
			app,
		},
	})

	if err != nil {
		println("Error:", err.Error())
	}
}
