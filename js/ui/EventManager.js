/**
 * EventManager - Gère tous les événements utilisateur
 * Centralise la gestion des interactions (clics, survols, clavier)
 */
class EventManager {
    constructor(gameEngine, uiRenderer, callbacks = {}) {
        this.gameEngine = gameEngine;
        this.uiRenderer = uiRenderer;
        this.callbacks = callbacks; // {onMove, onWallPlacement, onModeChange, etc.}
        this.mode = 'move';
        this.wallOrientation = 'horizontal';
    }

    /**
     * Configure tous les écouteurs d'événements
     */
    setupEventListeners() {
        // Boutons de contrôle
        const resetBtn = document.getElementById('resetBtn');
        const changeModeBtn = document.getElementById('changeModeBtn');
        const moveBtn = document.getElementById('moveBtn');
        const wallBtn = document.getElementById('wallBtn');
        const horizontalBtn = document.getElementById('horizontalBtn');
        const verticalBtn = document.getElementById('verticalBtn');
        const toggleBtn = document.getElementById('toggleEvaluationBtn');
        const evaluationSection = document.getElementById('evaluationSection');

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                if (this.callbacks.onReset) {
                    this.callbacks.onReset();
                }
            });
        }

        if (changeModeBtn) {
            changeModeBtn.addEventListener('click', () => {
                if (this.callbacks.onChangeMode) {
                    this.callbacks.onChangeMode();
                }
            });
        }

        if (toggleBtn && evaluationSection) {
            toggleBtn.addEventListener('click', () => {
                evaluationSection.classList.toggle('collapsed');
            });
        }

        if (moveBtn) {
            moveBtn.addEventListener('click', () => {
                this.setMode('move');
            });
        }

        if (wallBtn) {
            wallBtn.addEventListener('click', () => {
                this.setMode('wall');
            });
        }

        if (horizontalBtn) {
            horizontalBtn.addEventListener('click', () => {
                this.setWallOrientation('horizontal');
            });
        }

        if (verticalBtn) {
            verticalBtn.addEventListener('click', () => {
                this.setWallOrientation('vertical');
            });
        }

        // Raccourcis clavier
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            
            switch(e.key.toLowerCase()) {
                case 'm':
                    this.setMode('move');
                    break;
                case 'w':
                    this.setMode('wall');
                    break;
                case 'h':
                    if (this.mode === 'wall') {
                        this.setWallOrientation('horizontal');
                    }
                    break;
                case 'v':
                    if (this.mode === 'wall') {
                        this.setWallOrientation('vertical');
                    }
                    break;
                case 'r':
                    if (this.callbacks.onReset) {
                        this.callbacks.onReset();
                    }
                    break;
            }
        });

        // Événements de cellule (seront attachés dynamiquement par UIRenderer)
    }

    /**
     * Gère le clic sur une cellule
     * @param {number} row - Ligne
     * @param {number} col - Colonne
     */
    handleCellClick(row, col) {
        if (this.mode === 'move') {
            const currentPos = this.gameEngine.board.getPlayerPosition(this.gameEngine.currentPlayer);
            if (this.gameEngine.isValidMove(currentPos.row, currentPos.col, row, col)) {
                const result = this.gameEngine.makeMove(row, col);
                if (result.success) {
                    if (result.winner) {
                        this.uiRenderer.showMessage(`🎉 Joueur ${result.winner} a gagné !`, 'winner');
                        if (this.callbacks.onGameEnd) {
                            this.callbacks.onGameEnd(result.winner);
                        }
                    } else {
                        this.uiRenderer.clearMessage();
                        if (this.callbacks.onMove) {
                            this.callbacks.onMove(row, col);
                        }
                    }
                } else {
                    this.uiRenderer.showMessage(result.reason, 'error');
                    setTimeout(() => this.uiRenderer.clearMessage(), 2000);
                }
            } else {
                this.uiRenderer.showMessage('Mouvement invalide !', 'error');
                setTimeout(() => this.uiRenderer.clearMessage(), 2000);
            }
        } else {
            // Mode placement de mur
            const result = this.gameEngine.placeWall(row, col, this.wallOrientation);
            if (result.success) {
                this.uiRenderer.clearMessage();
                if (this.callbacks.onWallPlacement) {
                    this.callbacks.onWallPlacement(row, col, this.wallOrientation);
                }
            } else {
                this.uiRenderer.showMessage(`❌ ${result.reason}`, 'error');
                setTimeout(() => this.uiRenderer.clearMessage(), 2000);
            }
        }
    }

    /**
     * Gère le survol d'une cellule
     * @param {number} row - Ligne
     * @param {number} col - Colonne
     */
    handleCellHover(row, col) {
        if (this.mode === 'move') {
            const currentPos = this.gameEngine.board.getPlayerPosition(this.gameEngine.currentPlayer);
            if (this.gameEngine.isValidMove(currentPos.row, currentPos.col, row, col)) {
                const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
                if (cell && !cell.classList.contains('occupied')) {
                    cell.classList.add('valid-move');
                }
            }
        } else {
            // Afficher l'aperçu du mur
            const players = {
                1: this.gameEngine.board.getPlayerPosition(1),
                2: this.gameEngine.board.getPlayerPosition(2)
            };
            const validation = this.gameEngine.wallManager.canPlaceWall(
                row, col, this.wallOrientation, players
            );
            this.uiRenderer.showWallPreview(row, col, this.wallOrientation, validation.canPlace);
        }
    }

    /**
     * Gère la sortie d'une cellule
     * @param {number} row - Ligne
     * @param {number} col - Colonne
     */
    handleCellLeave(row, col) {
        if (this.mode === 'move') {
            const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
            if (cell) {
                cell.classList.remove('valid-move');
            }
        } else {
            this.uiRenderer.clearWallPreview();
        }
    }

    /**
     * Définit le mode (move ou wall)
     * @param {string} mode - 'move' ou 'wall'
     */
    setMode(mode) {
        this.mode = mode;
        this.uiRenderer.setMode(mode);
        if (this.callbacks.onModeChange) {
            this.callbacks.onModeChange(mode);
        }
    }

    /**
     * Définit l'orientation du mur
     * @param {string} orientation - 'horizontal' ou 'vertical'
     */
    setWallOrientation(orientation) {
        this.wallOrientation = orientation;
        this.uiRenderer.setWallOrientation(orientation);
    }

    /**
     * Obtient le mode actuel
     * @returns {string} - Mode actuel
     */
    getMode() {
        return this.mode;
    }

    /**
     * Obtient l'orientation du mur
     * @returns {string} - Orientation actuelle
     */
    getWallOrientation() {
        return this.wallOrientation;
    }
}
