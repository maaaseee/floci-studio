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
            if (typeof window.updateKeychain === 'function') {
                window.updateKeychain(res);
            }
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
    "containerRegistry": `<svg class="tree-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line><line x1="15" y1="21" x2="15" y2="9"></line></svg>`,
    "container": `<svg class="tree-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 0-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z"></path></svg>`,
    "secret": `<svg class="tree-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"></path></svg>`
};

const SERVICE_CATEGORIES = {
    "storageAccount": { iconKey: "storageAccount", title: "Cuentas de Almacenamiento (Storage Accounts)", emptyText: "Sin cuentas de almacenamiento creadas" },
    "keyVault":       { iconKey: "keyVault", title: "Key Vault & Secretos", emptyText: "Sin Key Vaults creados" },
    "database":       { iconKey: "cosmosAccount", title: "Bases de Datos (Databases)", emptyText: "Sin bases de datos creadas" },
    "appConfig":      { iconKey: "appConfig", title: "App Configurations", emptyText: "Sin tiendas de configuración creadas" },
    "vm":             { iconKey: "vm", title: "Máquinas Virtuales (Virtual Machines)", emptyText: "Sin máquinas virtuales emuladas" },
    "containerRegistry": { iconKey: "containerRegistry", title: "Registros de Contenedores (ACR)", emptyText: "Sin registros de contenedores (ACR) creados" }
};

/**
 * renderVisualizerTree renderiza la estructura jerárquica de recursos de Azure.
 */
