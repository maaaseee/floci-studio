// =============================================================================
// terminal.js — Ejecución de comandos az CLI e inspector de errores pedagógico
// =============================================================================

// =============================================================================
// Funciones Auxiliares de Formateo y Resaltado de Sintaxis
// =============================================================================

function formatXml(xml) {
    let formatted = '';
    let clean = xml.replace(/>\s*</g, '><').trim();
    const reg = /(>)(<)(\/*)/g;
    clean = clean.replace(reg, '$1\r\n$2$3');
    let pad = 0;
    clean.split('\r\n').forEach(node => {
        let indent = 0;
        if (node.match(/.+<\/\w[^>]*>$/)) {
            indent = 0;
        } else if (node.match(/^<\/\w/)) {
            if (pad !== 0) {
                pad -= 1;
            }
        } else if (node.match(/^<\w[^>]*[^\/]>.*$/)) {
            indent = 1;
        } else {
            indent = 0;
        }

        let padding = '';
        for (let i = 0; i < pad; i++) {
            padding += '  ';
        }
        formatted += padding + node + '\r\n';
        pad += indent;
    });
    return formatted.trim();
}

function colorizeXml(xml) {
    xml = escapeHtml(xml);
    // Colorear nombres de etiquetas, atributos, valores y comentarios
    return xml.replace(/(&lt;\/?[a-zA-Z0-9:-]+(?:\s+[^&]+)?\/?[&gt;])/g, function (match) {
        if (match.startsWith('&lt;!--')) {
            return `<span class="xml-comment">${match}</span>`;
        }
        return match.replace(/(&lt;\/?)([a-zA-Z0-9:-]+)/, '$1<span class="xml-tag">$2</span>')
                    .replace(/([a-zA-Z0-9:-]+)=(&quot;.*?&quot;)/g, '<span class="xml-attr">$1</span>=<span class="xml-attr-val">$2</span>');
    });
}

function colorizeJson(json) {
    if (typeof json !== 'string') {
        json = JSON.stringify(json, undefined, 2);
    }
    return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?|[{}[\]:,])/g, function (match) {
        let cls = 'json-value-number';
        if (/^"/.test(match)) {
            if (/:$/.test(match)) {
                cls = 'json-key';
                const cleanKey = match.replace(/^"/, '').replace(/"\s*:$/, '');
                return `<span class="${cls}">"${escapeHtml(cleanKey)}"</span><span class="json-colon">:</span>`;
            } else {
                cls = 'json-value-string';
                const cleanStr = match.replace(/^"/, '').replace(/"$/, '');
                return `<span class="${cls}">"${escapeHtml(cleanStr)}"</span>`;
            }
        } else if (/true|false/.test(match)) {
            cls = 'json-value-boolean';
        } else if (/null/.test(match)) {
            cls = 'json-value-null';
        } else if (/[{}[\]]/.test(match)) {
            cls = 'json-bracket';
        } else if (/:/.test(match)) {
            cls = 'json-colon';
        } else if (/,/.test(match)) {
            cls = 'json-comma';
        }
        return `<span class="${cls}">${escapeHtml(match)}</span>`;
    });
}

function parseAndRenderXmlHelper(xmlString) {
    try {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlString, "text/xml");
        
        const parserError = xmlDoc.getElementsByTagName("parsererror");
        if (parserError.length > 0) return null;
        
        const blobNodes = xmlDoc.getElementsByTagName("Blob");
        if (blobNodes.length > 0) {
            const enumResults = xmlDoc.getElementsByTagName("EnumerationResults")[0];
            const accountUrl = enumResults ? enumResults.getAttribute("ServiceEndpoint") : "";
            const containerName = enumResults ? enumResults.getAttribute("ContainerName") : "";
            
            let html = `
                <div class="xml-resource-helper">
                    <div class="helper-title">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--accent-blue); margin-right: 8px;"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                        Archivos en el Contenedor Blob (<strong>${escapeHtml(containerName)}</strong>)
                    </div>
                    <div class="helper-files-list">
            `;
            
            for (let i = 0; i < blobNodes.length; i++) {
                const blob = blobNodes[i];
                const name = blob.getElementsByTagName("Name")[0]?.textContent || "";
                const properties = blob.getElementsByTagName("Properties")[0];
                const contentLength = properties ? properties.getElementsByTagName("Content-Length")[0]?.textContent : "";
                const contentType = properties ? properties.getElementsByTagName("Content-Type")[0]?.textContent : "";
                
                const bytes = parseInt(contentLength) || 0;
                let sizeStr = bytes + " B";
                if (bytes > 1024 * 1024) sizeStr = (bytes / (1024 * 1024)).toFixed(2) + " MB";
                else if (bytes > 1024) sizeStr = (bytes / 1024).toFixed(2) + " KB";
                
                let downloadUrl = "";
                if (accountUrl) {
                    const cleanBase = accountUrl.replace(/\/$/, "");
                    downloadUrl = `${cleanBase}/${containerName}/${name}`;
                } else {
                    downloadUrl = `http://localhost:4577/devstoreaccount1/${containerName}/${name}`;
                }
                
                html += `
                    <div class="helper-file-item">
                        <div class="file-info">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--text-muted); margin-right: 8px;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                            <span class="file-name">${escapeHtml(name)}</span>
                            <span class="file-meta">(${sizeStr} | ${escapeHtml(contentType)})</span>
                        </div>
                        <a href="${downloadUrl}" target="_blank" onclick="window.go.main.App.OpenURL('${downloadUrl}'); return false;" class="btn-open-file" title="Ver / Descargar">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right:4px;"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                            Ver Archivo
                        </a>
                    </div>
                `;
            }
            
            html += `
                    </div>
                </div>
            `;
            return html;
        }
        
        const containerNodes = xmlDoc.getElementsByTagName("Container");
        if (containerNodes.length > 0) {
            let html = `
                <div class="xml-resource-helper">
                    <div class="helper-title">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--accent-blue); margin-right: 8px;"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                        Contenedores de Blobs
                    </div>
                    <div class="helper-files-list">
            `;
            for (let i = 0; i < containerNodes.length; i++) {
                const name = containerNodes[i].getElementsByTagName("Name")[0]?.textContent || "";
                html += `
                    <div class="helper-file-item">
                        <div class="file-info">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--text-muted); margin-right: 8px;"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                            <span class="file-name">${escapeHtml(name)}</span>
                        </div>
                    </div>
                `;
            }
            html += `
                    </div>
                </div>
            `;
            return html;
        }
    } catch (e) {
        console.error("Error al parsear el XML helper:", e);
    }
    return null;
}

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
                let displayOutput = escapeHtml(result.output);
                let interactiveHtml = '';
                
                const trimmedOutput = result.output.trim();
                
                // Detectar XML y formatear
                if (trimmedOutput.startsWith('<?xml') || trimmedOutput.startsWith('<')) {
                    const formatted = formatXml(trimmedOutput);
                    displayOutput = colorizeXml(formatted);
                    
                    const parsedHtml = parseAndRenderXmlHelper(trimmedOutput);
                    if (parsedHtml) {
                        interactiveHtml = parsedHtml;
                    }
                } 
                // Detectar JSON y formatear/colorear
                else if (trimmedOutput.startsWith('{') || trimmedOutput.startsWith('[')) {
                    try {
                        const parsedObj = JSON.parse(trimmedOutput);
                        const prettyJson = JSON.stringify(parsedObj, null, 2);
                        displayOutput = colorizeJson(prettyJson);
                    } catch (e) {
                        displayOutput = colorizeJson(trimmedOutput);
                    }
                }

                terminalOutput.innerHTML = `
                    <div class="terminal-entry">
                        <div class="terminal-cmd-line">
                            <span class="terminal-prompt-symbol">az &gt;</span>
                            <span class="terminal-cmd-text">${escapeHtml(cleanCmd)}</span>
                            <span class="status-badge success">Éxito</span>
                        </div>
                        <pre class="terminal-cmd-output">${displayOutput}</pre>
                        ${interactiveHtml}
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
            "download": ["--account-name", "--container-name", "--name", "--file"],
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
        "list": null,
        "sql": {
            "database": {
                "create": ["--account-name", "--resource-group", "--name"]
            }
        },
        "mongodb": {
            "database": {
                "create": ["--account-name", "--resource-group", "--name"]
            },
            "collection": {
                "create": ["--account-name", "--resource-group", "--database-name", "--name"]
            }
        }
    },
    "appconfig": {
        "create": ["--name", "--resource-group", "--location"],
        "list": null,
        "kv": {
            "set": ["--name", "--key", "--value", "--yes"]
        }
    },
    "vm": {
        "create": ["--resource-group", "--name", "--image", "--admin-username", "--admin-password"],
        "list": null,
        "show": ["--resource-group", "--name"],
        "start": ["--resource-group", "--name"],
        "stop": ["--resource-group", "--name"],
        "restart": ["--resource-group", "--name"],
        "resize": ["--resource-group", "--name", "--size"],
        "update": ["--resource-group", "--name", "--set"],
        "delete": ["--resource-group", "--name", "--yes"]
    },
    "acr": {
        "create": ["--resource-group", "--name", "--sku"],
        "delete": ["--resource-group", "--name"],
        "show": ["--resource-group", "--name"],
        "update": ["--resource-group", "--name", "--set"],
        "list": ["--resource-group"],
        "credential": {
            "show": ["--resource-group", "--name"],
            "renew": ["--resource-group", "--name", "--password-name"]
        },
        "import": ["--name", "--source", "--image"],
        "show-usage": ["--resource-group", "--name"],
        "check-name": ["--name"]
    },
    "postgres": {
        "flexible-server": {
            "create": ["--resource-group", "--name", "--admin-user", "--admin-password"],
            "delete": ["--resource-group", "--name", "--yes"],
            "list": ["--resource-group"],
            "show": ["--resource-group", "--name"]
        }
    },
    "mysql": {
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
        if (/^--?[a-zA-Z]/.test(t)) {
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
            // Si la última palabra coincide exactamente con un comando que tiene subcomandos,
            // avanzar al subcomando para mostrar sus sugerencias de inmediato.
            if (lastTypedWord && current[lastTypedWord] !== undefined && typeof current[lastTypedWord] === 'object' && current[lastTypedWord] !== null) {
                const subcommands = Object.keys(current[lastTypedWord])
                    .map(key => ({ value: key, type: "Command" }));
                suggestions = subcommands;
            } else {
                // Sugerir subcomandos disponibles
                suggestions = Object.keys(current)
                    .filter(key => !lastTypedWord || key.startsWith(lastTypedWord))
                    .map(key => ({ value: key, type: "Command" }));
            }
        } else if (Array.isArray(current)) {
            // Sugerir parámetros estáticos del comando
            if (lastTypedWord.startsWith('-') && !lastTypedWord.startsWith('--')) {
                suggestions = [];
            } else if (lastTypedWord.startsWith('---')) {
                suggestions = [];
            } else {
                suggestions = current
                    .filter(param => !lastTypedWord || param.startsWith(lastTypedWord))
                    .map(param => ({ value: param, type: "Parameter" }));
            }
        } else if (current === null && matchedPath.length > 0) {
            // El comando está completo y no tiene parámetros específicos listados, ver si hay comandos hermanos
            const parent = getParentNode(matchedPath);
            if (parent && Array.isArray(parent)) {
                if (lastTypedWord.startsWith('-') && !lastTypedWord.startsWith('--')) {
                    suggestions = [];
                } else if (lastTypedWord.startsWith('---')) {
                    suggestions = [];
                } else {
                    suggestions = parent
                        .filter(param => !lastTypedWord || param.startsWith(lastTypedWord))
                        .map(param => ({ value: param, type: "Parameter" }));
                }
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
    autocompleteIndex = -1; // Menos agresivo: Ningún elemento seleccionado por defecto

    if (suggestions.length === 0) {
        dropdown.classList.add('hidden');
        return;
    }

    dropdown.classList.remove('hidden');
    dropdown.innerHTML = suggestions.map((s, idx) => `
        <div class="autocomplete-item" data-index="${idx}">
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
    if (!cmdInput) return;
    const currentText = cmdInput.value;

    if (currentText.trim() === "") {
        cmdInput.value = value + " ";
        closeAutocomplete();
        cmdInput.focus();
        cmdInput.dispatchEvent(new Event('input'));
        return;
    }

    const endsWithSpace = currentText.endsWith(" ");
    let words = currentText.trim().split(/\s+/);
    
    if (!endsWithSpace && words.length > 0) {
        const lastWord = words[words.length - 1];
        if (value.startsWith(lastWord)) {
            words.pop();
        }
    }

    // Unir palabras y agregar la sugerencia sin espacios duplicados
    let cleanText = words.filter(w => w !== "").join(" ");
    if (cleanText) {
        cmdInput.value = cleanText + " " + value + " ";
    } else {
        cmdInput.value = value + " ";
    }

    // Colapsar espacios múltiples y normalizar
    cmdInput.value = cmdInput.value.replace(/\s+/g, ' ');

    closeAutocomplete();
    cmdInput.focus();
    // Disparar evento de input para sugerir la siguiente palabra clave inmediatamente
    cmdInput.dispatchEvent(new Event('input'));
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
                    if (autocompleteIndex >= 0 && autocompleteIndex < items.length) {
                        items[autocompleteIndex].classList.remove('active');
                    }
                    autocompleteIndex = (autocompleteIndex + 1) % items.length;
                    items[autocompleteIndex].classList.add('active');
                    items[autocompleteIndex].scrollIntoView({ block: 'nearest' });
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                const items = dropdown.querySelectorAll('.autocomplete-item');
                if (items.length > 0) {
                    if (autocompleteIndex >= 0 && autocompleteIndex < items.length) {
                        items[autocompleteIndex].classList.remove('active');
                    }
                    autocompleteIndex = (autocompleteIndex - 1 + items.length) % items.length;
                    items[autocompleteIndex].classList.add('active');
                    items[autocompleteIndex].scrollIntoView({ block: 'nearest' });
                }
            } else if (e.key === 'Tab') {
                e.preventDefault();
                if (autocompleteIndex >= 0 && autocompleteIndex < currentSuggestions.length) {
                    applySuggestion(currentSuggestions[autocompleteIndex].value);
                } else if (currentSuggestions.length > 0) {
                    applySuggestion(currentSuggestions[0].value);
                }
            } else if (e.key === 'Enter') {
                if (autocompleteIndex >= 0 && autocompleteIndex < currentSuggestions.length) {
                    e.preventDefault();
                    applySuggestion(currentSuggestions[autocompleteIndex].value);
                } else {
                    executeCommand();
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
        let lastInputValue = cmdInput.value;
        cmdInput.addEventListener('focus', () => { lastInputValue = cmdInput.value; });
        cmdInput.addEventListener('click', () => { lastInputValue = cmdInput.value; });
        
        cmdInput.addEventListener('input', (e) => {
            let val = e.target.value;
            // Si el valor anterior terminaba en "--" y el nuevo fue reemplazado por " -" o "-" seguido de un carácter:
            if (lastInputValue.endsWith('--')) {
                const endsWithSingleDashChar = / -([a-zA-Z0-9])$/.test(val);
                const endsWithDashChar = /([^-])-([a-zA-Z0-9])$/.test(val);
                
                if (endsWithSingleDashChar) {
                    e.target.value = val.replace(/ -([a-zA-Z0-9])$/, '--$1');
                } else if (endsWithDashChar) {
                    e.target.value = val.replace(/-([a-zA-Z0-9])$/, '--$1');
                }
            }
            lastInputValue = e.target.value;
            handleDynamicAutocomplete(e);
        });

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
            const entry = terminalOutput.querySelector('.terminal-entry');
            if (entry) {
                const cmdText = entry.querySelector('.terminal-cmd-text')?.innerText || '';
                const outputPre = entry.querySelector('pre.terminal-cmd-output');
                const outputText = outputPre ? (outputPre.innerText || outputPre.textContent) : '';
                const fullText = `az > ${cmdText}\n${outputText}`;
                navigator.clipboard.writeText(fullText.trim())
                    .then(() => {
                        showToast('Copiado', 'Comando y salida copiados al portapapeles', 'success');
                    })
                    .catch(() => {
                        showToast('Error', 'No se pudo copiar el texto', 'error');
                    });
            } else {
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
            }
        });
    }

    const btnCopyOnly = document.getElementById('btn-copy-only-output');
    if (btnCopyOnly) {
        btnCopyOnly.addEventListener('click', () => {
            const terminalOutput = document.getElementById('terminal-output');
            const outputPre = terminalOutput.querySelector('pre.terminal-cmd-output');
            if (outputPre) {
                const textToCopy = outputPre.innerText || outputPre.textContent;
                navigator.clipboard.writeText(textToCopy.trim())
                    .then(() => {
                        showToast('Copiado', 'Solo el output copiado al portapapeles', 'success');
                    })
                    .catch(() => {
                        showToast('Error', 'No se pudo copiar el texto', 'error');
                    });
            } else {
                showToast('Consola vacía', 'No hay output para copiar aún', 'warning');
            }
        });
    }
}
