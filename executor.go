package main

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"runtime"
	"strings"
)

// isCommandSafe verifica que el comando comience con 'az' y no contenga caracteres
// de inyección de shell o redirección, permitiendo cualquier comando az válido pero protegiendo el sistema.
func isCommandSafe(command string) (bool, string) {
	trimmed := strings.TrimSpace(command)
	lower := strings.ToLower(trimmed)

	// Prepend "az " if the user typed the command without it (since the terminal prompt already has "az >")
	if !strings.HasPrefix(lower, "az ") && !strings.HasPrefix(lower, "az\t") && lower != "az" {
		trimmed = "az " + trimmed
		lower = "az " + strings.ToLower(trimmed)
	}

	if !strings.HasPrefix(lower, "az ") && !strings.HasPrefix(lower, "az\t") && lower != "az" {
		return false, "El comando debe comenzar con 'az '"
	}

	// Caracteres prohibidos por seguridad para evitar encadenamiento
	forbidden := []string{";", "&", "|", "\n", "\r", "`", "$", "<", ">"}
	for _, char := range forbidden {
		if strings.Contains(trimmed, char) {
			return false, fmt.Sprintf("Carácter no permitido '%s' detectado por seguridad", char)
		}
	}

	return true, ""
}

// ExecuteAzureCommand traduce comandos de la CLI de Azure a peticiones HTTP directas al emulador Floci-az.
func (a *App) ExecuteAzureCommand(command string) (map[string]interface{}, error) {
	result := make(map[string]interface{})
	result["success"] = false
	result["commandExecuted"] = command

	command = strings.TrimSpace(command)
	if command == "" {
		return nil, fmt.Errorf("el comando está vacío")
	}

	// VALIDAR SEGURIDAD
	if safe, errMsg := isCommandSafe(command); !safe {
		result["error"] = errMsg
		result["output"] = errMsg
		return result, nil
	}

	// Normalizar el comando quitando "az " inicial
	cleanCmd := command
	if strings.HasPrefix(cleanCmd, "az ") {
		cleanCmd = cleanCmd[3:]
	} else if strings.HasPrefix(cleanCmd, "az\t") {
		cleanCmd = cleanCmd[3:]
	}

	// Extraer argumentos clave
	args := strings.Fields(cleanCmd)
	argsMap := make(map[string]string)
	for i := 0; i < len(args); i++ {
		if (strings.HasPrefix(args[i], "--") || strings.HasPrefix(args[i], "-")) && i+1 < len(args) {
			key := args[i]
			val := args[i+1]
			// Quitar comillas simples o dobles
			val = strings.Trim(val, `"'`)
			
			// Normalizar abreviaciones comunes de Azure CLI
			if key == "-n" {
				key = "--name"
			} else if key == "-g" {
				key = "--resource-group"
			} else if key == "-l" {
				key = "--location"
			}
			
			argsMap[key] = val
		}
	}

	var method string
	var url string
	var bodyStr string
	var err error
	found := false

	// Despachar según el tipo de comando
	lowerCmd := strings.ToLower(cleanCmd)

	// Ejecutar directamente si se trata de un comando de ayuda o versión
	if lowerCmd == "version" || lowerCmd == "--version" || strings.Contains(lowerCmd, "help") || strings.HasSuffix(lowerCmd, " -h") || lowerCmd == "-h" {
		var cmd *exec.Cmd
		if runtime.GOOS == "windows" {
			cmd = exec.Command("powershell", "-Command", "az "+cleanCmd)
		} else {
			cmd = exec.Command("bash", "-c", "az "+cleanCmd)
		}
		hideConsoleWindow(cmd)
		out, err := cmd.CombinedOutput()
		if err != nil {
			result["success"] = false
			result["output"] = string(out)
			result["error"] = err.Error()
			return result, nil
		}
		result["success"] = true
		result["output"] = string(out)
		return result, nil
	}

	// Buscar traductor registrado
	for _, cmdDef := range commandRegistry {
		if cmdDef.Matcher(lowerCmd) {
			method, url, bodyStr, err = cmdDef.Translator(cleanCmd, argsMap)
			if err != nil {
				result["error"] = err.Error()
				return result, nil
			}
			found = true
			break
		}
	}

	if !found {
		result["error"] = "Comando no soportado en modo REST"
		result["output"] = "El comando requiere traducción a REST. Por favor utiliza los comandos sugeridos en el recetario."
		return result, nil
	}

	a.writeLog("REST-CMD", fmt.Sprintf("Ejecutando REST %s -> %s", method, url))

	// Realizar la petición HTTP
	var req *http.Request
	if bodyStr != "" {
		req, err = http.NewRequest(method, url, strings.NewReader(bodyStr))
	} else {
		req, err = http.NewRequest(method, url, nil)
	}

	if err != nil {
		result["error"] = err.Error()
		return result, nil
	}

	if strings.HasPrefix(strings.TrimSpace(bodyStr), "<?xml") {
		req.Header.Set("Content-Type", "application/xml")
	} else {
		req.Header.Set("Content-Type", "application/json")
	}

	if strings.Contains(url, "-keyvault/") {
		req.Header.Set("Authorization", "Bearer mock-token")
	}

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		result["error"] = err.Error()
		return result, nil
	}
	defer resp.Body.Close()

	// Leer respuesta
	var buf strings.Builder
	_, _ = io.Copy(&buf, resp.Body)
	respStr := buf.String()

	// Intentar formatear JSON si es válido para presentarlo de forma legible en la shell
	var jsonVal interface{}
	if err := json.Unmarshal([]byte(respStr), &jsonVal); err == nil {
		if formatted, err := json.MarshalIndent(jsonVal, "", "  "); err == nil {
			respStr = string(formatted)
		}
	}

	result["success"] = resp.StatusCode >= 200 && resp.StatusCode < 300
	result["output"] = respStr

	if !result["success"].(bool) {
		result["error"] = fmt.Sprintf("HTTP Status %d", resp.StatusCode)
		a.writeLog("REST-ERROR", fmt.Sprintf("Código %d | Respuesta: %s", resp.StatusCode, respStr))
	} else {
		a.writeLog("REST-SUCCESS", "Operación HTTP exitosa")
	}

	return result, nil
}

// runSilentCommandWithEnv ejecuta un comando con el entorno de Floci configurado y retorna stdout
func (a *App) runSilentCommandWithEnv(command string) string {
	var cmd *exec.Cmd
	if runtime.GOOS == "windows" {
		cmd = exec.Command("powershell", "-Command", command)
	} else {
		cmd = exec.Command("bash", "-c", command)
	}
	hideConsoleWindow(cmd)

	cmd.Env = append(os.Environ(),
		"AZURE_CUSTOM_ENDPOINT=http://localhost:4577",
		"AZURE_STORAGE_CONNECTION_STRING="+a.connectionString,
		"AZURE_CLI_DISABLE_CONNECTION_VERIFICATION=1",
	)

	out, err := cmd.Output()
	if err != nil {
		return "[]"
	}
	return string(out)
}
