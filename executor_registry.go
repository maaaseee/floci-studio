package main

import (
	"fmt"
	"strings"
)

// CommandDefinition define la estructura para mapear un comando CLI de Azure a su traducción REST.
type CommandDefinition struct {
	// Matcher determina si esta definición aplica para el comando dado.
	Matcher func(lowerCmd string) bool
	
	// Translator genera el método HTTP, la URL y el cuerpo REST para el comando.
	Translator func(cleanCmd string, argsMap map[string]string) (method string, url string, body string, err error)
}

// commandRegistry contiene la lista ordenada de traductores soportados.
var commandRegistry = []CommandDefinition{
	// 1. Group Create
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "group create") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourcegroups/%s?api-version=2021-04-01", name)
			body := `{"location":"` + args["--location"] + `"}`
			return "PUT", url, body, nil
		},
	},
	// 2. Storage Account Create
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "storage account create") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			rg := args["--resource-group"]
			loc := args["--location"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.Storage/storageAccounts/%s?api-version=2021-09-01", rg, name)
			body := fmt.Sprintf(`{"location":"%s","sku":{"name":"Standard_LRS"},"kind":"StorageV2"}`, loc)
			return "PUT", url, body, nil
		},
	},
	// 3. Storage Container Create
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "storage container create") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			acc := args["--account-name"]
			url := fmt.Sprintf("http://localhost:4577/%s/%s?restype=container", acc, name)
			return "PUT", url, "", nil
		},
	},
	// 4. KeyVault Create
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "keyvault create") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			rg := args["--resource-group"]
			loc := args["--location"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.KeyVault/vaults/%s?api-version=2021-10-01", rg, name)
			body := fmt.Sprintf(`{"location":"%s","properties":{"sku":{"family":"A","name":"standard"},"tenantId":"00000000-0000-0000-0000-000000000000"}}`, loc)
			return "PUT", url, body, nil
		},
	},
	// 5. KeyVault Secret Set
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "keyvault secret set") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			vault := args["--vault-name"]
			name := args["--name"]
			val := args["--value"]
			url := fmt.Sprintf("http://localhost:4577/%s-keyvault/secrets/%s?api-version=7.4", vault, name)
			body := fmt.Sprintf(`{"value":"%s"}`, val)
			return "PUT", url, body, nil
		},
	},
	// 6. AppConfig Create
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "appconfig create") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			rg := args["--resource-group"]
			loc := args["--location"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.AppConfiguration/configurationStores/%s?api-version=2020-06-01", rg, name)
			body := fmt.Sprintf(`{"location":"%s","sku":{"name":"Standard"}}`, loc)
			return "PUT", url, body, nil
		},
	},
	// 7. AppConfig KV Set
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "appconfig kv set") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			config := args["--name"]
			key := args["--key"]
			val := args["--value"]
			url := fmt.Sprintf("http://localhost:4577/%s-appconfig/kv/%s?api-version=1.0", config, key)
			body := fmt.Sprintf(`{"value":"%s"}`, val)
			return "PUT", url, body, nil
		},
	},
	// 8. CosmosDB Create
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "cosmosdb create") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			rg := args["--resource-group"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.DocumentDB/databaseAccounts/%s?api-version=2021-10-15", rg, name)
			body := `{"location":"eastus","properties":{"databaseAccountOfferType":"Standard"}}`
			return "PUT", url, body, nil
		},
	},
	// 9. CosmosDB SQL Database Create
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "cosmosdb sql database create") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			acc := args["--account-name"]
			rg := args["--resource-group"]
			name := args["--name"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.DocumentDB/databaseAccounts/%s/sqlDatabases/%s?api-version=2021-10-15", rg, acc, name)
			body := fmt.Sprintf(`{"properties":{"resource":{"id":"%s"}}}`, name)
			return "PUT", url, body, nil
		},
	},
	// 10. Storage Container Delete
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "storage container delete") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			acc := args["--account-name"]
			url := fmt.Sprintf("http://localhost:4577/%s/%s?restype=container", acc, name)
			return "DELETE", url, "", nil
		},
	},
	// 11. Storage Blob Service-Properties Update
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "storage blob service-properties update") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			acc := args["--account-name"]
			url := fmt.Sprintf("http://localhost:4577/%s?restype=service&comp=properties", acc)
			indexDoc := args["--index-document"]
			errDoc := args["--error-document"]
			body := fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<StorageServiceProperties>
    <StaticWebsite>
        <Enabled>true</Enabled>
        <IndexDocument>%s</IndexDocument>
        <ErrorDocument404Path>%s</ErrorDocument404Path>
    </StaticWebsite>
