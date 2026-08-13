// =============================================================================
// terminal.js — Ejecución de comandos az CLI e inspector de errores pedagógico
// =============================================================================

/**
 * executeCommand lee el input de la terminal, envía el comando al backend Go via Wails,
 * y renderiza el resultado diferenciando visualmente input de output.
 */
function executeCommand() {
    const cmdInput = document.getElementById('cmd-input');
    const terminalOutput = document.getElementById('terminal-output');
    const btnRun = document.getElementById('btn-run');

    const rawCommand = cmdInput.value.trim();
    if (rawCommand === "") return;

    closeAutocomplete();

    terminalOutput.innerHTML = `<span style="color:var(--text-muted)">⏳ Ejecutando comando en Floci-az...</span>`;
    btnRun.disabled = true;

    window.go.main.App.ExecuteAzureCommand(rawCommand)
        .then(result => {
            btnRun.disabled = false;

            const cleanCmd = cleanCommandForDisplay(result.commandExecuted || rawCommand);

            if (result.success) {
                terminalOutput.innerHTML = `
                    <div class="terminal-entry">
                        <div class="terminal-cmd-line">
                            <span class="terminal-prompt-symbol">az &gt;</span>
                            <span class="terminal-cmd-text">${escapeHtml(cleanCmd)}</span>
                            <span class="status-badge success">Éxito</span>
                        </div>
                        <pre class="terminal-cmd-output">${escapeHtml(result.output)}</pre>
                    </div>
                `;

                // Guardar en el historial de automatización si no es solo consulta
                if (!rawCommand.includes(" list ") && !rawCommand.includes(" show ") && !rawCommand.includes(" --query ")) {
                    addToAutomationHistory(cleanCmd);
                }

                // Refrescar el visualizador en segundo plano para actualizar la caché de autocompletado
                if (typeof refreshVisualizer === 'function') {
                    refreshVisualizer(true);
                }
            } else {
                const combinedError = (result.output || '') + '\n' + (result.error || '');
                terminalOutput.innerHTML = `
                    <div class="terminal-entry">
                        <div class="terminal-cmd-line">
                            <span class="terminal-prompt-symbol">az &gt;</span>
                            <span class="terminal-cmd-text">${escapeHtml(cleanCmd)}</span>
                            <span class="status-badge error">Error</span>
                        </div>
                        <pre class="terminal-cmd-output error">${escapeHtml(combinedError)}</pre>
                    </div>
                `;

                // Disparar Inspector de Errores Inteligente
                inspectError(result.output);
            }
        })
        .catch(err => {
            btnRun.disabled = false;
            terminalOutput.innerHTML = `
                <div class="terminal-entry">
                    <div class="terminal-cmd-line">
                        <span class="terminal-prompt-symbol">az &gt;</span>
                        <span class="terminal-cmd-text">${escapeHtml(rawCommand)}</span>
                        <span class="status-badge error">Error de Backend</span>
                    </div>
                    <pre class="terminal-cmd-output error">Error en el backend de Wails:\n${escapeHtml(err)}</pre>
                </div>
            `;
        });
}

/**
 * inspectError analiza el stderr de az CLI y sugiere una solución pedagógica en el panel explicador.
 */
