package main

import (
	"strings"
	"testing"
)

// TestCommandRegistryTranslations verifica que cada comando de Azure CLI soportado
// por nuestra aplicación se traduzca correctamente a la URL, método HTTP y cuerpo REST correctos.
func TestCommandRegistryTranslations(t *testing.T) {
	testCases := []struct {
		name           string
		cmd            string
		expectedMethod string
		expectedURL    string
		expectedBody   string // subcadena opcional que debe contener el cuerpo
	}{
		// 1. Resource Groups
		{
			name:           "Group Create",
			cmd:            "az group create --name test-rg --location eastus",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourcegroups/test-rg?api-version=2021-04-01",
			expectedBody:   "eastus",
		},
		{
			name:           "Group List",
			cmd:            "az group list",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourcegroups?api-version=2021-04-01",
		},
		{
			name:           "Group Delete",
			cmd:            "az group delete --name test-rg --yes --no-wait",
			expectedMethod: "DELETE",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourcegroups/test-rg?api-version=2021-04-01",
		},

		// 2. Storage Accounts & Containers
		{
			name:           "Storage Account Create",
			cmd:            "az storage account create --name teststore --resource-group test-rg --location eastus",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.Storage/storageAccounts/teststore?api-version=2021-09-01",
			expectedBody:   "Standard_LRS",
		},
		{
			name:           "Storage Account List",
			cmd:            "az storage account list",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.Storage/storageAccounts?api-version=2021-09-01",
		},
		{
			name:           "Storage Container Create",
			cmd:            "az storage container create --name blobs --account-name teststore",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/teststore/blobs?restype=container",
		},
		{
			name:           "Storage Container List",
			cmd:            "az storage container list --account-name teststore",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourcegroups/automata-rg/providers/Microsoft.Storage/storageAccounts/teststore/blobServices/default/containers?api-version=2021-09-01",
		},
		{
			name:           "Storage Container Delete",
			cmd:            "az storage container delete --name blobs --account-name teststore",
			expectedMethod: "DELETE",
			expectedURL:    "http://localhost:4577/teststore/blobs?restype=container",
		},
		{
			name:           "Storage Blob List",
			cmd:            "az storage blob list --account-name teststore --container-name blobs",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/teststore/blobs?restype=container&comp=list",
		},
		{
			name:           "Storage Blob Download",
			cmd:            "az storage blob download --account-name teststore --container-name blobs --name doc.pdf --file ./doc.pdf",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/teststore/blobs/doc.pdf",
		},
		{
			name:           "Storage Web Properties Update",
			cmd:            "az storage blob service-properties update --account-name teststore --static-website --index-document index.html --error-document 404.html",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/teststore?restype=service&comp=properties",
			expectedBody:   "StaticWebsite",
		},

		// 3. Key Vaults & Secrets
		{
			name:           "KeyVault Create",
			cmd:            "az keyvault create --name test-kv --resource-group test-rg --location eastus",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.KeyVault/vaults/test-kv?api-version=2021-10-01",
			expectedBody:   "standard",
		},
		{
			name:           "KeyVault List",
			cmd:            "az keyvault list",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.KeyVault/vaults?api-version=2021-10-01",
		},
		{
			name:           "KeyVault Secret Set",
			cmd:            "az keyvault secret set --vault-name test-kv --name apiKey --value 'secret123'",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/test-kv-keyvault/secrets/apiKey?api-version=7.4",
			expectedBody:   "secret123",
		},
		{
			name:           "KeyVault Secret List",
			cmd:            "az keyvault secret list --vault-name test-kv",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/test-kv-keyvault/secrets?api-version=7.4",
		},

		// 4. Virtual Machines (Lifecycle y Power actions)
		{
			name:           "VM Create",
			cmd:            "az vm create --resource-group test-rg --name test-vm --image Ubuntu2204 --admin-username azureuser --admin-password 'Password123!'",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.Compute/virtualMachines/test-vm?api-version=2021-07-01",
			expectedBody:   "azureuser",
		},
		{
			name:           "VM List",
			cmd:            "az vm list",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.Compute/virtualMachines?api-version=2021-07-01",
		},
		{
			name:           "VM Show",
			cmd:            "az vm show --resource-group test-rg --name test-vm",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.Compute/virtualMachines/test-vm?api-version=2021-07-01",
		},
		{
			name:           "VM Start",
			cmd:            "az vm start --resource-group test-rg --name test-vm",
			expectedMethod: "POST",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.Compute/virtualMachines/test-vm/start?api-version=2021-07-01",
		},
		{
			name:           "VM Stop",
			cmd:            "az vm stop --resource-group test-rg --name test-vm",
			expectedMethod: "POST",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.Compute/virtualMachines/test-vm/powerOff?api-version=2021-07-01",
		},
		{
			name:           "VM Restart",
			cmd:            "az vm restart --resource-group test-rg --name test-vm",
			expectedMethod: "POST",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.Compute/virtualMachines/test-vm/restart?api-version=2021-07-01",
		},
		{
			name:           "VM Delete",
			cmd:            "az vm delete --resource-group test-rg --name test-vm",
			expectedMethod: "DELETE",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.Compute/virtualMachines/test-vm?api-version=2021-07-01",
		},
		{
			name:           "VM Resize",
			cmd:            "az vm resize --resource-group test-rg --name test-vm --size Standard_DS2_v2",
			expectedMethod: "PATCH",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.Compute/virtualMachines/test-vm?api-version=2021-07-01",
			expectedBody:   "Standard_DS2_v2",
		},
		{
			name:           "VM Update",
			cmd:            "az vm update --resource-group test-rg --name test-vm --set tags.env=dev",
			expectedMethod: "PATCH",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.Compute/virtualMachines/test-vm?api-version=2021-07-01",
			expectedBody:   `"env":"dev"`,
		},

		// 5. Container Registry (ACR)
		{
			name:           "ACR Create",
			cmd:            "az acr create --resource-group test-rg --name myregistry --sku Standard",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.ContainerRegistry/registries/myregistry?api-version=2021-09-01",
			expectedBody:   "Standard",
		},
		{
			name:           "ACR List",
			cmd:            "az acr list --resource-group test-rg",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.ContainerRegistry/registries?api-version=2021-09-01",
		},
		{
			name:           "ACR Show",
			cmd:            "az acr show --resource-group test-rg --name myregistry",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.ContainerRegistry/registries/myregistry?api-version=2021-09-01",
		},
		{
			name:           "ACR Delete",
			cmd:            "az acr delete --resource-group test-rg --name myregistry",
			expectedMethod: "DELETE",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.ContainerRegistry/registries/myregistry?api-version=2021-09-01",
		},
		{
			name:           "ACR Update (Tags)",
			cmd:            "az acr update --resource-group test-rg --name myregistry --set tags.env=dev",
			expectedMethod: "PATCH",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.ContainerRegistry/registries/myregistry?api-version=2021-09-01",
			expectedBody:   `"env":"dev"`,
		},
		{
			name:           "ACR Credential Show",
			cmd:            "az acr credential show --name myregistry --resource-group test-rg",
			expectedMethod: "POST",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.ContainerRegistry/registries/myregistry/listCredentials?api-version=2021-09-01",
		},
		{
			name:           "ACR Credential Renew",
			cmd:            "az acr credential renew --name myregistry --resource-group test-rg --password-name password",
			expectedMethod: "POST",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.ContainerRegistry/registries/myregistry/regenerateCredential?api-version=2021-09-01",
			expectedBody:   "password",
		},
		{
			name:           "ACR Import",
			cmd:            "az acr import --name myregistry --source docker.io/library/nginx:alpine --image nginx:alpine",
			expectedMethod: "POST",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/automata-rg/providers/Microsoft.ContainerRegistry/registries/myregistry/importImage?api-version=2021-09-01",
			expectedBody:   "nginx:alpine",
		},
		{
			name:           "ACR Show Usage",
			cmd:            "az acr show-usage --name myregistry --resource-group test-rg",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.ContainerRegistry/registries/myregistry/listUsages?api-version=2021-09-01",
		},
		{
			name:           "ACR Check Name",
			cmd:            "az acr check-name --name myregistry",
			expectedMethod: "POST",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.ContainerRegistry/checkNameAvailability?api-version=2021-09-01",
			expectedBody:   "Microsoft.ContainerRegistry/registries",
		},

		// 6. Databases (Cosmos DB, PostgreSQL, MySQL)
		{
			name:           "CosmosDB Create",
			cmd:            "az cosmosdb create --name my-cosmos --resource-group test-rg",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.DocumentDB/databaseAccounts/my-cosmos?api-version=2021-10-15",
			expectedBody:   "Standard",
		},
		{
			name:           "CosmosDB List",
			cmd:            "az cosmosdb list",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.DocumentDB/databaseAccounts?api-version=2021-10-15",
		},
		{
			name:           "CosmosDB SQL Database Create",
			cmd:            "az cosmosdb sql database create --account-name my-cosmos --resource-group test-rg --name users-db",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.DocumentDB/databaseAccounts/my-cosmos/sqlDatabases/users-db?api-version=2021-10-15",
			expectedBody:   "users-db",
		},
		{
			name:           "Cosmos MongoDB Database Create",
			cmd:            "az cosmosdb mongodb database create --account-name my-cosmos --resource-group test-rg --name store-db",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.DocumentDB/databaseAccounts/my-cosmos/mongodbDatabases/store-db?api-version=2021-10-15",
			expectedBody:   "store-db",
		},
		{
			name:           "Cosmos MongoDB Collection Create",
			cmd:            "az cosmosdb mongodb collection create --account-name my-cosmos --resource-group test-rg --database-name store-db --name catalog",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.DocumentDB/databaseAccounts/my-cosmos/mongodbDatabases/store-db/collections/catalog?api-version=2021-10-15",
			expectedBody:   "catalog",
		},
		{
			name:           "Postgres Flexible Server Create",
			cmd:            "az postgres flexible-server create --name pg-server --resource-group test-rg --admin-user dbuser --admin-password 'PassWord123!'",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.DBforPostgreSQL/flexibleServers/pg-server?api-version=2021-06-01",
			expectedBody:   "dbuser",
		},
		{
			name:           "Postgres Flexible Server List",
			cmd:            "az postgres flexible-server list",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.DBforPostgreSQL/flexibleServers?api-version=2021-06-01",
		},
		{
			name:           "Postgres Flexible Server Show",
			cmd:            "az postgres flexible-server show --name pg-server --resource-group test-rg",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.DBforPostgreSQL/flexibleServers/pg-server?api-version=2021-06-01",
		},
		{
			name:           "Postgres Flexible Server Delete",
			cmd:            "az postgres flexible-server delete --name pg-server --resource-group test-rg",
			expectedMethod: "DELETE",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.DBforPostgreSQL/flexibleServers/pg-server?api-version=2021-06-01",
		},
		{
			name:           "MySQL Flexible Server Create",
			cmd:            "az mysql flexible-server create --name my-server --resource-group test-rg --admin-user myuser --admin-password 'PassWord456!'",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.DBforMySQL/flexibleServers/my-server?api-version=2021-05-01",
			expectedBody:   "myuser",
		},
		{
			name:           "MySQL Flexible Server List",
			cmd:            "az mysql flexible-server list",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.DBforMySQL/flexibleServers?api-version=2021-05-01",
		},
		{
			name:           "MySQL Flexible Server Show",
			cmd:            "az mysql flexible-server show --name my-server --resource-group test-rg",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.DBforMySQL/flexibleServers/my-server?api-version=2021-05-01",
		},
		{
			name:           "MySQL Flexible Server Delete",
			cmd:            "az mysql flexible-server delete --name my-server --resource-group test-rg",
			expectedMethod: "DELETE",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.DBforMySQL/flexibleServers/my-server?api-version=2021-05-01",
		},

		// 7. App Configuration
		{
			name:           "AppConfig Create",
			cmd:            "az appconfig create --name test-config --resource-group test-rg --location eastus",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/test-rg/providers/Microsoft.AppConfiguration/configurationStores/test-config?api-version=2020-06-01",
			expectedBody:   "Standard",
		},
		{
			name:           "AppConfig List",
			cmd:            "az appconfig list",
			expectedMethod: "GET",
			expectedURL:    "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.AppConfiguration/configurationStores?api-version=2020-06-01",
		},
		{
			name:           "AppConfig KV Set",
			cmd:            "az appconfig kv set --name test-config --key settings:theme --value dark",
			expectedMethod: "PUT",
			expectedURL:    "http://localhost:4577/test-config-appconfig/kv/settings:theme?api-version=1.0",
			expectedBody:   "dark",
		},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			// Normalizar comando quitando el "az " inicial
			cleanCmd := tc.cmd
			if strings.HasPrefix(cleanCmd, "az ") {
				cleanCmd = cleanCmd[3:]
			}

			// Parsear los argumentos
			args := strings.Fields(cleanCmd)
			argsMap := make(map[string]string)
			for i := 0; i < len(args); i++ {
				if strings.HasPrefix(args[i], "--") && i+1 < len(args) {
					val := args[i+1]
					val = strings.Trim(val, `"'`)
					argsMap[args[i]] = val
				}
			}

			// Buscar traductor registrado
			lowerCmd := strings.ToLower(cleanCmd)
			var method, url, body string
			var err error
			found := false

			for _, cmdDef := range commandRegistry {
				if cmdDef.Matcher(lowerCmd) {
					method, url, body, err = cmdDef.Translator(cleanCmd, argsMap)
					found = true
					break
				}
			}

			if !found {
				t.Fatalf("Comando no emparejado en el registro: %s", tc.cmd)
			}

			if err != nil {
				t.Fatalf("Error de traducción en el comando [%s]: %v", tc.cmd, err)
			}

			if method != tc.expectedMethod {
				t.Errorf("Método incorrecto para [%s]. Esperado: %s, Obtenido: %s", tc.cmd, tc.expectedMethod, method)
			}

			if url != tc.expectedURL {
				t.Errorf("URL incorrecta para [%s].\nEsperada: %s\nObtenida: %s", tc.cmd, tc.expectedURL, url)
			}

			if tc.expectedBody != "" && !strings.Contains(body, tc.expectedBody) {
				t.Errorf("Cuerpo incorrecto para [%s].\nEsperaba contener: %s\nObtenido: %s", tc.cmd, tc.expectedBody, body)
			}
		})
	}
}
