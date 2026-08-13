// =============================================================================
// playbook.js — Misiones gamificadas (Estilo Duolingo) y Verificación
// =============================================================================

let ACTIVE_MISSION_ID = "1";

/**
 * setupPlaybook inicializa los eventos de la pestaña de misiones.
 */
function setupPlaybook() {
    renderDuolingoRoadmap();
}

// Iconos SVG específicos para los botones de las misiones
const MISSION_STONE_ICONS = {
    "1": `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>`,
    "2": `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"></path></svg>`,
    "3": `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 0-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z"></path></svg>`,
    "4": `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>`,
    "5": `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`,
    "6": `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>`,
    "7": `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`
};

const LOCKED_ICON_SVG = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`;

/**
 * renderDuolingoRoadmap renderiza el camino de desafíos.
 */
function renderDuolingoRoadmap() {
    const roadmapContainer = document.getElementById('playbook-roadmap-path');
    if (!roadmapContainer) return;

    // Calcular el progreso para saber cuál es el desafío activo actual (primero no completado)
    let currentActiveId = "1";
    for (let id = 1; id <= 7; id++) {
        const m = MISSIONS[id.toString()];
        const isCompleted = m && m.goals.every(g => g.checked);
        if (!isCompleted) {
            currentActiveId = id.toString();
            break;
        }
    }

    // Patrón de zig-zag horizontal (desplazamientos alternados en px)
    const offsets = [0, 80, 50, -50, -80, 0, 80];

    let html = `
        <!-- Conector en SVG absoluto para unir los círculos con curvas S-curve sin pasar por detrás -->
        <svg style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1;">
            <path id="roadmap-svg-path" d="" fill="none" stroke="rgba(56, 189, 248, 0.25)" stroke-width="4" stroke-dasharray="8 6" />
        </svg>
    `;

    for (let id = 1; id <= 7; id++) {
        const m = MISSIONS[id.toString()];
        const isCompleted = m && m.goals.every(g => g.checked);
        const isActive = id.toString() === currentActiveId;
        const isLocked = parseInt(id.toString()) > parseInt(currentActiveId);
        const offset = offsets[id - 1];

        let statusClass = "locked";
        let iconContent = LOCKED_ICON_SVG;

        if (isCompleted) {
            statusClass = "completed";
            iconContent = MISSION_STONE_ICONS[id.toString()];
        } else if (isActive) {
            statusClass = "active";
            iconContent = MISSION_STONE_ICONS[id.toString()];
        }

        html += `
            <div class="roadmap-stone-wrapper" style="transform: translateX(${offset}px); display: flex; flex-direction: column; align-items: center; position: relative;" id="stone-wrapper-${id}">
                <button class="roadmap-stone-btn ${statusClass}" onclick="openMissionDrawer('${id}', ${isLocked})" style="outline: none;">
                    ${iconContent}
                </button>
                <div class="roadmap-stone-label" style="margin-top: 10px; font-size: 0.8rem; font-weight: 700; color: ${isActive ? 'var(--accent-blue)' : isLocked ? 'var(--text-muted)' : 'var(--text-main)'}; text-align: center; max-width: 140px;">
                    Misión ${id}: ${escapeHtml(m.title)}
                </div>
            </div>
        `;
    }

    roadmapContainer.innerHTML = html;

    // Dibujar la curva SVG dinámica entre los nodos renderizados
    setTimeout(connectRoadmapStones, 100);
}

/**
 * connectRoadmapStones calcula las coordenadas de los círculos y dibuja una línea curvada
 * que se detiene en los bordes de cada círculo (sin pasar por detrás).
 */
function connectRoadmapStones() {
    const pathElement = document.getElementById('roadmap-svg-path');
    const container = document.getElementById('playbook-roadmap-path');
    if (!pathElement || !container) return;

    // Obtener el elemento SVG contenedor de la línea
    const svgElement = pathElement.closest('svg');
    if (svgElement) {
        // Forzar al canvas del SVG a abarcar toda la altura scrollable del contenedor
        svgElement.style.height = `${container.scrollHeight}px`;
    }

    const wrappers = container.querySelectorAll('.roadmap-stone-wrapper');
    if (wrappers.length < 2) return;

    let pathD = '';
    const radius = 34; // Radio de cada círculo (mitad del diámetro de 68px)

    // Patrón de zig-zag horizontal (desplazamientos alternados en px)
    const offsets = [0, 80, 50, -50, -80, 0, 80];

    let coords = [];
    wrappers.forEach((w, idx) => {
        const btn = w.querySelector('.roadmap-stone-btn');
        if (!btn) return;
        
        // El offset visual de translateX debe sumarse manualmente ya que offsetLeft no lo incluye
        const offset = offsets[idx] || 0;
        const cx = w.offsetLeft + w.offsetWidth / 2 + offset;
        const cy = w.offsetTop + btn.offsetTop + btn.offsetHeight / 2;
        coords.push({ x: cx, y: cy });
    });

    for (let i = 0; i < coords.length - 1; i++) {
        const p1 = coords[i];
        const p2 = coords[i + 1];

        // Borde inferior del primer círculo
        const xStart = p1.x;
        const yStart = p1.y + radius;

        // Borde superior del segundo círculo
        const xEnd = p2.x;
        const yEnd = p2.y - radius;

        // Punto medio vertical para la curva S-curve
        const midY = yStart + (yEnd - yStart) / 2;

        if (i === 0) {
            pathD += `M ${xStart} ${yStart}`;
        } else {
            pathD += ` M ${xStart} ${yStart}`;
        }
        
        // Curva cúbica Bezier simétrica desde la base del primer nodo a la copa del segundo
        pathD += ` C ${p1.x} ${midY}, ${p2.x} ${midY}, ${xEnd} ${yEnd}`;
    }

    pathElement.setAttribute('d', pathD);
}

// Redibujar la línea del mapa si cambia el tamaño de la ventana
window.addEventListener('resize', connectRoadmapStones);

/**
 * openMissionDrawer abre el cajón (drawer) derecho con los detalles del desafío.
 */
function openMissionDrawer(id, isLocked) {
    if (isLocked) {
        showToast("Misión bloqueada", "Debes completar los desafíos anteriores antes de iniciar este.", "warning");
        return;
    }

    ACTIVE_MISSION_ID = id;
    const mission = MISSIONS[id];
    if (!mission) return;

    const drawer = document.getElementById('playbook-drawer');
    if (!drawer) return;

    drawer.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 15px;">
            <h2 style="margin: 0; font-size: 1.25rem; font-weight: 800; color: var(--text-main);">Misión ${id}: ${escapeHtml(mission.title)}</h2>
            <button onclick="closeMissionDrawer()" style="background: none; border: none; color: var(--text-muted); font-size: 1.5rem; cursor: pointer; padding: 4px;">&times;</button>
        </div>
        
        <p style="font-size: 0.88rem; line-height: 1.45; color: var(--text-muted); margin: 0;">${escapeHtml(mission.desc)}</p>

        <div class="m-goals-box" style="background-color: rgba(3, 7, 18, 0.2); border: 1px solid var(--border-color); padding: 16px; border-radius: var(--radius-md);">
            <h4 style="display: flex; align-items: center; gap: 6px; margin: 0 0 12px 0; font-size: 0.85rem; font-weight: 700; color: var(--text-main);">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" style="color: var(--accent-blue);"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle></svg>
                Objetivos:
            </h4>
            <ul id="m-goals" style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px;">
                ${mission.goals.map(g => `
                    <li class="goal-item ${g.checked ? 'done' : ''}" id="goal-${g.id}" style="display: flex; align-items: center; gap: 8px; font-size: 0.82rem; color: ${g.checked ? 'var(--accent-green)' : 'var(--text-muted)'};">
                        <span class="goal-checkbox" style="width: 12px; height: 12px; border: 1px solid ${g.checked ? 'var(--accent-green)' : 'var(--border-color)'}; border-radius: 3px; display: inline-block; background: ${g.checked ? 'var(--accent-green)' : 'none'};"></span>
                        <span>${escapeHtml(g.text)}</span>
                    </li>
                `).join('')}
            </ul>
        </div>

        <div class="m-hint-box" style="background-color: rgba(3, 7, 18, 0.2); border: 1px solid var(--border-color); padding: 16px; border-radius: var(--radius-md);">
            <h4 style="display: flex; align-items: center; gap: 6px; margin: 0 0 8px 0; font-size: 0.85rem; font-weight: 700; color: var(--text-main);">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" style="color: #f59e0b;"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A7.5 7.5 0 0 0 3 8c0 1 .3 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"></path><path d="M9 18h6"></path><path d="M10 22h4"></path></svg>
                Consejo:
            </h4>
            <p style="margin: 0; font-size: 0.8rem; color: var(--text-muted); line-height: 1.4; white-space: pre-line;">${escapeHtml(mission.hint)}</p>
        </div>

        <div class="m-action-box" style="display: flex; gap: 10px; margin-top: auto; padding-top: 15px;">
            <button id="btn-load-mission-cmd" class="btn-secondary" style="padding: 10px 14px; font-size: 0.8rem; flex: 1;">Cargar Comando</button>
            <button id="btn-verify-mission" class="btn-primary" style="padding: 10px 14px; font-size: 0.8rem; flex: 1;">Verificar</button>
        </div>
    `;

    // Conectar eventos dinámicos
    document.getElementById('btn-load-mission-cmd').addEventListener('click', () => {
        const cmdInput = document.getElementById('cmd-input');
        cmdInput.value = mission.baseCmd;
        cmdInput.dispatchEvent(new Event('input'));
        document.querySelector('[data-tab="tab-terminal"]').click();
        closeMissionDrawer();
    });

    document.getElementById('btn-verify-mission').addEventListener('click', verifyMissionInfrastructure);

    // Despliega el drawer
    drawer.classList.remove('closed');
}

