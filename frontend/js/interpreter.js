// =============================================================================
// interpreter.js — Explicador dinámico de comandos y sistema de autocompletado
// =============================================================================

/**
 * setupCommandInterpreter conecta el input de la terminal al explicador dinámico
 * y al sistema de sugerencias contextuales.
 */
function setupCommandInterpreter() {
    const cmdInput = document.getElementById('cmd-input');
    const explanationBox = document.getElementById('explanation-box');

    cmdInput.addEventListener('input', () => {
        const text = cmdInput.value.trim();
        if (text === "") {
            explanationBox.innerHTML = '<p class="placeholder-text">Escribe un comando en la consola de la izquierda para ver su análisis interactivo.</p>';
            return;
        }

        const tokens = text.split(/\s+/);
        let explanationHTML = "";

        tokens.forEach(token => {
            const cleanToken = token.replace(/["']/g, '');

            if (CLI_DICTIONARY[cleanToken]) {
                explanationHTML += `
                    <div class="exp-item">
                        <div class="exp-token">${escapeHtml(token)}</div>
                        <div class="exp-desc">${CLI_DICTIONARY[cleanToken]}</div>
                    </div>
                `;
            } else if (cleanToken.startsWith('--') || cleanToken.startsWith('-')) {
                explanationHTML += `
                    <div class="exp-item" style="border-left-color: var(--accent-yellow)">
                        <div class="exp-token" style="color: var(--accent-yellow)">${escapeHtml(token)}</div>
                        <div class="exp-desc">Bandera o parámetro de configuración enviado al comando.</div>
                    </div>
                `;
            }
        });

        if (explanationHTML === "") {
            explanationHTML = '<p class="placeholder-text">Analizando parámetros personalizados...</p>';
        }

        // --- Sugerencias dinámicas ---
        const cleanCommandParts = tokens.filter(t => !t.startsWith('-') && !t.includes('='));
        if (cleanCommandParts[0] !== 'az' && cleanCommandParts.length > 0) {
            cleanCommandParts.unshift('az');
        }
        const commandPhrase = cleanCommandParts.join(' ').toLowerCase();

        let suggestions = [];
        let isFlagSuggestion = false;

        if (CLI_SUGGESTIONS[commandPhrase]) {
            suggestions = CLI_SUGGESTIONS[commandPhrase];
        } else if (FLAG_SUGGESTIONS[commandPhrase]) {
            suggestions = FLAG_SUGGESTIONS[commandPhrase];
            isFlagSuggestion = true;
        }

        if (suggestions.length > 0) {
            const title = isFlagSuggestion ? "💡 Banderas/Parámetros recomendados:" : "💡 Comandos disponibles a continuación:";
            explanationHTML += `
                <div class="suggestions-container">
                    <h4>${title}</h4>
                    <div class="suggestions-list">
                        ${suggestions.map(s => `
                            <button class="suggestion-btn" data-append="${escapeHtml(s.token)}">
                                <span class="suggestion-token">${escapeHtml(s.token)}</span>
                                <span class="suggestion-desc">${escapeHtml(s.desc)}</span>
                            </button>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        explanationBox.innerHTML = explanationHTML;
    });

    // Event delegation: un solo listener en el contenedor padre para todos los botones de sugerencia.
    explanationBox.addEventListener('click', (e) => {
        const btn = e.target.closest('.suggestion-btn');
        if (!btn) return;

        const tokenToAppend = btn.getAttribute('data-append');
        let currentVal = cmdInput.value;

        if (currentVal.length > 0 && !currentVal.endsWith(' ')) {
            currentVal += ' ';
        }

        cmdInput.value = currentVal + tokenToAppend;
        cmdInput.dispatchEvent(new Event('input'));
        cmdInput.focus();
    });
}