</StorageServiceProperties>`, indexDoc, errDoc)
			return "PUT", url, body, nil
		},
	},
	// 12. Group Delete
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "group delete") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourcegroups/%s?api-version=2021-04-01", name)
			return "DELETE", url, "", nil
		},
	},
	// 13. VM Create
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "vm create") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			rg := args["--resource-group"]
			user := args["--admin-username"]
			pass := args["--admin-password"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.Compute/virtualMachines/%s?api-version=2021-07-01", rg, name)
			body := fmt.Sprintf(`{"location":"eastus","properties":{"hardwareProfile":{"vmSize":"Standard_DS1_v2"},"storageProfile":{"imageReference":{"publisher":"MicrosoftWindowsServer","offer":"WindowsServer","sku":"2022-datacenter","version":"latest"}},"osProfile":{"computerName":"%s","adminUsername":"%s","adminPassword":"%s"}}}`, name, user, pass)
			return "PUT", url, body, nil
		},
	},
	// 14. Container (ACI) Create
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "container create") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			rg := args["--resource-group"]
			img := args["--image"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.ContainerInstance/containerGroups/%s?api-version=2021-10-01", rg, name)
			body := fmt.Sprintf(`{"location":"eastus","properties":{"containers":[{"name":"%s","properties":{"image":"%s","ports":[{"port":8080}],"resources":{"requests":{"cpu":1.0,"memoryInGB":1.5}}}}],"osType":"Linux","ipAddress":{"type":"Public","ports":[{"protocol":"TCP","port":8080}]}}}`, name, img)
			return "PUT", url, body, nil
		},
	},
	// 15. Group List
	{
		Matcher: func(cmd string) bool { return strings.Contains(cmd, "group list") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourcegroups?api-version=2021-04-01"
			return "GET", url, "", nil
		},
	},
	// 16. Storage Account List
	{
		Matcher: func(cmd string) bool { return strings.Contains(cmd, "storage account list") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.Storage/storageAccounts?api-version=2021-09-01"
			return "GET", url, "", nil
		},
	},
	// 17. Storage Container List
	{
		Matcher: func(cmd string) bool { return strings.Contains(cmd, "storage container list") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			acc := args["--account-name"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourcegroups/automata-rg/providers/Microsoft.Storage/storageAccounts/%s/blobServices/default/containers?api-version=2021-09-01", acc)
			return "GET", url, "", nil
		},
	},
	// 18. Storage Blob List
	{
		Matcher: func(cmd string) bool { return strings.Contains(cmd, "storage blob list") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			acc := args["--account-name"]
			container := args["--container-name"]
			url := fmt.Sprintf("http://localhost:4577/%s/%s?restype=container&comp=list", acc, container)
			return "GET", url, "", nil
		},
	},
	// 19. KeyVault List
	{
		Matcher: func(cmd string) bool { return strings.Contains(cmd, "keyvault list") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.KeyVault/vaults?api-version=2021-10-01"
			return "GET", url, "", nil
		},
	},
	// 20. KeyVault Secret List
	{
		Matcher: func(cmd string) bool { return strings.Contains(cmd, "keyvault secret list") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			vault := args["--vault-name"]
			url := fmt.Sprintf("http://localhost:4577/%s-keyvault/secrets?api-version=7.4", vault)
			return "GET", url, "", nil
		},
	},
	// 21. VM List
	{
		Matcher: func(cmd string) bool { return strings.Contains(cmd, "vm list") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.Compute/virtualMachines?api-version=2021-07-01"
			return "GET", url, "", nil
		},
	},
	// 22. CosmosDB List
	{
		Matcher: func(cmd string) bool { return strings.Contains(cmd, "cosmosdb list") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.DocumentDB/databaseAccounts?api-version=2021-10-15"
			return "GET", url, "", nil
		},
	},
	// 23. AppConfig List
	{
		Matcher: func(cmd string) bool { return strings.Contains(cmd, "appconfig list") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.AppConfiguration/configurationStores?api-version=2020-06-01"
			return "GET", url, "", nil
		},
	},
	// 24. Container (ACI) List
	{
		Matcher: func(cmd string) bool { return strings.Contains(cmd, "container list") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.ContainerInstance/containerGroups?api-version=2021-10-01"
			return "GET", url, "", nil
		},
	},
	// 25. Storage Blob Download
	{
		Matcher: func(cmd string) bool { return strings.Contains(cmd, "storage blob download") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			acc := args["--account-name"]
			container := args["--container-name"]
			name := args["--name"]
			url := fmt.Sprintf("http://localhost:4577/%s/%s/%s", acc, container, name)
			return "GET", url, "", nil
		},
	},
	// 26. Postgres Flexible Server Create
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "postgres flexible-server create") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			rg := args["--resource-group"]
			user := args["--admin-user"]
			pass := args["--admin-password"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.DBforPostgreSQL/flexibleServers/%s?api-version=2021-06-01", rg, name)
			body := fmt.Sprintf(`{"location":"eastus","properties":{"administratorLogin":"%s","administratorLoginPassword":"%s","version":"13"}}`, user, pass)
			return "PUT", url, body, nil
		},
	},
	// 27. Postgres Flexible Server Delete
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "postgres flexible-server delete") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			rg := args["--resource-group"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.DBforPostgreSQL/flexibleServers/%s?api-version=2021-06-01", rg, name)
			return "DELETE", url, "", nil
		},
	},
	// 28. Postgres Flexible Server List
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "postgres flexible-server list") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.DBforPostgreSQL/flexibleServers?api-version=2021-06-01"
			return "GET", url, "", nil
		},
	},
	// 29. Postgres Flexible Server Show
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "postgres flexible-server show") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			rg := args["--resource-group"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.DBforPostgreSQL/flexibleServers/%s?api-version=2021-06-01", rg, name)
			return "GET", url, "", nil
		},
	},
	// 30. MySQL Flexible Server Create
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "mysql flexible-server create") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			rg := args["--resource-group"]
			user := args["--admin-user"]
			pass := args["--admin-password"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.DBforMySQL/flexibleServers/%s?api-version=2021-05-01", rg, name)
			body := fmt.Sprintf(`{"location":"eastus","properties":{"administratorLogin":"%s","administratorLoginPassword":"%s","version":"8.0.21"}}`, user, pass)
			return "PUT", url, body, nil
		},
	},
	// 31. MySQL Flexible Server Delete
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "mysql flexible-server delete") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			rg := args["--resource-group"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.DBforMySQL/flexibleServers/%s?api-version=2021-05-01", rg, name)
			return "DELETE", url, "", nil
		},
	},
	// 32. MySQL Flexible Server List
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "mysql flexible-server list") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.DBforMySQL/flexibleServers?api-version=2021-05-01"
			return "GET", url, "", nil
		},
	},
	// 33. MySQL Flexible Server Show
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "mysql flexible-server show") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			name := args["--name"]
			rg := args["--resource-group"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.DBforMySQL/flexibleServers/%s?api-version=2021-05-01", rg, name)
			return "GET", url, "", nil
		},
	},
	// 34. Cosmos MongoDB Database Create
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "cosmosdb mongodb database create") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			acc := args["--account-name"]
			rg := args["--resource-group"]
			name := args["--name"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.DocumentDB/databaseAccounts/%s/mongodbDatabases/%s?api-version=2021-10-15", rg, acc, name)
			body := fmt.Sprintf(`{"properties":{"resource":{"id":"%s"}}}`, name)
			return "PUT", url, body, nil
		},
	},
	// 35. Cosmos MongoDB Collection Create
	{
		Matcher: func(cmd string) bool { return strings.HasPrefix(cmd, "cosmosdb mongodb collection create") },
		Translator: func(cmd string, args map[string]string) (string, string, string, error) {
			acc := args["--account-name"]
			rg := args["--resource-group"]
			db := args["--database-name"]
			name := args["--name"]
			url := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.DocumentDB/databaseAccounts/%s/mongodbDatabases/%s/collections/%s?api-version=2021-10-15", rg, acc, db, name)
			body := fmt.Sprintf(`{"properties":{"resource":{"id":"%s"}}}`, name)
			return "PUT", url, body, nil
		},
	},
}