function inspectError(stderr) {
    const explanationBox = document.getElementById('explanation-box');
    let suggestionHTML = "";
    let errorHandled = false;

    if (stderr.includes("Comando no permitido")) {
        suggestionHTML = `
            <div class="exp-item" style="border-left-color: var(--accent-red); background-color: rgba(248, 113, 113, 0.05)">
                <div class="exp-token" style="color: var(--accent-red)">🔒 Comando Bloqueado por Seguridad</div>
                <div class="exp-desc">El Studio solo acepta comandos <code>az</code> del ecosistema de Azure CLI reconocido. Comandos del sistema operativo no están permitidos.</div>
            </div>
        `;
        errorHandled = true;
    } else if (stderr.includes("ResourceGroupNotFound")) {
        suggestionHTML = `
            <div class="exp-item" style="border-left-color: var(--accent-red); background-color: rgba(248, 113, 113, 0.05)">
                <div class="exp-token" style="color: var(--accent-red)">⚠️ Grupo de Recursos no Encontrado</div>
                <div class="exp-desc">Parece que el grupo de recursos especificado no existe localmente. <br><br><strong>Solución:</strong> Ejecuta primero:<br><code style="color: var(--accent-blue)">az group create --name automata-rg --location eastus</code></div>
            </div>
        `;
        errorHandled = true;
    } else if (stderr.includes("StorageAccountAlreadyExists") || (stderr.includes("The storage account named") && stderr.includes("already taken"))) {
        suggestionHTML = `
            <div class="exp-item" style="border-left-color: var(--accent-red); background-color: rgba(248, 113, 113, 0.05)">
                <div class="exp-token" style="color: var(--accent-red)">⚠️ Nombre de Cuenta Duplicado</div>
                <div class="exp-desc">Los nombres de cuentas de almacenamiento deben ser globalmente únicos en Azure. <br><br><strong>Solución:</strong> Cambia el parámetro <code>--name</code> por un nombre personalizado y único.</div>
            </div>
        `;
        errorHandled = true;
    } else if (stderr.includes("ContainerNotFound") || stderr.includes("The specified container does not exist")) {
        suggestionHTML = `
            <div class="exp-item" style="border-left-color: var(--accent-red); background-color: rgba(248, 113, 113, 0.05)">
                <div class="exp-token" style="color: var(--accent-red)">⚠️ Contenedor de Blobs no Detectado</div>
                <div class="exp-desc">Intentaste operar sobre una carpeta de blobs que no ha sido creada.<br><br><strong>Solución:</strong> Crea el contenedor ejecutando:<br><code style="color: var(--accent-blue)">az storage container create --name imagenes-hardware --account-name [tu-cuenta]</code></div>
            </div>
        `;
        errorHandled = true;
    }

    if (errorHandled) {
        explanationBox.innerHTML = suggestionHTML + explanationBox.innerHTML;
    }
}

// =============================================================================
// Sistema de Autocompletado IntelliSense
// =============================================================================

// Gramática estructurada de comandos az
const COMMAND_GRAMMAR = {
    "group": {
        "list": null,
        "create": ["--name", "--location"],
        "delete": ["--name", "--yes", "--no-wait"]
    },
    "storage": {
        "account": {
            "list": null,
            "create": ["--name", "--resource-group", "--location"]
        },
        "container": {
            "list": ["--account-name"],
            "create": ["--name", "--account-name"],
            "delete": ["--name", "--account-name"]
        },
        "blob": {
            "list": ["--account-name", "--container-name"],
            "service-properties": {
                "update": ["--account-name", "--static-website", "--index-document", "--error-document"]
            }
        }
    },
    "keyvault": {
        "list": null,
        "create": ["--name", "--resource-group", "--location"],
        "secret": {
            "list": ["--vault-name"],
            "set": ["--vault-name", "--name", "--value"]
        }
    },
    "cosmosdb": {
        "create": ["--name", "--resource-group"],
        "sql": {
            "database": {
                "create": ["--account-name", "--resource-group", "--name"]
            }
        }
    },
    "appconfig": {
        "create": ["--name", "--resource-group", "--location"],
        "kv": {
            "set": ["--name", "--key", "--value", "--yes"]
        }
    },
    "vm": {
        "create": ["--resource-group", "--name", "--image", "--admin-username", "--admin-password"]
    },
    "container": {
        "create": ["--resource-group", "--name", "--image", "--ports"]
    },
    "postgres": {
        "flexible-server": {
            "create": ["--resource-group", "--name", "--admin-user", "--admin-password"],
            "delete": ["--resource-group", "--name", "--yes"],
            "list": ["--resource-group"],
            "show": ["--resource-group", "--name"]
        }
    }
};

let autocompleteIndex = -1;
let currentSuggestions = [];

function getResourcesFromCache(type) {
    if (!VISUALIZER_CACHE) return [];
    let list = [];
    Object.keys(VISUALIZER_CACHE).forEach(rg => {
        const items = VISUALIZER_CACHE[rg] || [];
        items.forEach(item => {
            if (item.type === type) {
                list.push(item.name);
            }
        });
    });
    return list;
}

function getContainersFromCache() {
    if (!VISUALIZER_CACHE) return [];
    let list = [];
    Object.keys(VISUALIZER_CACHE).forEach(rg => {
        const items = VISUALIZER_CACHE[rg] || [];
        items.forEach(item => {
            if (item.type === "storageAccount" && item.subResources) {
                list.push(...item.subResources);
            }
        });
    });
    return list;
}

/**
 * handleDynamicAutocomplete procesa el input del usuario en base a tokens.
 */
