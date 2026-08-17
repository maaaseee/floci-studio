package models

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
)

// VirtualMachine representa el estado y comportamiento de una máquina virtual emulada.
type VirtualMachine struct {
	Name          string `json:"name"`
	ResourceGroup string `json:"resourceGroup"`
	PowerState    string `json:"powerState"` // "VM running" o "VM stopped"
	Size          string `json:"size"`
	Image         string `json:"image"`
}

// NewVirtualMachine crea una nueva instancia de VirtualMachine con valores por defecto.
func NewVirtualMachine(name, rg string) *VirtualMachine {
	return &VirtualMachine{
		Name:          name,
		ResourceGroup: rg,
		PowerState:    "Running",
		Size:          "Standard_DS1_v2",
		Image:         "Ubuntu2204",
	}
}

// FetchState consulta el emulador en Docker para obtener el estado real de energía de la VM.
func (vm *VirtualMachine) FetchState() error {
	instanceViewURL := fmt.Sprintf("http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/%s/providers/Microsoft.Compute/virtualMachines/%s/instanceView?api-version=2021-07-01", vm.ResourceGroup, vm.Name)

	resp, err := http.Get(instanceViewURL)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	var view struct {
		Statuses []struct {
			Code          string `json:"code"`
			DisplayStatus string `json:"displayStatus"`
		} `json:"statuses"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&view); err != nil {
		return err
	}

	for _, status := range view.Statuses {
		if strings.HasPrefix(status.Code, "PowerState/") {
			switch status.Code {
			case "PowerState/stopped", "PowerState/deallocated":
				vm.PowerState = "Stopped"
			case "PowerState/running":
				vm.PowerState = "Running"
			default:
				vm.PowerState = status.DisplayStatus
			}
		}
	}
	return nil
}
