// =============================================================================
// visualizer.js — Visor de recursos de Floci-az en formato de Árbol Jerárquico por Categorías
// =============================================================================

// Caché del último estado conocido de recursos
let VISUALIZER_CACHE = null;
let VISUALIZER_IS_LOADING = false;

// Recordatorio de los grupos de recursos que el usuario expandió manualmente
window.expandedResourceGroups = window.expandedResourceGroups || new Set();

function renderVisualizerSkeleton() {
    return `
        <div class="visualizer-skeleton" aria-busy="true" aria-label="Cargando recursos...">
            <div class="skeleton-group animate-pulse">
                <div class="skeleton-header"></div>
                <div class="skeleton-body">
                    <div class="skeleton-line"></div>
                    <div class="skeleton-line short"></div>
                </div>
            </div>
            <div class="skeleton-group animate-pulse">
                <div class="skeleton-header"></div>
                <div class="skeleton-body">
                    <div class="skeleton-line"></div>
                </div>
            </div>
        </div>
    `;
}

/**
 * refreshVisualizer consulta los recursos del emulador en forma de árbol y actualiza la UI.
 */
function refreshVisualizer(force = false) {
    const treeRoot       = document.getElementById('visualizer-tree-root');
    const spinner        = document.getElementById('visualizer-spinner');
    const lastUpdateLabel = document.getElementById('visualizer-last-update');
    const allCardBodies  = document.querySelectorAll('#tab-visualizer .card-body');

    if (VISUALIZER_CACHE && !force) {
        renderVisualizerTree(VISUALIZER_CACHE, treeRoot);
    } else if (!VISUALIZER_CACHE) {
        treeRoot.innerHTML = renderVisualizerSkeleton();
    }

    if (VISUALIZER_IS_LOADING) return;
    VISUALIZER_IS_LOADING = true;

    if (spinner) spinner.classList.add('active');
    allCardBodies.forEach(b => b.classList.add('refreshing'));

    window.go.main.App.GetEmulatedResources()
        .then(res => {
            VISUALIZER_CACHE = res;
            VISUALIZER_IS_LOADING = false;
            if (spinner) spinner.classList.remove('active');
            allCardBodies.forEach(b => b.classList.remove('refreshing'));

            const now = new Date();
            if (lastUpdateLabel) {
                lastUpdateLabel.textContent = `Actualizado a las ${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}:${now.getSeconds().toString().padStart(2,'0')}`;
            }

            renderVisualizerTree(res, treeRoot);
        })
        .catch(err => {
            VISUALIZER_IS_LOADING = false;
            if (spinner) spinner.classList.remove('active');
            allCardBodies.forEach(b => b.classList.remove('refreshing'));
            if (lastUpdateLabel) lastUpdateLabel.textContent = 'Error al actualizar';
            showToast('Error en el Visor', `No se pudo conectar a Floci-az: ${err}`, 'error');
        });
}

// Iconos SVG profesionales para cada categoría de servicio
const SERVICE_ICONS_SVG = {
    "group": `<svg class="tree-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>`,
    "storageAccount": `<svg class="tree-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"></path></svg>`,
    "keyVault": `<svg class="tree-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`,
    "cosmosAccount": `<svg class="tree-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>`,
    "appConfig": `<svg class="tree-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`,
    "vm": `<svg class="tree-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>`,
    "aciContainer": `<svg class="tree-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect><line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line></svg>`,
    "container": `<svg class="tree-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 0-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z"></path></svg>`,
    "secret": `<svg class="tree-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"></path></svg>`
};

const SERVICE_CATEGORIES = {
    "storageAccount": { iconKey: "storageAccount", title: "Cuentas de Almacenamiento (Storage Accounts)", emptyText: "Sin cuentas de almacenamiento creadas" },
    "keyVault":       { iconKey: "keyVault", title: "Key Vault & Secretos", emptyText: "Sin Key Vaults creados" },
    "cosmosAccount":  { iconKey: "cosmosAccount", title: "Cosmos DB Accounts", emptyText: "Sin bases de datos Cosmos DB creadas" },
    "appConfig":      { iconKey: "appConfig", title: "App Configurations", emptyText: "Sin tiendas de configuración creadas" },
    "vm":             { iconKey: "vm", title: "Máquinas Virtuales (Virtual Machines)", emptyText: "Sin máquinas virtuales emuladas" },
    "aciContainer":   { iconKey: "aciContainer", title: "Instancias de Contenedor (ACI)", emptyText: "Sin contenedores en ACI local" }
};

/**
 * renderVisualizerTree renderiza la estructura jerárquica de recursos de Azure.
 */