function handleDynamicAutocomplete(e) {
    const inputVal = e.target.value;
    const dropdown = document.getElementById('autocomplete-dropdown');
    if (!dropdown) return;

    let normalized = inputVal;
    let hasAzPrefix = false;
    if (normalized.startsWith("az ")) {
        normalized = normalized.substring(3);
        hasAzPrefix = true;
    } else if (normalized === "az") {
        normalized = "";
        hasAzPrefix = true;
    }

    const tokens = normalized.split(/\s+/);
    const endsWithSpace = inputVal.endsWith(" ");
    const lastTypedWord = endsWithSpace ? "" : (tokens[tokens.length - 1] || "");

    // 1. Identificar en qué parte del árbol estamos
    let current = COMMAND_GRAMMAR;
    let matchedPath = [];
    let lastParamName = null;

    // Recorrer tokens excluyendo el último si está incompleto (tipeándose)
    const activeTokens = endsWithSpace ? tokens : tokens.slice(0, -1);

    for (let i = 0; i < activeTokens.length; i++) {
        const t = activeTokens[i];
        if (!t) continue;
        if (t.startsWith("-")) {
            lastParamName = t;
        } else if (current && current[t] !== undefined) {
            current = current[t];
            matchedPath.push(t);
            lastParamName = null;
        }
    }

    let suggestions = [];

    // 2. Resolver sugerencias de parámetros o valores dinámicos
    if (lastParamName) {
        // El usuario tipeó un parámetro y espacio, sugerir valores dinámicos del visualizador
        if (endsWithSpace) {
            if (lastParamName === "--resource-group" || lastParamName === "-g") {
                suggestions = Object.keys(VISUALIZER_CACHE || {}).map(rg => ({ value: rg, type: "Resource Group" }));
            } else if (lastParamName === "--account-name") {
                suggestions = getResourcesFromCache("storageAccount").map(acc => ({ value: acc, type: "Storage Account" }));
            } else if (lastParamName === "--container-name") {
                suggestions = getContainersFromCache().map(c => ({ value: c, type: "Blob Container" }));
            } else if (lastParamName === "--vault-name") {
                suggestions = getResourcesFromCache("keyVault").map(kv => ({ value: kv, type: "Key Vault" }));
            } else if (lastParamName === "--location") {
                suggestions = [
                    { value: "eastus", type: "Region" },
                    { value: "westus", type: "Region" },
                    { value: "westeurope", type: "Region" }
                ];
            }
        }
    } else {
        // Resolver comandos o parámetros estáticos
        if (current && typeof current === 'object' && !Array.isArray(current)) {
            // Sugerir subcomandos disponibles
            suggestions = Object.keys(current)
                .filter(key => !lastTypedWord || key.startsWith(lastTypedWord))
                .map(key => ({ value: key, type: "Command" }));
        } else if (Array.isArray(current)) {
            // Sugerir parámetros estáticos del comando
            suggestions = current
                .filter(param => !lastTypedWord || param.startsWith(lastTypedWord))
                .map(param => ({ value: param, type: "Parameter" }));
        } else if (current === null && matchedPath.length > 0) {
            // El comando está completo y no tiene parámetros específicos listados, ver si hay comandos hermanos
            const parent = getParentNode(matchedPath);
            if (parent && Array.isArray(parent)) {
                suggestions = parent
                    .filter(param => !lastTypedWord || param.startsWith(lastTypedWord))
                    .map(param => ({ value: param, type: "Parameter" }));
            }
        }
    }

    // Sugerencia inicial por defecto
    if (suggestions.length === 0 && tokens.length === 1 && tokens[0] === "" && !endsWithSpace) {
        suggestions = Object.keys(COMMAND_GRAMMAR).map(key => ({ value: key, type: "Command" }));
    }

    renderAutocompleteDropdown(suggestions, inputVal, hasAzPrefix);
}

function getParentNode(path) {
    if (path.length <= 1) return COMMAND_GRAMMAR;
    let current = COMMAND_GRAMMAR;
    for (let i = 0; i < path.length - 1; i++) {
        current = current[path[i]];
    }
    return current;
}

/**
 * renderAutocompleteDropdown dibuja la lista en el DOM absoluto.
 */
