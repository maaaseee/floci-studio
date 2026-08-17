// =============================================================================
// utils.js — Funciones utilitarias compartidas por todos los módulos
// =============================================================================

/**
 * escapeHtml previene XSS al insertar datos externos en innerHTML.
 * Úsala siempre que el valor venga de un proceso externo (Floci-az CLI, backend).
 * @param {string} unsafe
 * @returns {string}
 */
function escapeHtml(unsafe) {
    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

/**
 * cleanCommandForDisplay remueve el connection string de un comando ejecutado
 * para que el usuario vea únicamente la parte semánticamente relevante del comando.
 * @param {string} cmd
 * @returns {string}
 */
function cleanCommandForDisplay(cmd) {
    if (!cmd) return "";
    return cmd.replace(/\s+--connection-string\s+("[^"]*"|'[^']*'|[^\s]+)/gi, '').trim();
}

// Helpers globales para campos de búsqueda interactivos
window.clearSearchInput = function(inputId, filterFnName) {
    const input = document.getElementById(inputId);
    if (input) {
        input.value = '';
        const container = input.closest('.cheat-search-input-container') || input.closest('.visualizer-search-input-container');
        if (container) {
            const btn = container.querySelector('.clear-search-btn');
            if (btn) btn.style.display = 'none';
        }
        if (filterFnName) {
            const fn = filterFnName.split('.').reduce((o, i) => o[i], window);
            if (typeof fn === 'function') fn('');
        }
        input.focus();
    }
};

window.handleSearchInput = function(input, clearBtnId, filterFn) {
    const container = input.closest('.cheat-search-input-container') || input.closest('.visualizer-search-input-container');
    if (container) {
        const btn = container.querySelector('.clear-search-btn');
        if (btn) {
            btn.style.display = input.value.trim().length > 0 ? 'block' : 'none';
        }
    }
    if (typeof filterFn === 'function') {
        filterFn(input.value);
    }
};

/**
 * renderStatusIndicator genera el HTML de un indicador visual de estado (punto LED).
 * @param {boolean} isRunning
 * @returns {string} HTML
 */
window.renderStatusIndicator = function(isRunning) {
    const dotColor = isRunning ? 'var(--accent-green)' : 'var(--accent-red)';
    const titleText = isRunning ? 'Prendido' : 'Apagado';
    return `
        <span class="status-indicator" title="${titleText}" style="display: inline-flex; align-items: center; gap: 6px; vertical-align: middle;">
            <span class="status-dot" style="width: 7px; height: 7px; border-radius: 50%; background-color: ${dotColor}; display: inline-block; box-shadow: 0 0 6px ${dotColor};"></span>
            <span class="status-text" style="font-size: 0.72rem; color: var(--text-muted); font-weight: 500;">${isRunning ? 'Running' : 'Stopped'}</span>
        </span>
    `;
};
