package models

import (
	"strings"
)

// DatabaseAccount representa una cuenta de base de datos emulada (Cosmos DB, PostgreSQL, MySQL).
type DatabaseAccount struct {
	Name          string `json:"name"`
	ResourceGroup string `json:"resourceGroup"`
	DbType        string `json:"dbType"` // "Cosmos DB", "PostgreSQL", "MySQL"
	PowerState    string `json:"powerState,omitempty"`
}

// NewDatabaseAccount crea una nueva instancia de DatabaseAccount.
func NewDatabaseAccount(name, rg, dbType string) *DatabaseAccount {
	return &DatabaseAccount{
		Name:          name,
		ResourceGroup: rg,
		DbType:        dbType,
	}
}

// FetchState normaliza y mapea el estado de energía si lo provee el emulador de Docker.
func (db *DatabaseAccount) FetchState(state string) {
	if db.DbType == "Cosmos DB" {
		return
	}
	if strings.ToLower(state) == "stopped" {
		db.PowerState = "Stopped"
	} else {
		db.PowerState = "Running"
	}
}
