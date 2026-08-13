// =============================================================================
// toast.js — Sistema de notificaciones Toast no bloqueantes
// =============================================================================

const TOAST_DURATION = 5000;

/**
 * showToast muestra una notificación no bloqueante en la esquina inferior derecha.
 * @param {string} title
 * @param {string} message
 * @param {'success'|'error'|'warning'|'info'} type
 */
function showToast(title, message, type = 'info') {
    const container = document.getElementById('toast-container');
    const icons = {
        success: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" style="color: var(--accent-green);"><polyline points="20 6 9 17 4 12"></polyline></svg>`,
        error: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" style="color: var(--accent-red);"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`,
        warning: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="var(--accent-yellow)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`,
        info: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" style="color: var(--accent-blue);"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.style.setProperty('--duration', `${TOAST_DURATION}ms`);
    toast.innerHTML = `
        <span class="toast-icon" style="display: flex; align-items: center; justify-content: center;">${icons[type] || icons.info}</span>
        <div class="toast-body">
            <div class="toast-title">${escapeHtml(title)}</div>
            ${message ? `<div class="toast-msg">${escapeHtml(message)}</div>` : ''}
        </div>
        <button class="toast-close" aria-label="Cerrar">×</button>
    `;
    toast.style.cssText += `--dur: ${TOAST_DURATION}ms`;

    const closeBtn = toast.querySelector('.toast-close');
    let timer;
    const dismiss = () => {
        clearTimeout(timer);
        toast.classList.add('toast-exit');
        toast.addEventListener('animationend', () => toast.remove(), { once: true });
    };
    closeBtn.addEventListener('click', dismiss);
    timer = setTimeout(dismiss, TOAST_DURATION);

    container.appendChild(toast);
}
