package models

import (
	"encoding/xml"
	"fmt"
	"net/http"
)

// ContainerListResult es la estructura auxiliar para decodificar la lista de contenedores.
type ContainerListResult struct {
	Containers []struct {
		Name string `xml:"Name"`
	} `xml:"Containers>Container"`
}

// StorageAccount representa una cuenta de almacenamiento emulada.
type StorageAccount struct {
	Name           string              `json:"name"`
	ResourceGroup  string              `json:"resourceGroup"`
	Containers     []string            `json:"containers"`
	ContainerBlobs map[string][]string `json:"containerBlobs"`
}

// NewStorageAccount crea una nueva instancia de StorageAccount.
func NewStorageAccount(name, rg string) *StorageAccount {
	return &StorageAccount{
		Name:           name,
		ResourceGroup:  rg,
		Containers:     []string{},
		ContainerBlobs: make(map[string][]string),
	}
}

// FetchContainers consulta al emulador en Docker para obtener los contenedores y sus blobs.
func (sa *StorageAccount) FetchContainers() error {
	xmlURL := fmt.Sprintf("http://localhost:4577/%s?comp=list", sa.Name)
	resp, err := http.Get(xmlURL)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	var listRes ContainerListResult
	if err := xml.NewDecoder(resp.Body).Decode(&listRes); err != nil {
		return err
	}

	for _, c := range listRes.Containers {
		sa.Containers = append(sa.Containers, c.Name)

		// Consultar los blobs dentro de cada contenedor
		blobsURL := fmt.Sprintf("http://localhost:4577/%s/%s?restype=container&comp=list", sa.Name, c.Name)
		if bResp, err := http.Get(blobsURL); err == nil {
			defer bResp.Body.Close()
			var blobList struct {
				Blobs []struct {
					Name string `xml:"Name"`
				} `xml:"Blobs>Blob"`
			}
			if err := xml.NewDecoder(bResp.Body).Decode(&blobList); err == nil {
				var blobNames []string
				for _, b := range blobList.Blobs {
					blobNames = append(blobNames, b.Name)
				}
				sa.ContainerBlobs[c.Name] = blobNames
			}
		}
	}

	return nil
}
