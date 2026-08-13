// =============================================================================
// automation.js — Historial de comandos exitosos y exportador de scripts
// =============================================================================

// Historial de comandos exitosos para el Script Builder
let SUCCESSFUL_COMMANDS_HISTORY = [];

/**
 * addToAutomationHistory agrega un comando al historial y actualiza la UI.
 * @param {string} command
 */
function addToAutomationHistory(command) {
    if (SUCCESSFUL_COMMANDS_HISTORY.includes(command)) return;
    SUCCESSFUL_COMMANDS_HISTORY.push(command);
    renderAutomationTab();
}

/**
 * renderAutomationTab actualiza la pestaña de automatización con el historial actual.
 */
function renderAutomationTab() {
    const listEl    = document.getElementById('automation-history-list');
    const previewEl = document.getElementById('script-preview-code');

    if (SUCCESSFUL_COMMANDS_HISTORY.length === 0) {
        listEl.innerHTML    = '<div class="empty-state">Aún no has ejecutado ningún comando de Azure CLI con éxito.</div>';
        previewEl.textContent = "El script aparecerá aquí a medida que ejecutes comandos válidos.";
        return;
    }

    listEl.innerHTML = SUCCESSFUL_COMMANDS_HISTORY.map((cmd, idx) => `
        <div class="history-item">
            <span class="history-index">#${idx + 1}</span>
            <div class="history-cmd-text">${cmd}</div>
        </div>
    `).join('');

    previewEl.textContent = generateParametrizedScriptText("bash");
}

/**
 * generateParametrizedScriptText genera el texto del script con variables parametrizadas.
 * @param {'powershell'|'bash'} format
 * @returns {string}
 */
function generateParametrizedScriptText(format) {
    if (SUCCESSFUL_COMMANDS_HISTORY.length === 0) return "";

    let variables    = {};
    let commandLines = [];

    const replacements = [
        { pattern: /--resource-group\s+([^\s]+)/, varName: "RG_NAME", defVal: "sandbox-rg" },
        { pattern: /-g\s+([^\s]+)/, varName: "RG_NAME", defVal: "sandbox-rg" },
        { pattern: /--name\s+([^\s]+)/, varName: "RG_NAME", condition: (cmd) => cmd.includes("group create"), defVal: "sandbox-rg" },
        { pattern: /-n\s+([^\s]+)/, varName: "RG_NAME", condition: (cmd) => cmd.includes("group create"), defVal: "sandbox-rg" },

        { pattern: /--account-name\s+([^\s]+)/, varName: "STORAGE_ACCOUNT", defVal: "devstoreaccount1" },
        { pattern: /--name\s+([^\s]+)/, varName: "STORAGE_ACCOUNT", condition: (cmd) => cmd.includes("storage account create"), defVal: "devstoreaccount1" },

        { pattern: /--container-name\s+([^\s]+)/, varName: "CONTAINER_NAME", defVal: "imagenes-hardware" },
        { pattern: /--name\s+([^\s]+)/, varName: "CONTAINER_NAME", condition: (cmd) => cmd.includes("storage container create"), defVal: "imagenes-hardware" },

        { pattern: /--vault-name\s+([^\s]+)/, varName: "KEY_VAULT", defVal: "sandbox-kv" },
        { pattern: /--name\s+([^\s]+)/, varName: "KEY_VAULT", condition: (cmd) => cmd.includes("keyvault create"), defVal: "sandbox-kv" },

        { pattern: /--account-name\s+([^\s]+)/, varName: "COSMOS_ACCOUNT", defVal: "sandbox-cosmos" },
        { pattern: /--name\s+([^\s]+)/, varName: "COSMOS_ACCOUNT", condition: (cmd) => cmd.includes("cosmosdb create"), defVal: "sandbox-cosmos" },

        { pattern: /--name\s+([^\s]+)/, varName: "APP_CONFIG", condition: (cmd) => cmd.includes("appconfig create"), defVal: "sandbox-config" }
    ];

    SUCCESSFUL_COMMANDS_HISTORY.forEach(cmd => {
        let processedCmd = cmd;

        replacements.forEach(r => {
            if (r.condition && !r.condition(cmd)) return;

            const match = cmd.match(r.pattern);
            if (match && match[1]) {
                const val = match[1].replace(/["']/g, '');
                variables[r.varName] = val;

                const varSyntax = format === "powershell" ? `$${r.varName}` : `"$${r.varName}"`;
                processedCmd = processedCmd.replace(match[0], match[0].replace(match[1], varSyntax));
            }
        });

        commandLines.push(processedCmd);
    });

    let script = "";
    if (format === "powershell") {
        script += "# ==========================================================================\n";
        script += "# SCRIPT DE AUTOMATIZACIÓN DE INFRAESTRUCTURA DE AZURE (PowerShell)\n";
        script += "# Generado automáticamente por Floci-az Studio\n";
        script += "# ==========================================================================\n\n";
        script += "# --- Configuración de Variables ---\n";
        for (let key in variables) {
            script += `$${key} = "${variables[key]}"\n`;
        }
        script += "\n# --- Ejecución de Comandos ---\n";
        commandLines.forEach(line => { script += `${line}\n`; });
    } else {
        script += "#!/bin/bash\n";
        script += "# ==========================================================================\n";
        script += "# SCRIPT DE AUTOMATIZACIÓN DE INFRAESTRUCTURA DE AZURE (Bash)\n";
        script += "# Generado automáticamente por Floci-az Studio\n";
        script += "# ==========================================================================\n\n";
        script += "# --- Configuración de Variables ---\n";
        for (let key in variables) {
            script += `${key}="${variables[key]}"\n`;
        }
        script += "\n# --- Ejecución de Comandos ---\n";
        commandLines.forEach(line => { script += `${line}\n`; });
    }

    return script;
}

/**
 * exportScriptFile descarga el script generado como archivo .ps1 o .sh.
 * @param {'powershell'|'bash'} format
 */
function exportScriptFile(format) {
    if (SUCCESSFUL_COMMANDS_HISTORY.length === 0) {
        showToast('Sin historial', 'Ejecuta al menos un comando az exitoso antes de exportar.', 'warning');
        return;
    }

    const scriptText = generateParametrizedScriptText(format);
    const filename   = format === "powershell" ? "azure-deploy.ps1" : "azure-deploy.sh";
    const mime       = "text/plain";

    const blob = new Blob([scriptText], { type: mime });
    const a    = document.createElement('a');
    a.download = filename;
    a.href     = URL.createObjectURL(blob);
    a.dataset.downloadurl = [mime, a.download, a.href].join(':');
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

/**
 * setupScriptExporter conecta los botones de exportación del Script Builder.
 */
function setupScriptExporter() {
    document.getElementById('btn-export-ps1').addEventListener('click', () => exportScriptFile("powershell"));
    document.getElementById('btn-export-sh').addEventListener('click',  () => exportScriptFile("bash"));
}
