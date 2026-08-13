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