function renderVisualizerTree(treeData, container) {
    if (!treeData || Object.keys(treeData).length === 0) {
        container.innerHTML = '<div class="empty-state">No hay recursos ni grupos creados aún. Ejecuta comandos en la terminal para poblar el entorno.</div>';
        return;
    }

    let html = '';

    // Ordenar los grupos de recursos (Resource Groups)
    const groups = Object.keys(treeData).sort();

    groups.forEach(groupName => {
        const resources = treeData[groupName] || [];

        // Agrupar los recursos de este Resource Group por su tipo de servicio
        const grouped = {
            storageAccount: [],
            keyVault: [],
            cosmosAccount: [],
            appConfig: [],
            vm: [],
            aciContainer: []
        };

        resources.forEach(res => {
            if (grouped[res.type] !== undefined) {
                grouped[res.type].push(res);
            }
        });

        const isExpanded = window.expandedResourceGroups.has(groupName);

        html += `
        <div class="tree-group ${isExpanded ? '' : 'collapsed'}" data-group-name="${escapeHtml(groupName)}">
            <div class="tree-group-header" onclick="window.toggleResourceGroup(this)">
                <div class="header-title-container">
                    <svg class="chevron-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                    ${SERVICE_ICONS_SVG.group}
                    <span>${escapeHtml(groupName)}</span>
                </div>
                <span class="resource-badge">Resource Group</span>
            </div>
            <div class="tree-group-content">
        `;

        // Iterar sobre todas las categorías de servicios para listarlas de forma fija
        Object.keys(SERVICE_CATEGORIES).forEach(categoryKey => {
            const cat = SERVICE_CATEGORIES[categoryKey];
            const iconSvg = SERVICE_ICONS_SVG[cat.iconKey];
            const items = grouped[categoryKey];
            const hasItems = items && items.length > 0;

            html += `
            <div class="tree-category">
                <div class="category-header ${hasItems ? 'active' : 'empty'}">
                    ${iconSvg}
                    <span>${cat.title}</span>
                    <span class="category-count-badge">${hasItems ? items.length : 0}</span>
                </div>
                <div class="category-items">
            `;

            if (!hasItems) {
                html += `<div class="category-empty-text">${cat.emptyText}</div>`;
            } else {
                items.forEach(res => {
                    html += `
                    <div class="tree-resource-item">
                        <div class="tree-resource-item-header">
                            <div class="tree-resource-item-title">
                                <strong class="tree-resource-item-name">${escapeHtml(res.name)}</strong>
                            </div>
                        </div>
                    `;

                    // Renderizar sub-recursos (Blobs, secretos, tablas, etc.)
                    if (res.subResources && res.subResources.length > 0) {
                        html += `<div class="tree-sub-resources">`;
                        res.subResources.forEach(sub => {
                            let subIconSvg = SERVICE_ICONS_SVG.container;
                            let subLabel = "Blob Container";
                            if (res.type === "keyVault") {
                                subIconSvg = SERVICE_ICONS_SVG.secret;
                                subLabel = "Secret";
                            }
                            html += `
                            <div class="tree-sub-resource-row">
                                <div class="tree-sub-resource-left">
                                    ${subIconSvg}
                                    <span>${escapeHtml(sub)}</span>
                                </div>
                                <span class="tree-sub-resource-type">${subLabel}</span>
                            </div>
                            `;
                        });
                        html += `</div>`;
                    }

                    html += `</div>`;
                });
            }

            html += `
                </div>
            </div>
            `;
        });

        html += `
            </div>
        </div>
        `;
    });

    container.innerHTML = html;
}

/** Se llama desde el sistema de tabs al entrar al visualizador. */
function onVisualizerTabEnter() {
    refreshVisualizer(false);
}

// Handler global para contraer/expandir los Grupos de Recursos
window.toggleResourceGroup = function(header) {
    const group = header.closest('.tree-group');
    const groupName = group.getAttribute('data-group-name');
    
    const isCollapsed = group.classList.toggle('collapsed');
    
    if (groupName) {
        if (isCollapsed) {
            window.expandedResourceGroups.delete(groupName);
        } else {
            window.expandedResourceGroups.add(groupName);
        }
    }
};

