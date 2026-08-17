package models

// ContainerRegistry representa un registro de contenedores privado ACR emulado.
type ContainerRegistry struct {
	Name          string `json:"name"`
	ResourceGroup string `json:"resourceGroup"`
	Sku           string `json:"sku"`
}

// NewContainerRegistry crea una nueva instancia de ContainerRegistry.
func NewContainerRegistry(name, rg string) *ContainerRegistry {
	return &ContainerRegistry{
		Name:          name,
		ResourceGroup: rg,
		Sku:           "Standard",
	}
}
