// =============================================================================
// cheatsheet.js — Recetario de comandos (Cheat Sheet)
// =============================================================================

/**
 * setupCheatSheet conecta los eventos de las tarjetas del recetario.
 * Al hacer click, carga el comando en la terminal y navega a esa pestaña.
 */
function setupCheatSheet() {
    const cards = document.querySelectorAll('.cheat-card');
    cards.forEach(card => {
        card.addEventListener('click', () => {
            const command = card.getAttribute('data-cmd');
            const cmdInput = document.getElementById('cmd-input');

            cmdInput.value = command;
            cmdInput.dispatchEvent(new Event('input'));

            document.querySelector('[data-tab="tab-terminal"]').click();
            cmdInput.focus();
            showToast('Comando cargado', command.substring(0, 60) + (command.length > 60 ? '...' : ''), 'info');
        });
    });
}