function renderAutocompleteDropdown(suggestions, inputVal, hasAzPrefix) {
    const dropdown = document.getElementById('autocomplete-dropdown');
    if (!dropdown) return;

    currentSuggestions = suggestions;
    autocompleteIndex = suggestions.length > 0 ? 0 : -1;

    if (suggestions.length === 0) {
        dropdown.classList.add('hidden');
        return;
    }

    dropdown.classList.remove('hidden');
    dropdown.innerHTML = suggestions.map((s, idx) => `
        <div class="autocomplete-item ${idx === 0 ? 'active' : ''}" data-index="${idx}">
            <span>${escapeHtml(s.value)}</span>
            <span class="item-type">${escapeHtml(s.type)}</span>
        </div>
    `).join('');

    // Agregar eventos de click a los items
    dropdown.querySelectorAll('.autocomplete-item').forEach(item => {
        item.addEventListener('click', () => {
            const idx = parseInt(item.getAttribute('data-index'));
            applySuggestion(currentSuggestions[idx].value);
        });
    });
}

/**
 * applySuggestion completa el texto correspondiente en el input.
 */
function applySuggestion(value) {
    const cmdInput = document.getElementById('cmd-input');
    const currentText = cmdInput.value;
    const endsWithSpace = currentText.endsWith(" ");

    let words = currentText.split(/\s+/);
    if (!endsWithSpace && words.length > 0) {
        words.pop(); // quitar la palabra incompleta que se estaba tipeando
    }

    // Unir palabras y agregar la sugerencia
    let cleanText = words.join(" ");
    if (cleanText) {
        cmdInput.value = cleanText + " " + value + " ";
    } else {
        cmdInput.value = value + " ";
    }

    closeAutocomplete();
    cmdInput.focus();
}

function closeAutocomplete() {
    const dropdown = document.getElementById('autocomplete-dropdown');
    if (dropdown) dropdown.classList.add('hidden');
    autocompleteIndex = -1;
    currentSuggestions = [];
}

/**
 * setupTerminalListeners conecta los eventos del botón Ejecutar y la tecla Enter.
 */
function setupTerminalListeners() {
    const btnRun = document.getElementById('btn-run');
    const cmdInput = document.getElementById('cmd-input');
    const btnCopy = document.getElementById('btn-copy-output');

    btnRun.addEventListener('click', executeCommand);

    cmdInput.addEventListener('keydown', (e) => {
        const dropdown = document.getElementById('autocomplete-dropdown');
        const isOpen = dropdown && !dropdown.classList.contains('hidden');

        if (isOpen) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                const items = dropdown.querySelectorAll('.autocomplete-item');
                if (items.length > 0) {
                    items[Math.max(0, autocompleteIndex)].classList.remove('active');
                    autocompleteIndex = (autocompleteIndex + 1) % items.length;
                    items[autocompleteIndex].classList.add('active');
                    items[autocompleteIndex].scrollIntoView({ block: 'nearest' });
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                const items = dropdown.querySelectorAll('.autocomplete-item');
                if (items.length > 0) {
                    items[autocompleteIndex].classList.remove('active');
                    autocompleteIndex = (autocompleteIndex - 1 + items.length) % items.length;
                    items[autocompleteIndex].classList.add('active');
                    items[autocompleteIndex].scrollIntoView({ block: 'nearest' });
                }
            } else if (e.key === 'Enter') {
                if (autocompleteIndex >= 0 && autocompleteIndex < currentSuggestions.length) {
                    e.preventDefault();
                    applySuggestion(currentSuggestions[autocompleteIndex].value);
                }
            } else if (e.key === 'Escape') {
                e.preventDefault();
                closeAutocomplete();
            }
        } else {
            if (e.key === 'Enter') {
                executeCommand();
            }
        }
    });

    if (cmdInput) {
        cmdInput.addEventListener('input', handleDynamicAutocomplete);

        // Cerrar al clickear afuera
        document.addEventListener('click', (e) => {
            if (!cmdInput.contains(e.target) && !document.getElementById('autocomplete-dropdown').contains(e.target)) {
                closeAutocomplete();
            }
        });
    }

    if (btnCopy) {
        btnCopy.addEventListener('click', () => {
            const terminalOutput = document.getElementById('terminal-output');
            const textToCopy = terminalOutput.innerText || terminalOutput.textContent;
            if (textToCopy && textToCopy.trim() !== "Esperando ejecución de comando...") {
                navigator.clipboard.writeText(textToCopy)
                    .then(() => {
                        showToast('Copiado', 'Salida de consola copiada al portapapeles', 'success');
                    })
                    .catch(() => {
                        showToast('Error', 'No se pudo copiar el texto', 'error');
                    });
            } else {
                showToast('Consola vacía', 'No hay nada para copiar aún', 'warning');
            }
        });
    }
}
