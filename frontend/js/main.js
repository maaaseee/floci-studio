// =============================================================================
// main.js — Punto de entrada: inicialización de módulos y navegación de tabs
// =============================================================================

document.addEventListener('DOMContentLoaded', () => {
    // 1. Verificar si floci está instalado en el sistema
    window.go.main.App.CheckFlociInstalled().then(installed => {
        const lockScreen = document.getElementById('prerequisite-lock-screen');
        if (!installed) {
            // Mostrar la pantalla de bloqueo y conectar sus botones
            if (lockScreen) {
                lockScreen.classList.remove('hidden');
                
                document.getElementById('btn-open-site').addEventListener('click', () => {
                    window.go.main.App.OpenOfficialWebsite();
                });
                
                document.getElementById('btn-retry-prereq').addEventListener('click', () => {
                    window.location.reload();
                });
            }
        } else {
            // Ocultar pantalla de bloqueo si estuviese visible
            if (lockScreen) lockScreen.classList.add('hidden');
            
            setupTabSwitching();
            setupCommandInterpreter();
            setupTerminalListeners();
            setupCheatSheet();
            setupPlaybook();
            setupScriptExporter();
            setupEmulatorBannerButtons();

            // Docker Compose Modal Trigger
            const dockerConfigBtn = document.getElementById('btn-docker-config');
            if (dockerConfigBtn) {
                dockerConfigBtn.addEventListener('click', () => {
                    if (typeof window.openDockerConfigModal === 'function') {
                        window.openDockerConfigModal();
                    }
                });
            }

            // Sidebar collapsibility
            const toggleBtn = document.getElementById('btn-toggle-sidebar');
            const sidebar = document.querySelector('.sidebar');
            if (toggleBtn && sidebar) {
                toggleBtn.addEventListener('click', () => {
                    sidebar.classList.toggle('collapsed');
                });
            }

            // Chequeo del estado del emulador al arrancar
            checkEmulatorOnStartup();

            // Inicializar el tour guiado interactivo de bienvenida
            if (typeof checkAndStartTour === 'function') {
                checkAndStartTour();
            }

            // Conectar el botón de ayuda del footer para repetir el tour
            const startTourBtn = document.getElementById('btn-start-tour');
            if (startTourBtn) {
                startTourBtn.addEventListener('click', () => {
                    if (typeof resetTour === 'function') {
                        resetTour();
                    }
                });
            }
        }
    }).catch(err => {
        console.error("Error al comprobar la instalación de floci-az:", err);
    });
});

/**
 * setupTabSwitching conecta la navegación de las pestañas del sidebar.
 * Al cambiar al visor de recursos, dispara su carga con stale-while-revalidate.
 */
function setupTabSwitching() {
    const tabs        = document.querySelectorAll('.tab-item');
    const tabContents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetTab = tab.getAttribute('data-tab');

            tabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            tab.classList.add('active');
            document.getElementById(targetTab).classList.add('active');

            if (targetTab === 'tab-visualizer') {
                onVisualizerTabEnter();
            } else if (targetTab === 'tab-playbook') {
                if (typeof connectRoadmapStones === 'function') {
                    setTimeout(connectRoadmapStones, 50);
                }
            }
        });
    });
}