// Filtro del visor en tiempo real
window.filterVisualizer = function(query) {
    const term = query.toLowerCase().trim();
    const groups = document.querySelectorAll('.tree-group');
    
    groups.forEach(group => {
        let hasMatchingResources = false;
        const categories = group.querySelectorAll('.tree-category');
        
        categories.forEach(cat => {
            let catHasMatches = false;
            const items = cat.querySelectorAll('.tree-resource-item');
            
            items.forEach(item => {
                const name = (item.querySelector('.tree-resource-item-name')?.textContent || '').toLowerCase();
                if (name.includes(term)) {
                    item.style.display = 'block';
                    catHasMatches = true;
                    hasMatchingResources = true;
                } else {
                    item.style.display = 'none';
                }
            });
            
            if (catHasMatches) {
                cat.style.display = 'block';
                const header = cat.querySelector('.category-header');
                if (header) {
                    header.style.display = 'flex';
                }
            } else {
                cat.style.display = 'none';
            }
        });
        
        if (hasMatchingResources || term === '') {
            group.style.display = 'block';
        } else {
            group.style.display = 'none';
        }
    });
};

// Panel lateral Drawer de Detalles
window.openVisualizerDrawer = function(groupName, categoryKey, resourceName) {
    const groupResources = VISUALIZER_CACHE[groupName] || [];
    const resource = groupResources.find(r => r.name === resourceName && r.type === categoryKey);
    if (!resource) return;

    const drawer = document.getElementById('visualizer-drawer');
    const drawerBody = document.getElementById('visualizer-drawer-body');
    if (!drawer || !drawerBody) return;

    let actionButtons = '';
    let additionalInfo = '';

    if (resource.type === 'vm') {
        const isStopped = resource.properties && resource.properties.powerState === 'VM stopped';
        actionButtons = `
            <div class="drawer-actions-container">
                <button class="btn-primary" onclick="window.toggleVMState('${groupName}', '${resourceName}', ${isStopped})">
                    ${isStopped ? 'Iniciar VM' : 'Detener VM'}
                </button>
            </div>
        `;
        additionalInfo = `
            <div class="drawer-section">
                <h4>Estado de Energía</h4>
                <div class="drawer-meta-table">
                    <div class="drawer-meta-row">
                        <span class="drawer-meta-label">Power State:</span>
                        <span class="drawer-meta-value" style="color: ${isStopped ? 'var(--accent-red)' : 'var(--accent-green)'}; font-weight: 700;">${resource.properties ? resource.properties.powerState : 'Unknown'}</span>
                    </div>
                </div>
            </div>
        `;
    } else if (resource.type === 'storageAccount') {
        actionButtons = `
            <div class="drawer-actions-container">
                <button class="btn-primary" onclick="navigator.clipboard.writeText('DefaultEndpointsProtocol=http;AccountName=${resourceName};AccountKey=mockKey123==;BlobEndpoint=http://127.0.0.1:4577/${resourceName};').then(() => showToast('Copiado', 'Cadena de conexión copiada', 'success'))">Copiar Connection String</button>
            </div>
        `;
    } else if (resource.type === 'keyVault') {
        actionButtons = `
            <div class="drawer-actions-container">
                <button class="btn-primary" onclick="window.showKeyVaultSecrets('${resourceName}')">Ver Secretos</button>
            </div>
        `;
    }

    drawerBody.innerHTML = `
        <div class="drawer-section">
            <h4>Detalles Básicos</h4>
            <div class="drawer-meta-table">
                <div class="drawer-meta-row">
                    <span class="drawer-meta-label">Nombre:</span>
                    <span class="drawer-meta-value">${escapeHtml(resource.name)}</span>
                </div>
                <div class="drawer-meta-row">
                    <span class="drawer-meta-label">Tipo:</span>
                    <span class="drawer-meta-value">${escapeHtml(resource.type)}</span>
                </div>
                <div class="drawer-meta-row">
                    <span class="drawer-meta-label">Grupo:</span>
                    <span class="drawer-meta-value">${escapeHtml(groupName)}</span>
                </div>
            </div>
        </div>
        ${additionalInfo}
        <div class="drawer-section">
            <h4>Propiedades completas (JSON)</h4>
            <pre class="drawer-code-block">${escapeHtml(JSON.stringify(resource, null, 2))}</pre>
        </div>
        ${actionButtons}
    `;

    drawer.classList.add('open');
};

window.closeVisualizerDrawer = function() {
    const drawer = document.getElementById('visualizer-drawer');
    if (drawer) drawer.classList.remove('open');
};

window.toggleVMState = function(groupName, vmName, start) {
    const cmd = start 
        ? `az vm start --resource-group ${groupName} --name ${vmName}`
        : `az vm stop --resource-group ${groupName} --name ${vmName}`;
    
    showToast('Ejecutando acción...', `Enviando comando: ${cmd}`, 'info');
    
    const cmdInput = document.getElementById('cmd-input');
    if (cmdInput) {
        cmdInput.value = cmd;
        cmdInput.dispatchEvent(new Event('input'));
    }
    const terminalTabBtn = document.querySelector('[data-tab="tab-terminal"]');
    if (terminalTabBtn) terminalTabBtn.click();
    window.closeVisualizerDrawer();
};

