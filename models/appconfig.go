package models

// AppConfiguration representa un almacén de configuración y feature flags emulado.
type AppConfiguration struct {
	Name          string `json:"name"`
	ResourceGroup string `json:"resourceGroup"`
}

// NewAppConfiguration crea una nueva instancia de AppConfiguration.
func NewAppConfiguration(name, rg string) *AppConfiguration {
	return &AppConfiguration{
		Name:          name,
		ResourceGroup: rg,
	}
}
