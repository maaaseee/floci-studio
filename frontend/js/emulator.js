// =============================================================================
// emulator.js — Estado del emulador Floci-az, banner y control de inicio
// =============================================================================

/**
 * setEmulatorStatus actualiza el ícono y texto de estado del emulador en el sidebar.
 * @param {boolean} isOnline
 */
function setEmulatorStatus(isOnline) {
    const dot = document.querySelector('.status-dot');
    const text = document.querySelector('.status-text');
    if (dot && text) {
        if (isOnline) {
            dot.className = 'status-dot green';
            text.textContent = 'Emulador Activo';
        } else {
            dot.className = 'status-dot red';
            text.textContent = 'Emulador Inactivo';
        }
    }
}

function showBanner() {
    const banner = document.getElementById('emulator-banner');
    if (banner) banner.classList.add('visible');
}

function hideBanner() {
    const banner = document.getElementById('emulator-banner');
    if (banner) banner.classList.remove('visible');
}

/**
 * checkEmulatorOnStartup verifica el estado al abrir la app y muestra el banner si está inactivo.
 */
function checkEmulatorOnStartup() {
    setEmulatorStatus(false);

    window.go.main.App.CheckEmulatorStatus()
        .then(isOnline => {
            setEmulatorStatus(isOnline);
            if (!isOnline) {
                showBanner();
                showToast(
                    'Emulador no detectado',
                    'Floci-az no responde en el puerto 4577. Asegúrate de iniciarlo antes de usar la app.',
                    'warning'
                );
            } else {
                hideBanner();
            }
        })
        .catch(err => {
            setEmulatorStatus(false);
            showBanner();
            console.error('Error checking emulator status:', err);
        });
}

/**
 * setupEmulatorBannerButtons conecta los botones del banner del emulador inactivo.
 */
function setupEmulatorBannerButtons() {
    const btnStart = document.getElementById('btn-start-emulator');
    if (btnStart) {
        btnStart.addEventListener('click', () => {
            btnStart.disabled = true;
            btnStart.textContent = 'Iniciando...';
            showToast('Iniciando emulador', 'Enviando orden de inicio a Floci-az...', 'info');

            window.go.main.App.StartEmulator()
                .then(result => {
                    btnStart.disabled = false;
                    btnStart.textContent = 'Intentar Iniciar';
                    if (result === 'ok') {
                        hideBanner();
                        setEmulatorStatus(true);
                        showToast('Emulador Activo', 'Floci-az se inició correctamente.', 'success');
                    } else {
                        showToast('No se pudo iniciar', result, 'warning');
                    }
                })
                .catch(err => {
                    btnStart.disabled = false;
                    btnStart.textContent = 'Intentar Iniciar';
                    showToast('Error', 'Fallo al intentar iniciar el emulador: ' + err, 'error');
                });
        });
    }

    const btnDismiss = document.getElementById('btn-dismiss-banner');
    if (btnDismiss) {
        btnDismiss.addEventListener('click', hideBanner);
    }
}
