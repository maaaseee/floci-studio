// =============================================================================
// tour.js — Módulo de guía introductoria con globos flotantes (tour interactivo)
// =============================================================================

let tourCurrentStep = 0;
const tourSteps = [
    {
        target: '#cmd-input',
        title: 'Terminal de Azure CLI',
        text: 'Escribe tus comandos de Azure aquí. Cuenta con autocompletado inteligente IntelliSense. Presiona Enter para ejecutar. ¡Te recomendamos cargar un comando rápido desde el Cheat Sheet para empezar!',
        position: 'bottom',
        onEnter: () => {
            const tabBtn = document.querySelector('[data-tab="tab-terminal"]');
            if (tabBtn) tabBtn.click();
        }
    },
    {
        target: '#btn-tab-visualizer',
        title: 'Visor de Recursos',
        text: 'Visualiza en tiempo real toda la infraestructura que creas en el emulador local, agrupada por categorías de servicios.',
        position: 'right',
        onEnter: () => {
            const tabBtn = document.querySelector('[data-tab="tab-visualizer"]');
            if (tabBtn) tabBtn.click();
        }
    },
    {
        target: '[data-tab="tab-cheat"]',
        title: 'Cheat Sheet de Comandos',
        text: '¿No recuerdas un comando? Encuentra plantillas listas para usar en esta pestaña. Al hacer clic en cualquier tarjeta del Cheat Sheet, el comando se cargará en tu terminal de inmediato para que lo ejecutes.',
        position: 'right',
        onEnter: () => {
            const tabBtn = document.querySelector('[data-tab="tab-cheat"]');
            if (tabBtn) tabBtn.click();
        }
    },
    {
        target: '[data-tab="tab-playbook"]',
        title: 'Ruta de Aprendizaje',
        text: 'Completa la ruta de misiones gamificada para desbloquear y dominar los servicios de Azure en tu sandbox local.',
        position: 'right',
        onEnter: () => {
            const tabBtn = document.querySelector('[data-tab="tab-playbook"]');
            if (tabBtn) tabBtn.click();
        }
    }
];

/**
 * checkAndStartTour verifica si el usuario ya realizó el tour. De lo contrario, lo arranca.
 */
function checkAndStartTour() {
    if (localStorage.getItem('floci_studio_tour_completed') === 'true') {
        return;
    }
    
    // Disparar el primer paso del tour tras un delay para dar sensación de suavidad
    setTimeout(() => {
        showTourStep(0);
    }, 1500);
}

/**
 * showTourStep muestra el paso de tour en el índice especificado.
 */
function showTourStep(index) {
    tourCurrentStep = index;
    if (index >= tourSteps.length) {
        endTour();
        return;
    }

    const step = tourSteps[index];
    
    // Ejecutar acción de entrada para el paso
    if (step.onEnter) {
        step.onEnter();
    }

    // Esperar un instante para que el cambio de tab se procese en el DOM antes de medir posiciones
    setTimeout(() => {
        const targetEl = document.querySelector(step.target);
        if (!targetEl) {
            showTourStep(index + 1);
            return;
        }

        // Limpiar tooltip anterior si existe
        removeTourTooltip();

        // Resaltar el elemento actual
        targetEl.classList.add('tour-highlight');

        // Crear tooltip en el DOM
        const tooltip = document.createElement('div');
        tooltip.className = 'tour-tooltip';
        tooltip.id = 'tour-tooltip';
        tooltip.innerHTML = `
            <div class="tour-tooltip-header">
                <h3>${step.title}</h3>
                <span>${index + 1}/${tourSteps.length}</span>
            </div>
            <p class="tour-tooltip-body">${step.text}</p>
            <div class="tour-tooltip-actions">
                <button class="btn-secondary" onclick="skipTour()" style="padding: 6px 12px; font-size: 0.72rem; border: 1px solid var(--border-color); border-radius: 4px; background: none; cursor: pointer; color: var(--text-muted);">Omitir</button>
                <button class="btn-primary" onclick="nextTourStep()" style="padding: 6px 12px; font-size: 0.72rem; border: none; border-radius: 4px; background: var(--accent-blue); cursor: pointer; color: #030712; font-weight: 700;">
                    ${index === tourSteps.length - 1 ? 'Finalizar' : 'Siguiente'}
                </button>
            </div>
        `;

        document.body.appendChild(tooltip);

        // Calcular posición del tooltip respecto al elemento y ventana
        const rect = targetEl.getBoundingClientRect();
        let top = 0;
        let left = 0;
        const offset = 12;

        // Medir dimensiones del tooltip una vez insertado
        const tooltipWidth = 280;
        const tooltipHeight = tooltip.offsetHeight || 140;

        if (step.position === 'bottom') {
            top = rect.bottom + offset;
            left = rect.left + (rect.width / 2) - (tooltipWidth / 2);
        } else if (step.position === 'right') {
            top = rect.top + (rect.height / 2) - (tooltipHeight / 2);
            left = rect.right + offset;
        } else if (step.position === 'top') {
            top = rect.top - tooltipHeight - offset;
            left = rect.left + (rect.width / 2) - (tooltipWidth / 2);
        } else if (step.position === 'left') {
            top = rect.top + (rect.height / 2) - (tooltipWidth / 2);
            left = rect.left - tooltipWidth - offset;
        }

        // Restricciones de pantalla
        if (left < 10) left = 10;
        if (left + tooltipWidth > window.innerWidth - 10) {
            left = window.innerWidth - tooltipWidth - 10;
        }
        if (top < 10) top = 10;

        tooltip.style.top = `${top + window.scrollY}px`;
        tooltip.style.left = `${left + window.scrollX}px`;

        // Activar capa oscurecedora de fondo
        createTourOverlay();
    }, 100);
}

function removeTourTooltip() {
    const tooltip = document.getElementById('tour-tooltip');
    if (tooltip) tooltip.remove();
    
    document.querySelectorAll('.tour-highlight').forEach(el => {
        el.classList.remove('tour-highlight');
    });
}

function nextTourStep() {
    showTourStep(tourCurrentStep + 1);
}

function skipTour() {
    endTour();
}

function resetTour() {
    localStorage.removeItem('floci_studio_tour_completed');
    showTourStep(0);
}

function endTour() {
    removeTourTooltip();
    removeTourOverlay();
    localStorage.setItem('floci_studio_tour_completed', 'true');
    
    // Devolver al usuario a la terminal al finalizar el tour
    const tabBtn = document.querySelector('[data-tab="tab-terminal"]');
    if (tabBtn) tabBtn.click();

    showToast("¡Listo para empezar!", "Ve a la pestaña Cheat Sheet, haz clic en un comando para cargarlo y presiona Ejecutar.", "success");
}

function createTourOverlay() {
    let overlay = document.getElementById('tour-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'tour-overlay';
        overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(3, 7, 18, 0.4); z-index: 9990; pointer-events: none; transition: opacity 0.3s ease;';
        document.body.appendChild(overlay);
    }
}

function removeTourOverlay() {
    const overlay = document.getElementById('tour-overlay');
    if (overlay) overlay.remove();
}
