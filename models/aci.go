package models

// ACIContainer representa una instancia de contenedor Docker en Azure Container Instances (ACI).
type ACIContainer struct {
	Name          string `json:"name"`
	ResourceGroup string `json:"resourceGroup"`
}

// NewACIContainer crea una nueva instancia de ACIContainer.
func NewACIContainer(name, rg string) *ACIContainer {
	return &ACIContainer{
		Name:          name,
		ResourceGroup: rg,
	}
}
