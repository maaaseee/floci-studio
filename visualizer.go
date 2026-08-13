package main

import (
	"encoding/json"
	"encoding/xml"
	"fmt"
	"net/http"
	"strings"
	"sync"
)

// ResourceItem representa un recurso en el visor jerárquico
type ResourceItem struct {
	Name         string   `json:"name"`
	Type         string   `json:"type"`
	SubResources []string `json:"subResources"`
}

// Estructura XML para parsear los contenedores de Azurite/Floci
type ContainerListResult struct {
	Containers []struct {
		Name string `xml:"Name"`
	} `xml:"Containers>Container"`
}

// Estructura auxiliar para recursos ARM
type armResource struct {
	Name string `json:"name"`
	ID   string `json:"id"`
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
			// Fallback si no hay cuentas creadas aún
			accounts = []armResource{{Name: "devstoreaccount1", ID: "/resourceGroups/automata-rg"}}
		}

		for _, acc := range accounts {
			rgName := extractResourceGroup(acc.ID)
			var subRes []string

			// Buscar contenedores de blobs usando el endpoint de datos XML de Azurite/Floci
			xmlURL := fmt.Sprintf("http://localhost:4577/%s?comp=list", acc.Name)
			resp, err := http.Get(xmlURL)
			if err == nil {
				defer resp.Body.Close()
				var listRes ContainerListResult
				if err := xml.NewDecoder(resp.Body).Decode(&listRes); err == nil {
					for _, c := range listRes.Containers {
						subRes = append(subRes, c.Name)
					}
				} else {
					a.writeLog("VISUALIZER-WARN", "Fallo al parsear XML de contenedores: "+err.Error())
				}
			}

			addResource(rgName, ResourceItem{
				Name:         acc.Name,
				Type:         "storageAccount",
				SubResources: subRes,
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
			var secrets []string

			// Buscar secretos
			secURL := fmt.Sprintf("http://localhost:4577/%s-keyvault/secrets?api-version=7.4", kv.Name)
			resp, err := http.Get(secURL)
			if err == nil {
				defer resp.Body.Close()
				var result struct {
					Value []struct {
						ID string `json:"id"`
					} `json:"value"`
				}
				if err := json.NewDecoder(resp.Body).Decode(&result); err == nil {
					for _, item := range result.Value {
						parts := strings.Split(item.ID, "/")
						if len(parts) > 0 {
							secrets = append(secrets, parts[len(parts)-1])
						}
					}
				}
			}

			addResource(rgName, ResourceItem{
				Name:         kv.Name,
				Type:         "keyVault",
				SubResources: secrets,
			})
		}
	}()

	// 4. Cosmos DB Accounts
	wg.Add(1)
	go func() {
		defer wg.Done()
		url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.DocumentDB/databaseAccounts?api-version=2021-10-15"
		cosmos, err := fetchARMResources(url)
		if err != nil {
			return
		}
		for _, db := range cosmos {
			rgName := extractResourceGroup(db.ID)
			// Aquí podríamos listar las bases de datos de Cosmos si Floci las expusiera, 
			// de momento listamos el servicio raíz.
			addResource(rgName, ResourceItem{
				Name:         db.Name,
				Type:         "cosmosAccount",
				SubResources: []string{},
			})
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
			addResource(rgName, ResourceItem{
				Name:         conf.Name,
				Type:         "appConfig",
				SubResources: []string{},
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
			addResource(rgName, ResourceItem{
				Name:         vm.Name,
				Type:         "vm",
				SubResources: []string{},
			})
		}
	}()

	// 7. ACI Containers
	wg.Add(1)
	go func() {
		defer wg.Done()
		url := "http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.ContainerInstance/containerGroups?api-version=2021-10-01"
		groups, err := fetchARMResources(url)
		if err != nil {
			return
		}
		for _, cg := range groups {
			rgName := extractResourceGroup(cg.ID)
			addResource(rgName, ResourceItem{
				Name:         cg.Name,
				Type:         "aciContainer",
				SubResources: []string{},
			})
		}
	}()

	wg.Wait()

	// Si no hay grupos creados pero hay recursos huérfanos, asegurar que estén listados
	mu.Lock()
	if len(tree) == 0 {
		tree["Sin Grupo"] = []ResourceItem{}
	}
	mu.Unlock()

	return tree, nil
}
