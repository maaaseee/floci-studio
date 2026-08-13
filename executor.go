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
		if strings.HasPrefix(args[i], "--") && i+1 < len(args) {
			val := args[i+1]
			// Quitar comillas simples o dobles
			val = strings.Trim(val, `"'`)
			argsMap[args[i]] = val
		}
	}

	var url string
	var method string = "GET"
	var bodyStr string = ""

	// Despachar según el tipo de comando
	lowerCmd := strings.ToLower(cleanCmd)
	
	if strings.HasPrefix(lowerCmd, "group create") {
		name := argsMap["--name"]
		url = fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourcegroups/%s?api-version=2021-04-01", name)
		method = "PUT"
		bodyStr = `{"location":"` + argsMap["--location"] + `"}`

	} else if strings.HasPrefix(lowerCmd, "storage account create") {
		name := argsMap["--name"]
		rg := argsMap["--resource-group"]
		loc := argsMap["--location"]
		url = fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.Storage/storageAccounts/%s?api-version=2021-09-01", rg, name)
		method = "PUT"
		bodyStr = fmt.Sprintf(`{"location":"%s","sku":{"name":"Standard_LRS"},"kind":"StorageV2"}`, loc)

	} else if strings.HasPrefix(lowerCmd, "storage container create") {
		name := argsMap["--name"]
		acc := argsMap["--account-name"]
		url = fmt.Sprintf("http://localhost:4577/%s/%s?restype=container", acc, name)
		method = "PUT"

	} else if strings.HasPrefix(lowerCmd, "keyvault create") {
		name := argsMap["--name"]
		rg := argsMap["--resource-group"]
		loc := argsMap["--location"]
		url = fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.KeyVault/vaults/%s?api-version=2021-10-01", rg, name)
		method = "PUT"
		bodyStr = fmt.Sprintf(`{"location":"%s","properties":{"sku":{"family":"A","name":"standard"},"tenantId":"00000000-0000-0000-0000-000000000000"}}`, loc)

	} else if strings.HasPrefix(lowerCmd, "keyvault secret set") {
		vault := argsMap["--vault-name"]
		name := argsMap["--name"]
		val := argsMap["--value"]
		url = fmt.Sprintf("http://localhost:4577/%s-keyvault/secrets/%s?api-version=7.4", vault, name)
		method = "PUT"
		bodyStr = fmt.Sprintf(`{"value":"%s"}`, val)

	} else if strings.HasPrefix(lowerCmd, "appconfig create") {
		name := argsMap["--name"]
		rg := argsMap["--resource-group"]
		loc := argsMap["--location"]
		url = fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.AppConfiguration/configurationStores/%s?api-version=2020-06-01", rg, name)
		method = "PUT"
		bodyStr = fmt.Sprintf(`{"location":"%s","sku":{"name":"Standard"}}`, loc)

	} else if strings.HasPrefix(lowerCmd, "appconfig kv set") {
		config := argsMap["--name"]
		key := argsMap["--key"]
		val := argsMap["--value"]
		url = fmt.Sprintf("http://localhost:4577/%s-appconfig/kv/%s?api-version=1.0", config, key)
		method = "PUT"
		bodyStr = fmt.Sprintf(`{"value":"%s"}`, val)

	} else if strings.HasPrefix(lowerCmd, "cosmosdb create") {
		name := argsMap["--name"]
		rg := argsMap["--resource-group"]
		url = fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.DocumentDB/databaseAccounts/%s?api-version=2021-10-15", rg, name)
		method = "PUT"
		bodyStr = `{"location":"eastus","properties":{"databaseAccountOfferType":"Standard"}}`

	} else if strings.HasPrefix(lowerCmd, "cosmosdb sql database create") {
		acc := argsMap["--account-name"]
		rg := argsMap["--resource-group"]
		name := argsMap["--name"]
		url = fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.DocumentDB/databaseAccounts/%s/sqlDatabases/%s?api-version=2021-10-15", rg, acc, name)
		method = "PUT"
		bodyStr = fmt.Sprintf(`{"properties":{"resource":{"id":"%s"}}}`, name)

	} else if strings.HasPrefix(lowerCmd, "storage container delete") {
		name := argsMap["--name"]
		acc := argsMap["--account-name"]
		url = fmt.Sprintf("http://localhost:4577/%s/%s?restype=container", acc, name)
		method = "DELETE"

	} else if strings.HasPrefix(lowerCmd, "storage blob service-properties update") {
		acc := argsMap["--account-name"]
		url = fmt.Sprintf("http://localhost:4577/%s?restype=service&comp=properties", acc)
		method = "PUT"
		indexDoc := argsMap["--index-document"]
		errDoc := argsMap["--error-document"]
		bodyStr = fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<StorageServiceProperties>
    <StaticWebsite>
        <Enabled>true</Enabled>
        <IndexDocument>%s</IndexDocument>
        <ErrorDocument404Path>%s</ErrorDocument404Path>
    </StaticWebsite>
</StorageServiceProperties>`, indexDoc, errDoc)

	} else if strings.HasPrefix(lowerCmd, "group delete") {
		name := argsMap["--name"]
		url = fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourcegroups/%s?api-version=2021-04-01", name)
		method = "DELETE"

	} else if strings.HasPrefix(lowerCmd, "vm create") {
		name := argsMap["--name"]
		rg := argsMap["--resource-group"]
		user := argsMap["--admin-username"]
		pass := argsMap["--admin-password"]
		url = fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.Compute/virtualMachines/%s?api-version=2021-07-01", rg, name)
		method = "PUT"
		bodyStr = fmt.Sprintf(`{"location":"eastus","properties":{"hardwareProfile":{"vmSize":"Standard_DS1_v2"},"storageProfile":{"imageReference":{"publisher":"MicrosoftWindowsServer","offer":"WindowsServer","sku":"2022-datacenter","version":"latest"}},"osProfile":{"computerName":"%s","adminUsername":"%s","adminPassword":"%s"}}}`, name, user, pass)

	} else if strings.HasPrefix(lowerCmd, "container create") {
		name := argsMap["--name"]
		rg := argsMap["--resource-group"]
		img := argsMap["--image"]
		url = fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.ContainerInstance/containerGroups/%s?api-version=2021-10-01", rg, name)
		method = "PUT"
		bodyStr = fmt.Sprintf(`{"location":"eastus","properties":{"containers":[{"name":"%s","properties":{"image":"%s","ports":[{"port":8080}],"resources":{"requests":{"cpu":1.0,"memoryInGB":1.5}}}}],"osType":"Linux","ipAddress":{"type":"Public","ports":[{"protocol":"TCP","port":8080}]}}}`, name, img)

	} else {
		// Fallback genérico para listar y otros comandos usando GET
		if strings.Contains(lowerCmd, "group list") {
			url = "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourcegroups?api-version=2021-04-01"
		} else if strings.Contains(lowerCmd, "storage account list") {
			url = "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.Storage/storageAccounts?api-version=2021-09-01"
		} else if strings.Contains(lowerCmd, "storage container list") {
			acc := argsMap["--account-name"]
			url = fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourcegroups/automata-rg/providers/Microsoft.Storage/storageAccounts/%s/blobServices/default/containers?api-version=2021-09-01", acc)
		} else if strings.Contains(lowerCmd, "storage blob list") {
			acc := argsMap["--account-name"]
			container := argsMap["--container-name"]
			url = fmt.Sprintf("http://localhost:4577/%s/%s?restype=container&comp=list", acc, container)
		} else if strings.Contains(lowerCmd, "keyvault list") {
			url = "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.KeyVault/vaults?api-version=2021-10-01"
		} else if strings.Contains(lowerCmd, "keyvault secret list") {
			vault := argsMap["--vault-name"]
			url = fmt.Sprintf("http://localhost:4577/%s-keyvault/secrets?api-version=7.4", vault)
		} else {
			result["error"] = "Comando no soportado en modo REST"
			result["output"] = "El comando requiere traducción a REST. Por favor utiliza los comandos sugeridos en el recetario."
			return result, nil
		}
	}

	a.writeLog("REST-CMD", fmt.Sprintf("Ejecutando REST %s -> %s", method, url))

	// Realizar la petición HTTP
	var req *http.Request
	var err error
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