function renderVisualizerTree(treeData, container) {
    if (!treeData || Object.keys(treeData).length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; padding: 40px 20px; text-align: center; border: 1.5px dashed var(--border-color); border-radius: var(--radius-lg); background: rgba(255,255,255,0.01);">
                <div style="width: 48px; height: 48px; border-radius: 50%; background: rgba(234, 179, 8, 0.1); border: 1.5px solid var(--accent-yellow); display: flex; align-items: center; justify-content: center; color: var(--accent-yellow);">
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                </div>
                <div style="max-width: 420px; display: flex; flex-direction: column; align-items: center;">
                    <h3 style="font-size: 1.05rem; font-weight: 700; color: var(--text-main); margin-bottom: 8px;">No se encontraron Resource Groups</h3>
                    <p style="font-size: 0.85rem; color: var(--text-muted); line-height: 1.5; margin-bottom: 16px;">
                        Para poder desplegar cualquier recurso (VMs, Storages, registros o bases de datos), primero debes crear un Grupo de Recursos donde alojarlos.
                    </p>
                    <div style="width: 100%; max-width: 320px; background: rgba(0, 0, 0, 0.2); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 8px 12px; font-family: var(--font-mono); font-size: 0.8rem; color: var(--accent-blue); display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px;">
                        <span>az group create -n sandbox-rg -l eastus</span>
                        <button class="btn-primary" style="padding: 4px 8px; font-size: 0.72rem;" onclick="navigator.clipboard.writeText('az group create --name sandbox-rg --location eastus').then(() => showToast('Copiado', 'Comando copiado', 'success'))">Copiar</button>
                    </div>
                    <span style="font-size: 0.78rem; color: var(--text-muted); font-style: italic;">
                        Copia el comando anterior y ejecútalo en la pestaña "Terminal & Learn".
                    </span>
                </div>
            </div>
        `;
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
            database: [],
            appConfig: [],
            vm: [],
            containerRegistry: []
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
                    let stateBadge = '';
                    if (res.properties && res.properties.powerState) {
                        const isRunning = res.properties.powerState === 'Running' || res.properties.powerState === 'VM running';
                        stateBadge = window.renderStatusIndicator(isRunning);
                    }

                    let dbTypeBadge = '';
                    if (res.properties && res.properties.dbType) {
                        dbTypeBadge = `<span class="db-type-badge" style="font-size: 0.7rem; padding: 2px 6px; border-radius: 4px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08); color: var(--text-muted); margin-left: 8px; font-weight: 600; vertical-align: middle;">${escapeHtml(res.properties.dbType)}</span>`;
                    }

                    html += `
                    <div class="tree-resource-item" onclick="window.openVisualizerDrawer('${escapeHtml(groupName)}', '${escapeHtml(categoryKey)}', '${escapeHtml(res.name)}')">
                        <div class="tree-resource-item-header">
                            <div class="tree-resource-item-title" style="display: flex; align-items: center; gap: 4px; flex-wrap: wrap;">
                                <strong class="tree-resource-item-name">${escapeHtml(res.name)}</strong>
                                ${dbTypeBadge}
                                ${stateBadge}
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
        const powerState = (resource.properties && resource.properties.powerState) || 'Running';
        const isStopped = powerState === 'Stopped' || powerState === 'VM stopped';
        additionalInfo = `
            <div class="drawer-section">
                <h4>Estado de Energía</h4>
                <div class="drawer-meta-table">
                    <div class="drawer-meta-row">
                        <span class="drawer-meta-label">Power State:</span>
                        <span class="drawer-meta-value">${window.renderStatusIndicator(!isStopped)}</span>
                    </div>
                </div>
                <div style="margin-top: 8px;">
                    <button class="btn-primary" style="width: 100%; padding: 8px;" onclick="window.toggleVMState('${groupName}', '${resourceName}', ${isStopped})">
                        ${isStopped ? 'Iniciar VM' : 'Detener VM'}
                    </button>
                </div>
            </div>
            <div class="drawer-section">
                <h4>Acciones de Administración</h4>
                <div style="display: flex; flex-direction: column; gap: 8px;">
                    <button class="btn-secondary" style="width: 100%; padding: 8px;" onclick="window.loadResizeVMCommand('${groupName}', '${resourceName}')">
                        Redimensionar (Resize)
                    </button>
                    <button class="btn-secondary" style="width: 100%; padding: 8px;" onclick="window.loadUpdateVMCommand('${groupName}', '${resourceName}')">
                        Editar Tags (Update)
                    </button>
                    <button class="btn-danger" style="width: 100%; padding: 8px; background-color: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.4); color: var(--accent-red);" onclick="window.deleteVM('${groupName}', '${resourceName}')">
                        Eliminar VM (Delete)
                    </button>
                </div>
            </div>
        `;
    } else if (resource.type === 'database' && resource.properties && resource.properties.powerState) {
        const powerState = resource.properties.powerState;
        const isStopped = powerState === 'Stopped' || powerState === 'VM stopped';
        additionalInfo = `
            <div class="drawer-section">
                <h4>Estado del Servidor</h4>
                <div class="drawer-meta-table">
                    <div class="drawer-meta-row">
                        <span class="drawer-meta-label">Power State:</span>
                        <span class="drawer-meta-value">${window.renderStatusIndicator(!isStopped)}</span>
                    </div>
                </div>
            </div>
        `;
    } else if (resource.type === 'storageAccount') {
        let containersHtml = '';
        if (resource.properties && resource.properties.containerBlobs) {
            Object.keys(resource.properties.containerBlobs).forEach(containerName => {
                const blobs = resource.properties.containerBlobs[containerName] || [];
                let blobsListHtml = '';
                if (blobs.length === 0) {
                    blobsListHtml = '<li style="color: var(--text-muted); font-style: italic; font-size: 0.78rem;">Sin blobs (vacío)</li>';
                } else {
                    blobs.forEach(blobName => {
                        blobsListHtml += `
                            <li style="display: flex; align-items: center; gap: 6px; font-family: var(--font-mono); font-size: 0.78rem; padding: 2px 0;">
                                <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--accent-blue); flex-shrink: 0;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                                <span style="word-break: break-all;">${escapeHtml(blobName)}</span>
                            </li>
                        `;
                    });
                }
                containersHtml += `
                    <div style="border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 12px; background: rgba(255, 255, 255, 0.01); display: flex; flex-direction: column; gap: 8px; margin-bottom: 8px;">
                        <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255, 255, 255, 0.04); padding-bottom: 6px;">
                            <span style="font-weight: 700; font-size: 0.82rem; color: var(--text-main); display: flex; align-items: center; gap: 6px;">
                                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--accent-yellow);"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                                ${escapeHtml(containerName)}
                            </span>
                            <span style="font-size: 0.68rem; color: var(--text-muted); background: rgba(255,255,255,0.04); padding: 1px 5px; border-radius: 4px; font-weight: 600;">Contenedor</span>
                        </div>
                        <ul style="margin: 0; padding-left: 6px; list-style: none; display: flex; flex-direction: column; gap: 4px;">
                            ${blobsListHtml}
                        </ul>
                    </div>
                `;
            });
        }

        if (!containersHtml) {
            containersHtml = '<div style="color: var(--text-muted); font-style: italic; font-size: 0.8rem;">Sin contenedores de almacenamiento creados.</div>';
        }

        additionalInfo = `
            <div class="drawer-section">
                <h4>Contenedores y Blobs</h4>
                <div style="display: flex; flex-direction: column; max-height: 280px; overflow-y: auto; padding-right: 4px;">
                    ${containersHtml}
                </div>
            </div>
            <div class="drawer-section">
                <h4>Acciones de Almacenamiento</h4>
                <button class="btn-primary" style="width: 100%; padding: 8px;" onclick="navigator.clipboard.writeText('DefaultEndpointsProtocol=http;AccountName=${resourceName};AccountKey=mockKey123==;BlobEndpoint=http://127.0.0.1:4577/${resourceName};').then(() => showToast('Copiado', 'Cadena de conexión copiada', 'success'))">Copiar Connection String</button>
            </div>
        `;
    } else if (resource.type === 'keyVault') {
        additionalInfo = `
            <div class="drawer-section">
                <h4>Secretos del Almacén</h4>
                <button class="btn-primary" style="width: 100%; padding: 8px;" onclick="window.showKeyVaultSecrets('${resourceName}')">Ver Secretos en Consola</button>
            </div>
        `;
    } else if (resource.type === 'containerRegistry') {
        const loginServer = `${resourceName}.azurecr.io`;
        additionalInfo = `
            <div class="drawer-section">
                <h4>Detalles del Registro</h4>
                <div class="drawer-meta-table">
                    <div class="drawer-meta-row">
                        <span class="drawer-meta-label">Login Server:</span>
                        <span class="drawer-meta-value" style="font-family: var(--font-mono); font-size: 0.8rem;">${loginServer}</span>
                    </div>
                </div>
            </div>
            <div class="drawer-section">
                <h4>Acciones de ACR</h4>
                <div style="display: flex; flex-direction: column; gap: 8px;">
                    <button class="btn-primary" style="width: 100%; padding: 8px;" onclick="window.loadAcrCredentialsCommand('${resourceName}', '${groupName}')">Ver Credenciales</button>
                    <button class="btn-secondary" style="width: 100%; padding: 8px;" onclick="window.loadAcrImportCommand('${resourceName}', '${groupName}')">Importar Imagen</button>
                </div>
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
    `;

    drawer.classList.add('open');
};

window.closeVisualizerDrawer = function() {
    const drawer = document.getElementById('visualizer-drawer');
    if (drawer) drawer.classList.remove('open');
};

window.toggleVMState = function(groupName, vmName, start) {
    const cmd = start 
        ? `vm start --resource-group ${groupName} --name ${vmName}`
        : `vm stop --resource-group ${groupName} --name ${vmName}`;
    
    showToast('Ejecutando acción...', `Enviando comando: az ${cmd}`, 'info');
    
    const cmdInput = document.getElementById('cmd-input');
    if (cmdInput) {
        cmdInput.value = cmd;
        cmdInput.dispatchEvent(new Event('input'));
    }
    const terminalTabBtn = document.querySelector('[data-tab="tab-terminal"]');
    if (terminalTabBtn) terminalTabBtn.click();
    window.closeVisualizerDrawer();
};

window.deleteVM = function(groupName, vmName) {
    const cmd = `vm delete --resource-group ${groupName} --name ${vmName}`;
    showToast('Eliminando VM...', `Enviando comando: az ${cmd}`, 'warning');
    
    const cmdInput = document.getElementById('cmd-input');
    if (cmdInput) {
        cmdInput.value = cmd;
        cmdInput.dispatchEvent(new Event('input'));
    }
    const terminalTabBtn = document.querySelector('[data-tab="tab-terminal"]');
    if (terminalTabBtn) terminalTabBtn.click();
    window.closeVisualizerDrawer();
};

window.loadResizeVMCommand = function(groupName, vmName) {
    const cmd = `vm resize --resource-group ${groupName} --name ${vmName} --size Standard_DS2_v2`;
    showToast('Redimensionar VM', 'Comando cargado en la consola. Cambia el tamaño según necesites.', 'info');
    
    const cmdInput = document.getElementById('cmd-input');
    if (cmdInput) {
        cmdInput.value = cmd;
        cmdInput.dispatchEvent(new Event('input'));
    }
    const terminalTabBtn = document.querySelector('[data-tab="tab-terminal"]');
    if (terminalTabBtn) terminalTabBtn.click();
    window.closeVisualizerDrawer();
};

window.loadUpdateVMCommand = function(groupName, vmName) {
    const cmd = `vm update --resource-group ${groupName} --name ${vmName} --set tags.env=dev`;
    showToast('Editar VM', 'Comando cargado en la consola. Configura los tags u otros valores.', 'info');
    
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
    const cmd = `keyvault secret list --vault-name ${vaultName}`;
    showToast('Consultando secretos...', `Enviando comando: az ${cmd}`, 'info');
    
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
        
        // Databases (Cosmos DB, PostgreSQL, MySQL)
        resources.filter(r => r.type === 'database').forEach(r => {
            const dbType = r.properties ? r.properties.dbType : 'Cosmos DB';
            if (dbType === 'Cosmos DB') {
                script += `echo "Creando Cosmos DB: ${r.name}..."\n`;
                script += `az cosmosdb create --name "${r.name}" --resource-group "${rg}"\n\n`;
            } else if (dbType === 'PostgreSQL') {
                const adminUser = (r.properties && r.properties.administratorLogin) || 'postgres';
                script += `echo "Creando PostgreSQL Flexible Server: ${r.name}..."\n`;
                script += `az postgres flexible-server create --resource-group "${rg}" --name "${r.name}" --admin-user "${adminUser}" --admin-password "P@ssw0rd123!"\n\n`;
            } else if (dbType === 'MySQL') {
                const adminUser = (r.properties && r.properties.administratorLogin) || 'mysqladmin';
                script += `echo "Creando MySQL Flexible Server: ${r.name}..."\n`;
                script += `az mysql flexible-server create --resource-group "${rg}" --name "${r.name}" --admin-user "${adminUser}" --admin-password "P@ssw0rd123!"\n\n`;
            }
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
        
        // ACR Registries
        resources.filter(r => r.type === 'containerRegistry').forEach(r => {
            script += `echo "Creando ACR Registry: ${r.name}..."\n`;
            script += `az acr create --resource-group "${rg}" --name "${r.name}" --sku "Standard"\n\n`;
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

window.loadAcrCredentialsCommand = function(registryName, groupName) {
    const cmd = `acr credential show --name ${registryName} --resource-group ${groupName}`;
    showToast('Consultar Credenciales', 'Comando cargado en consola.', 'info');
    const cmdInput = document.getElementById('cmd-input');
    if (cmdInput) {
        cmdInput.value = cmd;
        cmdInput.dispatchEvent(new Event('input'));
    }
    const terminalTabBtn = document.querySelector('[data-tab="tab-terminal"]');
    if (terminalTabBtn) terminalTabBtn.click();
    window.closeVisualizerDrawer();
};

window.loadAcrImportCommand = function(registryName, groupName) {
    const cmd = `acr import --name ${registryName} --source docker.io/library/nginx:alpine --image nginx:alpine`;
    showToast('Importar Imagen', 'Comando cargado en consola. Ajusta la imagen de origen y destino.', 'info');
    const cmdInput = document.getElementById('cmd-input');
    if (cmdInput) {
        cmdInput.value = cmd;
        cmdInput.dispatchEvent(new Event('input'));
    }
    const terminalTabBtn = document.querySelector('[data-tab="tab-terminal"]');
    if (terminalTabBtn) terminalTabBtn.click();
    window.closeVisualizerDrawer();
};

// Cargar llavero desde LocalStorage
window.getStorageKeychain = function() {
    try {
        return JSON.parse(localStorage.getItem('floci_storage_keychain')) || [];
    } catch(e) {
        return [];
    }
};

window.saveStorageKeychain = function(keychain) {
    localStorage.setItem('floci_storage_keychain', JSON.stringify(keychain));
};

window.updateKeychain = function(treeData) {
    let keychain = window.getStorageKeychain();
    let updated = false;

    // Buscar cuentas en la respuesta
    Object.keys(treeData).forEach(rg => {
        const resources = treeData[rg] || [];
        resources.forEach(res => {
            if (res.type === 'storageAccount') {
                const exists = keychain.some(item => item.name === res.name);
                if (!exists) {
                    keychain.push({
                        name: res.name,
                        rg: rg
                    });
                    updated = true;
                }
            }
        });
    });

    if (updated) {
        window.saveStorageKeychain(keychain);
    }
    window.renderKeychainList();
};

window.removeKeychainItem = function(name) {
    let keychain = window.getStorageKeychain();
    keychain = keychain.filter(item => item.name !== name);
    window.saveStorageKeychain(keychain);
    window.renderKeychainList();
};

window.renderKeychainList = function() {
    const listElement = document.getElementById('keychain-list');
    const emptyState = document.getElementById('keychain-empty-state');
    if (!listElement) return;

    const keychain = window.getStorageKeychain();

    if (keychain.length === 0) {
        listElement.style.display = 'none';
        if (emptyState) emptyState.style.display = 'block';
        return;
    }

    listElement.style.display = 'grid';
    if (emptyState) emptyState.style.display = 'none';

    listElement.innerHTML = keychain.map(item => {
        const connStr = `DefaultEndpointsProtocol=http;AccountName=${item.name};AccountKey=mockKey123==;BlobEndpoint=http://127.0.0.1:4577/${item.name};`;
        return `
            <div style="border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 14px; background: rgba(255, 255, 255, 0.01); display: flex; flex-direction: column; gap: 10px;">
                <div style="display: flex; align-items: flex-start; justify-content: space-between;">
                    <div style="display: flex; flex-direction: column; gap: 2px;">
                        <span style="font-weight: 700; font-size: 0.88rem; color: var(--text-main); display: flex; align-items: center; gap: 6px;">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" style="color: var(--accent-blue)"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                            ${escapeHtml(item.name)}
                        </span>
                        <span style="font-size: 0.72rem; color: var(--text-muted);">RG: ${escapeHtml(item.rg)}</span>
                    </div>
                    <button class="btn-danger" style="padding: 4px 6px; font-size: 0.7rem; background: transparent; border: 1px solid rgba(239, 68, 68, 0.3); color: var(--accent-red); border-radius: var(--radius-sm); cursor: pointer;" onclick="window.removeKeychainItem('${escapeHtml(item.name)}')">
                        Quitar
                    </button>
                </div>
                <div style="display: flex; gap: 8px;">
                    <button class="btn-primary" style="flex: 1; padding: 6px; font-size: 0.75rem;" onclick="navigator.clipboard.writeText('${escapeHtml(connStr)}').then(() => showToast('Copiado', 'Cadena de conexión copiada', 'success'))">
                        Copiar Connection String
                    </button>
                </div>
            </div>
        `;
    }).join('');
};

// Renderizar llavero por primera vez al cargar
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        window.renderKeychainList();
    }, 100);
});

window.openDockerConfigModal = function() {
    const modal = document.getElementById('docker-config-modal');
    const area = document.getElementById('docker-compose-area');
    if (modal && area) {
        fetch('data/docker-compose.yml')
            .then(resp => {
                if (!resp.ok) throw new Error("HTTP error " + resp.status);
                return resp.text();
            })
            .then(content => {
                area.value = content;
                modal.style.display = 'flex';
            })
            .catch(err => {
                area.value = "Error al leer docker-compose.yml: " + err.message;
                modal.style.display = 'flex';
            });
    }
};

window.closeDockerConfigModal = function() {
    const modal = document.getElementById('docker-config-modal');
    if (modal) modal.style.display = 'none';
};

window.copyDockerComposeFileContent = function() {
    const area = document.getElementById('docker-compose-area');
    if (area) {
        navigator.clipboard.writeText(area.value).then(() => {
            showToast('Copiado', 'Contenido de docker-compose.yml copiado al portapapeles.', 'success');
        });
    }
};