function closeMissionDrawer() {
    const drawer = document.getElementById('playbook-drawer');
    if (drawer) drawer.classList.add('closed');
}

/**
 * verifyMissionInfrastructure consulta el estado real del emulador y verifica
 * si los objetivos de la misión activa se han cumplido.
 */
function verifyMissionInfrastructure() {
    const btnVerify = document.getElementById('btn-verify-mission');
    btnVerify.disabled = true;
    btnVerify.textContent = "Verificando...";

    window.go.main.App.GetEmulatedResources()
        .then(res => {
            btnVerify.disabled = false;
            btnVerify.textContent = "Verificar";

            const mission = MISSIONS[ACTIVE_MISSION_ID];
            let allDone = true;

            mission.goals.forEach(goal => {
                let success = false;

                if (ACTIVE_MISSION_ID === "1") {
                    const hasStorageAccounts = res.storageAccounts && res.storageAccounts.length > 0;
                    const groupInHistory = SUCCESSFUL_COMMANDS_HISTORY.some(cmd => cmd.includes("group create") && cmd.includes(goal.checkKey));
                    if (hasStorageAccounts || groupInHistory) success = true;
                }
                else if (ACTIVE_MISSION_ID === "2") {
                    if (res.storageAccounts && res.storageAccounts.includes(goal.checkKey)) success = true;
                }
                else if (ACTIVE_MISSION_ID === "3") {
                    if (res.containers && res.containers.includes(goal.checkKey)) success = true;
                }
                else if (ACTIVE_MISSION_ID === "4") {
                    if (res.containers && res.containers.includes("$web")) success = true;
                }
                else if (ACTIVE_MISSION_ID === "5") {
                    if (goal.id === "g5_1") {
                        if (res.keyVaults && res.keyVaults.includes(goal.checkKey)) success = true;
                    } else if (goal.id === "g5_2") {
                        if (res.secrets && res.secrets.includes(goal.checkKey)) success = true;
                    }
                }
                else if (ACTIVE_MISSION_ID === "6") {
                    if (goal.id === "g6_1") {
                        if (res.cosmosAccounts && res.cosmosAccounts.includes(goal.checkKey)) success = true;
                    } else if (goal.id === "g6_2") {
                        const dbCreated = SUCCESSFUL_COMMANDS_HISTORY.some(cmd => cmd.includes("cosmosdb sql database create") && cmd.includes(goal.checkKey));
                        if (dbCreated) success = true;
                    }
                }
                else if (ACTIVE_MISSION_ID === "7") {
                    if (goal.id === "g7_1") {
                        if (res.appConfigs && res.appConfigs.includes(goal.checkKey)) success = true;
                    } else if (goal.id === "g7_2") {
                        const kvCreated = SUCCESSFUL_COMMANDS_HISTORY.some(cmd => cmd.includes("appconfig kv set") && cmd.includes(goal.checkKey));
                        if (kvCreated) success = true;
                    }
                }

                if (success) {
                    goal.checked = true;
                    const goalElement = document.getElementById(`goal-${goal.id}`);
                    if (goalElement) {
                        goalElement.classList.add('done');
                        goalElement.style.color = 'var(--accent-green)';
                        const checkbox = goalElement.querySelector('.goal-checkbox');
                        if (checkbox) {
                            checkbox.style.background = 'var(--accent-green)';
                            checkbox.style.borderColor = 'var(--accent-green)';
                        }
                    }
                } else {
                    allDone = false;
                }
            });

            if (allDone) {
                showToast("¡Buen trabajo!", "Has completado todos los objetivos de esta misión.", "success");
                
                // Actualizar el mapa Duolingo
                renderDuolingoRoadmap();

                // Auto-cargar siguiente misión con retraso
                const nextId = (parseInt(ACTIVE_MISSION_ID) + 1).toString();
                setTimeout(() => {
                    closeMissionDrawer();
                    if (MISSIONS[nextId]) {
                        setTimeout(() => {
                            openMissionDrawer(nextId, false);
                        }, 400);
                    }
                }, 1500);
            } else {
                showToast("Objetivos incompletos", "Algunos objetivos no se han verificado en el emulador. Revisa el comando y vuelve a intentar.", "warning");
            }
        })
        .catch(err => {
            btnVerify.disabled = false;
            btnVerify.textContent = "Verificar";
            showToast("Error de verificación", "No se pudo conectar al emulador: " + err, "error");
        });
}
