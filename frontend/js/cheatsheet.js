// =============================================================================
// cheatsheet.js — Recetario de comandos (Cheat Sheet)
// =============================================================================

/**
 * setupCheatSheet conecta los eventos de las tarjetas del recetario.
 * Al hacer click, carga el comando en la terminal y navega a esa pestaña.
 */
function setupCheatSheet() {
    const container = document.getElementById('cheat-sheet-sections');
    if (!container) return;

    fetch('data/cheatsheet.json')
        .then(response => {
            if (!response.ok) {
                throw new Error('Error al cargar data/cheatsheet.json: ' + response.statusText);
            }
            return response.json();
        })
        .then(sections => {
            container.innerHTML = ''; // Limpiar el contenedor
            const indexContainer = document.getElementById('cheat-categories-index');
            if (indexContainer) indexContainer.innerHTML = '';

            sections.forEach((section, idx) => {
                // Crear el título de la sección
                const titleDiv = document.createElement('div');
                titleDiv.className = 'cheat-section-title';
                titleDiv.textContent = section.sectionTitle;
                container.appendChild(titleDiv);

                // Agregar enlace en el índice de categorías
                if (indexContainer) {
                    const indexLink = document.createElement('button');
                    indexLink.className = 'btn-category-index';
                    indexLink.textContent = section.sectionTitle;
                    
                    indexLink.addEventListener('click', () => {
                        titleDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    });
                    indexContainer.appendChild(indexLink);
                }

                // Crear el grid de la sección
                const gridDiv = document.createElement('div');
                gridDiv.className = 'cheat-grid';

                section.cards.forEach(cardData => {
                    const cardDiv = document.createElement('div');
                    cardDiv.className = 'cheat-card';
                    cardDiv.setAttribute('data-cmd', cardData.cmd);

                    const tagSpan = document.createElement('span');
                    tagSpan.className = 'cheat-card-tag';
                    tagSpan.textContent = cardData.tag;
                    cardDiv.appendChild(tagSpan);

                    const titleH4 = document.createElement('h4');
                    titleH4.textContent = cardData.title;
                    cardDiv.appendChild(titleH4);

                    const descP = document.createElement('p');
                    descP.textContent = cardData.description;
                    cardDiv.appendChild(descP);

                    const codeElem = document.createElement('code');
                    codeElem.textContent = cardData.code;
                    cardDiv.appendChild(codeElem);

                    // Evento de click para cada tarjeta
                    cardDiv.addEventListener('click', () => {
                        const cmdInput = document.getElementById('cmd-input');
                        if (cmdInput) {
                            cmdInput.value = cardData.cmd;
                            cmdInput.dispatchEvent(new Event('input'));
                        }

                        const terminalTabBtn = document.querySelector('[data-tab="tab-terminal"]');
                        if (terminalTabBtn) {
                            terminalTabBtn.click();
                        }
                        if (cmdInput) {
                            cmdInput.focus();
                        }
                        showToast('Comando cargado', cardData.cmd.substring(0, 60) + (cardData.cmd.length > 60 ? '...' : ''), 'info');
                    });

                    gridDiv.appendChild(cardDiv);
                });

                container.appendChild(gridDiv);
            });
        })
        .catch(error => {
            console.error('Error cargando recetas rápidas:', error);
            container.innerHTML = `<div class="empty-state" style="color: var(--accent-red)">Error al cargar la biblioteca de recetas rápidas.</div>`;
        });
}

// Filtra las recetas rápidas según el término ingresado en la barra de búsqueda
window.filterCheatSheet = function(query) {
    const term = query.toLowerCase().trim();
    const sections = document.querySelectorAll('.cheat-grid');
    const sectionTitles = document.querySelectorAll('.cheat-section-title');

    sections.forEach((grid, idx) => {
        let hasVisibleCards = false;
        const sectionCards = grid.querySelectorAll('.cheat-card');
        
        sectionCards.forEach(card => {
            const cmd = (card.getAttribute('data-cmd') || '').toLowerCase();
            const title = (card.querySelector('h4')?.textContent || '').toLowerCase();
            const desc = (card.querySelector('p')?.textContent || '').toLowerCase();
            const code = (card.querySelector('code')?.textContent || '').toLowerCase();
            
            if (cmd.includes(term) || title.includes(term) || desc.includes(term) || code.includes(term)) {
                card.style.display = 'block';
                hasVisibleCards = true;
            } else {
                card.style.display = 'none';
            }
        });

        // Ocultar o mostrar el grid y el título de sección según si hay tarjetas visibles
        if (hasVisibleCards) {
            grid.style.display = 'grid';
            if (sectionTitles[idx]) {
                sectionTitles[idx].style.display = 'block';
            }
        } else {
            grid.style.display = 'none';
            if (sectionTitles[idx]) {
                sectionTitles[idx].style.display = 'none';
            }
        }
    });
};
