package main

import (
	"encoding/json"
	"net/http"
	"strings"
	"sync"

	"floci-az-studio/models"
)

// ResourceItem representa un recurso en el visor jerárquico
type ResourceItem struct {
	Name         string                 `json:"name"`
	Type         string                 `json:"type"`
	SubResources []string               `json:"subResources"`
	Properties   map[string]interface{} `json:"properties,omitempty"`
}

// Estructura XML para parsear los contenedores de Azurite/Floci
type ContainerListResult struct {
	Containers []struct {
		Name string `xml:"Name"`
	} `xml:"Containers>Container"`
}

// Estructura auxiliar para recursos ARM
type armResource struct {
	Name       string                 `json:"name"`
	ID         string                 `json:"id"`
	Properties map[string]interface{} `json:"properties,omitempty"`
}

// Extrae el grupo de recursos de un ID de ARM
func extractResourceGroup(id string) string {
	parts := strings.Split(id, "/")
	for i, part := range parts {
		if strings.ToLower(part) == "resourcegroups" && i+1 < len(parts) {
			return parts[i+1]
		}
	}
	return "Sin Grupo"
}

// Trae recursos desde ARM
func fetchARMResources(url string) ([]armResource, error) {
	resp, err := http.Get(url)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	var result struct {
		Value []armResource `json:"value"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, err
	}

	return result.Value, nil
}

// GetEmulatedResources obtiene la lista de recursos creados en Floci-az en forma de árbol jerárquico.
func (a *App) GetEmulatedResources() (map[string][]ResourceItem, error) {
	tree := make(map[string][]ResourceItem)
	var mu sync.Mutex
	var wg sync.WaitGroup

	// Auxiliar para registrar recursos en el árbol jerárquico
	addResource := func(rg string, item ResourceItem) {
		mu.Lock()
		defer mu.Unlock()
		// Normalizar nombre del grupo
		if rg == "" {
			rg = "Sin Grupo"
		}
		tree[rg] = append(tree[rg], item)
	}

	// 1. Cargar Resource Groups (inicializar árbol)
	rgListURL := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourcegroups?api-version=2021-04-01"
	rgs, err := fetchARMResources(rgListURL)
	if err == nil {
		for _, rg := range rgs {
			mu.Lock()
			if _, exists := tree[rg.Name]; !exists {
				tree[rg.Name] = []ResourceItem{}
			}
			mu.Unlock()
		}
	}

	// 2. Cuentas de almacenamiento y sus contenedores
	wg.Add(1)
	go func() {
		defer wg.Done()
		url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.Storage/storageAccounts?api-version=2021-09-01"
		accounts, err := fetchARMResources(url)
		if err != nil {
			a.writeLog("VISUALIZER-ERR", "Error cargando Storage Accounts: "+err.Error())
			accounts = []armResource{{Name: "devstoreaccount1", ID: "/resourceGroups/automata-rg"}}
		}

		for _, acc := range accounts {
			rgName := extractResourceGroup(acc.ID)
			saModel := models.NewStorageAccount(acc.Name, rgName)
			_ = saModel.FetchContainers()

			properties := make(map[string]interface{})
			if len(saModel.ContainerBlobs) > 0 {
				properties["containerBlobs"] = saModel.ContainerBlobs
			}

			addResource(rgName, ResourceItem{
				Name:         saModel.Name,
				Type:         "storageAccount",
				SubResources: saModel.Containers,
				Properties:   properties,
			})
		}
	}()

	// 3. Key Vaults y sus secretos
	wg.Add(1)
	go func() {
		defer wg.Done()
		url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.KeyVault/vaults?api-version=2021-10-01"
		vaults, err := fetchARMResources(url)
		if err != nil {
			a.writeLog("VISUALIZER-ERR", "Error cargando Key Vaults: "+err.Error())
			return
		}

		for _, kv := range vaults {
			rgName := extractResourceGroup(kv.ID)
			kvModel := models.NewKeyVault(kv.Name, rgName)
			_ = kvModel.FetchSecrets()

			addResource(rgName, ResourceItem{
				Name:         kvModel.Name,
				Type:         "keyVault",
				SubResources: kvModel.Secrets,
				Properties:   kv.Properties,
			})
		}
	}()

	// 4. Bases de Datos (Cosmos DB, PostgreSQL, MySQL)
	wg.Add(1)
	go func() {
		defer wg.Done()

		// A. Cosmos DB Accounts
		cosmosURL := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.DocumentDB/databaseAccounts?api-version=2021-10-15"
		if cosmos, err := fetchARMResources(cosmosURL); err == nil {
			for _, db := range cosmos {
				rgName := extractResourceGroup(db.ID)
				dbModel := models.NewDatabaseAccount(db.Name, rgName, "Cosmos DB")
				if db.Properties == nil {
					db.Properties = make(map[string]interface{})
				}
				db.Properties["dbType"] = dbModel.DbType

				addResource(rgName, ResourceItem{
					Name:         dbModel.Name,
					Type:         "database",
					SubResources: []string{},
					Properties:   db.Properties,
				})
			}
		}

		// B. PostgreSQL Flexible Servers
		pgURL := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.DBforPostgreSQL/flexibleServers?api-version=2021-06-01"
		if pgServers, err := fetchARMResources(pgURL); err == nil {
			for _, pg := range pgServers {
				rgName := extractResourceGroup(pg.ID)
				dbModel := models.NewDatabaseAccount(pg.Name, rgName, "PostgreSQL")
				if pg.Properties == nil {
					pg.Properties = make(map[string]interface{})
				}
				pg.Properties["dbType"] = dbModel.DbType

				if state, ok := pg.Properties["state"].(string); ok {
					dbModel.FetchState(state)
					pg.Properties["powerState"] = dbModel.PowerState
				}

				addResource(rgName, ResourceItem{
					Name:         dbModel.Name,
					Type:         "database",
					SubResources: []string{},
					Properties:   pg.Properties,
				})
			}
		}

		// C. MySQL Flexible Servers
		mysqlURL := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.DBforMySQL/flexibleServers?api-version=2021-05-01"
		if mysqlServers, err := fetchARMResources(mysqlURL); err == nil {
			for _, my := range mysqlServers {
				rgName := extractResourceGroup(my.ID)
				dbModel := models.NewDatabaseAccount(my.Name, rgName, "MySQL")
				if my.Properties == nil {
					my.Properties = make(map[string]interface{})
				}
				my.Properties["dbType"] = dbModel.DbType

				if state, ok := my.Properties["state"].(string); ok {
					dbModel.FetchState(state)
					my.Properties["powerState"] = dbModel.PowerState
				}

				addResource(rgName, ResourceItem{
					Name:         dbModel.Name,
					Type:         "database",
					SubResources: []string{},
					Properties:   my.Properties,
				})
			}
		}
	}()

	// 5. App Configuration
	wg.Add(1)
	go func() {
		defer wg.Done()
		url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.AppConfiguration/configurationStores?api-version=2020-06-01"
		configs, err := fetchARMResources(url)
		if err != nil {
			return
		}
		for _, conf := range configs {
			rgName := extractResourceGroup(conf.ID)
			confModel := models.NewAppConfiguration(conf.Name, rgName)
			addResource(rgName, ResourceItem{
				Name:         confModel.Name,
				Type:         "appConfig",
				SubResources: []string{},
				Properties:   conf.Properties,
			})
		}
	}()

	// 6. Virtual Machines
	wg.Add(1)
	go func() {
		defer wg.Done()
		url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.Compute/virtualMachines?api-version=2021-07-01"
		vms, err := fetchARMResources(url)
		if err != nil {
			return
		}
		for _, vm := range vms {
			rgName := extractResourceGroup(vm.ID)
			vmModel := models.NewVirtualMachine(vm.Name, rgName)
			_ = vmModel.FetchState()

			if vm.Properties == nil {
				vm.Properties = make(map[string]interface{})
			}
			vm.Properties["powerState"] = vmModel.PowerState

			addResource(rgName, ResourceItem{
				Name:         vmModel.Name,
				Type:         "vm",
				SubResources: []string{},
				Properties:   vm.Properties,
			})
		}
	}()

	// 7. ACR Registries
	wg.Add(1)
	go func() {
		defer wg.Done()
		url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.ContainerRegistry/registries?api-version=2021-09-01"
		registries, err := fetchARMResources(url)
		if err != nil {
			return
		}
		for _, reg := range registries {
			rgName := extractResourceGroup(reg.ID)
			acrModel := models.NewContainerRegistry(reg.Name, rgName)
			addResource(rgName, ResourceItem{
				Name:         acrModel.Name,
				Type:         "containerRegistry",
				SubResources: []string{},
				Properties:   reg.Properties,
			})
		}
	}()

	wg.Wait()

	// El mapa tree quedará vacío si no hay Resource Groups ni recursos creados,
	// permitiendo que el frontend renderice el estado vacío (empty state) correctamente.

	return tree, nil
}