window.showKeyVaultSecrets = function(vaultName) {
    const cmd = `az keyvault secret list --vault-name ${vaultName}`;
    showToast('Consultando secretos...', `Enviando comando: ${cmd}`, 'info');
    
    const cmdInput = document.getElementById('cmd-input');
    if (cmdInput) {
        cmdInput.value = cmd;
        cmdInput.dispatchEvent(new Event('input'));
    }
    const terminalTabBtn = document.querySelector('[data-tab="tab-terminal"]');
    if (terminalTabBtn) terminalTabBtn.click();
    window.closeVisualizerDrawer();
};

// Exportación de Infraestructura (IaC Exporter)
window.exportInfrastructure = function() {
    if (!VISUALIZER_CACHE || Object.keys(VISUALIZER_CACHE).length === 0) {
        showToast('Sin recursos', 'No hay recursos simulados para exportar.', 'warning');
        return;
    }

    let script = '#!/bin/bash\n# Script generado por Floci-az Studio\n# Recrea la infraestructura local en Azure real\n\n';
    
    Object.keys(VISUALIZER_CACHE).forEach(rg => {
        script += `# ---------------------------------------------------------\n`;
        script += `# GRUPO DE RECURSOS: ${rg}\n`;
        script += `# ---------------------------------------------------------\n`;
        script += `az group create --name "${rg}" --location "eastus"\n\n`;
        
        const resources = VISUALIZER_CACHE[rg] || [];
        
        // Storage Accounts first
        resources.filter(r => r.type === 'storageAccount').forEach(r => {
            script += `echo "Creando Storage Account: ${r.name}..."\n`;
            script += `az storage account create --name "${r.name}" --resource-group "${rg}" --location "eastus" --sku "Standard_LRS"\n\n`;
        });
        
        // Key Vaults
        resources.filter(r => r.type === 'keyVault').forEach(r => {
            script += `echo "Creando Key Vault: ${r.name}..."\n`;
            script += `az keyvault create --name "${r.name}" --resource-group "${rg}" --location "eastus"\n\n`;
            if (r.properties && r.properties.secrets) {
                Object.keys(r.properties.secrets).forEach(secName => {
                    const secVal = r.properties.secrets[secName];
                    script += `az keyvault secret set --vault-name "${r.name}" --name "${secName}" --value "${secVal}"\n`;
                });
                script += '\n';
            }
        });
        
        // Cosmos DB
        resources.filter(r => r.type === 'cosmosAccount').forEach(r => {
            script += `echo "Creando Cosmos DB: ${r.name}..."\n`;
            script += `az cosmosdb create --name "${r.name}" --resource-group "${rg}"\n\n`;
        });
        
        // App Config
        resources.filter(r => r.type === 'appConfig').forEach(r => {
            script += `echo "Creando App Configuration: ${r.name}..."\n`;
            script += `az appconfig create --name "${r.name}" --resource-group "${rg}" --location "eastus"\n\n`;
        });
        
        // VMs
        resources.filter(r => r.type === 'vm').forEach(r => {
            script += `echo "Creando Virtual Machine: ${r.name}..."\n`;
            script += `az vm create --resource-group "${rg}" --name "${r.name}" --image "Ubuntu2204" --admin-username "azureuser" --generate-ssh-keys\n\n`;
        });
        
        // ACI Containers
        resources.filter(r => r.type === 'aciContainer').forEach(r => {
            script += `echo "Creando ACI Container: ${r.name}..."\n`;
            script += `az container create --resource-group "${rg}" --name "${r.name}" --image "nginx:alpine" --ports 80\n\n`;
        });
    });

    const modal = document.getElementById('export-modal');
    const area = document.getElementById('export-script-area');
    if (modal && area) {
        area.value = script.replace(/\\n/g, '\n');
        modal.style.display = 'flex';
    }
};

window.closeExportModal = function() {
    const modal = document.getElementById('export-modal');
    if (modal) modal.style.display = 'none';
};

window.copyExportScript = function() {
    const area = document.getElementById('export-script-area');
    if (area) {
        navigator.clipboard.writeText(area.value).then(() => {
            showToast('Script copiado', 'El script Azure CLI ha sido copiado al portapapeles.', 'success');
        });
    }
};
