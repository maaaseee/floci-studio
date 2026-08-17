package models

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
)

// KeyVault representa un almacén de secretos Key Vault emulado.
type KeyVault struct {
	Name          string   `json:"name"`
	ResourceGroup string   `json:"resourceGroup"`
	Secrets       []string `json:"secrets"`
}

// NewKeyVault crea una nueva instancia de KeyVault.
func NewKeyVault(name, rg string) *KeyVault {
	return &KeyVault{
		Name:          name,
		ResourceGroup: rg,
		Secrets:       []string{},
	}
}

// FetchSecrets consulta al emulador en Docker para obtener los nombres de los secretos del almacén.
func (kv *KeyVault) FetchSecrets() error {
	secURL := fmt.Sprintf("http://localhost:4577/%s-keyvault/secrets?api-version=7.4", kv.Name)
	req, err := http.NewRequest("GET", secURL, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer mock-token")

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	var result struct {
		Value []struct {
			ID string `json:"id"`
		} `json:"value"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return err
	}

	for _, item := range result.Value {
		parts := strings.Split(item.ID, "/")
		if len(parts) > 0 {
			kv.Secrets = append(kv.Secrets, parts[len(parts)-1])
		}
	}

	return nil
}
