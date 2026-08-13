package main

import (
	"encoding/json"
	"strings"
	"testing"
)

// TestExecuteAzureCommandsREST verifica que los comandos de la cheatsheet se traduzcan
// correctamente a llamadas REST y que el emulador Floci-az responda exitosamente.
func TestExecuteAzureCommandsREST(t *testing.T) {
	app := &App{
		connectionString: "DefaultEndpointsProtocol=http;AccountName=devstoreaccount1;AccountKey=Eby8vdM0gYhg5KBndGypW19voHm3OPBdownVLnnE4rNs6SPhmGLN6mX0sgWye16XPx1Dfg0BC3D3IRUtz6d1w==;BlobEndpoint=http://127.0.0.1:4577/devstoreaccount1;",
	}

	// Lista ordenada de comandos de prueba (Flujo completo: Crear -> Listar -> Borrar)
	steps := []struct {
		name string
		cmd  string
	}{
		// 1. Grupos de recursos
		{"Crear Grupo", "az group create --name automata-rg --location eastus"},
		{"Listar Grupos", "az group list"},

		// 2. Storage Accounts
		{"Crear Storage", "az storage account create --name devstoreaccount1 --resource-group automata-rg --location eastus"},
		{"Listar Storage", "az storage account list"},

		// 3. Contenedores de almacenamiento
		{"Crear Contenedor", "az storage container create --name imagenes-hardware --account-name devstoreaccount1"},
		{"Listar Contenedores", "az storage container list --account-name devstoreaccount1"},

		// 4. Habilitar Static Website (XML PUT)
		{"Activar Sitio Estático", "az storage blob service-properties update --account-name devstoreaccount1 --static-website --index-document index.html --error-document 404.html"},

		// 5. Key Vaults y secretos
		{"Crear KeyVault", "az keyvault create --name automata-kv --resource-group automata-rg --location eastus"},
		{"Listar KeyVaults", "az keyvault list"},
		{"Guardar Secreto", "az keyvault secret set --vault-name automata-kv --name database-password --value 'automataSuperPass2026'"},
		{"Listar Secretos", "az keyvault secret list --vault-name automata-kv"},

		// 6. Cosmos DB y base de datos SQL
		{"Crear CosmosDB", "az cosmosdb create --name automata-cosmos-nosql --resource-group automata-rg"},
		{"Crear Cosmos DB SQL", "az cosmosdb sql database create --account-name automata-cosmos-nosql --resource-group automata-rg --name telemetria-db"},

		// 7. App Configuration
		{"Crear AppConfig", "az appconfig create --name automata-config --resource-group automata-rg --location eastus"},
		{"Set Config Key", "az appconfig kv set --name automata-config --key 'FeatureFlags:DescuentosHardware' --value 'true' --yes"},

		// 8. Máquina Virtual e Instancia de Contenedor (ACI)
		{"Crear VM", "az vm create --resource-group automata-rg --name automata-servidor --image Win2022Datacenter --admin-username azureuser --admin-password 'SecretPass123!'"},
		{"Crear Contenedor ACI", "az container create --resource-group automata-rg --name backend-app --image automata-gear-backend:latest --ports 8080"},

		// 9. Limpieza (Delete)
		{"Borrar Contenedor", "az storage container delete --name imagenes-hardware --account-name devstoreaccount1"},
		{"Borrar Grupo de Recursos", "az group delete --name automata-rg --yes --no-wait"},
	}

	for _, step := range steps {
		t.Run(step.name, func(t *testing.T) {
			res, err := app.ExecuteAzureCommand(step.cmd)
			if err != nil {
				t.Fatalf("Fallo de comunicación en el wrapper REST: %v", err)
			}

			success, ok := res["success"].(bool)
			if !ok || !success {
				// Imprimir los detalles de error del emulador
				t.Errorf("El comando [%s] falló. Error: %v | Salida: %v", step.cmd, res["error"], res["output"])
			} else {
				t.Logf("✓ [%s] ejecutado con éxito", step.name)
				// Validar que si es un comando listado o creación retorne JSON/XML válido
				output := res["output"].(string)
				if output != "" {
					var js interface{}
					// Si es JSON, debe ser parseable
					if strings.HasPrefix(strings.TrimSpace(output), "{") || strings.HasPrefix(strings.TrimSpace(output), "[") {
						if err := json.Unmarshal([]byte(output), &js); err != nil {
							t.Errorf("El resultado no es un JSON estructurado válido: %v", err)
						}
					}
				}
			}
		})
	}
}
