// =============================================================================
// visualizer.js — Visor de recursos de Floci-az en formato de Árbol Jerárquico por Categorías
// =============================================================================

// Caché del último estado conocido de recursos
let VISUALIZER_CACHE = null;
let VISUALIZER_IS_LOADING = false;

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
        treeRoot.innerHTML = '<div class="empty-state">Consultando la estructura de recursos en Floci-az...</div>';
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
    "group": `<svg class="tree-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--accent-blue);"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>`,
    "storageAccount": `<svg class="tree-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #60a5fa;"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"></path></svg>`,
    "keyVault": `<svg class="tree-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #fbbf24;"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`,
    "cosmosAccount": `<svg class="tree-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #a78bfa;"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>`,
    "appConfig": `<svg class="tree-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #34d399;"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`,
    "vm": `<svg class="tree-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #f87171;"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>`,
    "aciContainer": `<svg class="tree-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #22d3ee;"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect><line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line></svg>`,
    "container": `<svg class="tree-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #38bdf8; opacity: 0.85;"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 0-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z"></path></svg>`,
    "secret": `<svg class="tree-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #fbbf24; opacity: 0.85;"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"></path></svg>`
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

        html += `
        <div class="tree-group" style="margin-bottom: 20px; border: 1px solid rgba(255,255,255,0.03); border-radius: 8px; background: rgba(255,255,255,0.01); overflow: hidden; width: 100%;">
            <div class="tree-group-header" style="display: flex; align-items: center; justify-content: space-between; padding: 14px 18px; background: rgba(255,255,255,0.02); border-bottom: 1px solid rgba(255,255,255,0.03); font-weight: 600;">
                <div style="display: flex; align-items: center; gap: 10px;">
                    ${SERVICE_ICONS_SVG.group}
                    <span style="color: var(--text-color); font-size: 1rem;">${escapeHtml(groupName)}</span>
                </div>
                <span class="resource-badge" style="background: rgba(30,144,255,0.1); color: var(--accent-blue); border: 1px solid rgba(30,144,255,0.2);">Resource Group</span>
            </div>
            <div class="tree-group-content" style="padding: 12px 18px 18px 18px; display: flex; flex-direction: column; gap: 14px;">
        `;

        // Iterar sobre todas las categorías de servicios para listarlas de forma fija
        Object.keys(SERVICE_CATEGORIES).forEach(categoryKey => {
            const cat = SERVICE_CATEGORIES[categoryKey];
            const iconSvg = SERVICE_ICONS_SVG[cat.iconKey];
            const items = grouped[categoryKey];
            const hasItems = items && items.length > 0;

            html += `
            <div class="tree-category" style="margin-left: 10px;">
                <div class="category-header" style="display: flex; align-items: center; gap: 10px; font-size: 0.88rem; font-weight: 600; color: ${hasItems ? 'var(--text-main)' : 'var(--text-muted)'}; margin-bottom: 6px; opacity: ${hasItems ? '1' : '0.65'};">
                    ${iconSvg}
                    <span>${cat.title}</span>
                    <span style="font-size: 0.78rem; font-weight: 400; color: var(--text-muted)">(${hasItems ? items.length : 0})</span>
                </div>
                <div class="category-items" style="margin-left: 18px; padding-left: 12px; border-left: 1px dashed rgba(255,255,255,0.06); display: flex; flex-direction: column; gap: 8px; margin-top: 4px;">
            `;

            if (!hasItems) {
                html += `<div style="font-size: 0.8rem; color: rgba(255,255,255,0.2); font-style: italic; padding: 2px 0;">${cat.emptyText}</div>`;
            } else {
                items.forEach(res => {
                    html += `
                    <div class="tree-resource-item" style="padding: 4px 0;">
                        <div style="display: flex; align-items: center; justify-content: space-between; padding: 4px 0;">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <strong style="color: var(--accent-blue); font-size: 0.88rem; font-weight: 500;">${escapeHtml(res.name)}</strong>
                            </div>
                        </div>
                    `;

                    // Renderizar sub-recursos (Blobs, secretos, tablas, etc.)
                    if (res.subResources && res.subResources.length > 0) {
                        html += `<div class="tree-sub-resources" style="display: flex; flex-direction: column; gap: 4px; margin-top: 4px; margin-left: 12px; padding-left: 10px; border-left: 1px dotted rgba(255,255,255,0.08);">`;
                        res.subResources.forEach(sub => {
                            let subIconSvg = SERVICE_ICONS_SVG.container;
                            let subLabel = "Blob Container";
                            if (res.type === "keyVault") {
                                subIconSvg = SERVICE_ICONS_SVG.secret;
                                subLabel = "Secret";
                            }
                            html += `
                            <div style="display: flex; align-items: center; justify-content: space-between; padding: 2px 0;">
                                <div style="display: flex; align-items: center; gap: 8px; font-size: 0.82rem; color: var(--text-muted);">
                                    ${subIconSvg}
                                    <span>${escapeHtml(sub)}</span>
                                </div>
                                <span style="font-size: 0.7rem; color: rgba(255,255,255,0.3); font-style: italic;">${subLabel}</span>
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
