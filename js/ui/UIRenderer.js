/**
 * UIRenderer - Gère l'affichage et la manipulation du DOM
 * Responsable de tout le rendu visuel du jeu
 */
class UIRenderer {
    constructor(boardSize) {
        this.boardSize = boardSize;
        this.boardElement = document.getElementById('gameBoard');
        this.mode = 'move';
        this.wallPreviewOrientation = 'horizontal';
    }

    /**
     * Initialise le plateau dans le DOM
     * @param {Object} players - Positions des joueurs {1: {row, col}, 2: {row, col}}
     * @param {Function} onCellClick - Callback pour les clics sur les cellules
     * @param {Function} onCellHover - Callback pour le survol des cellules
     * @param {Function} onCellLeave - Callback pour la sortie des cellules
     */
    initBoard(players, onCellClick, onCellHover, onCellLeave) {
        if (!this.boardElement) return;
        
        this.boardElement.innerHTML = '';
        this.boardElement.style.gridTemplateColumns = `repeat(${this.boardSize}, 1fr)`;
        this.boardElement.style.gridTemplateRows = `repeat(${this.boardSize}, 1fr)`;

        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = row;
                cell.dataset.col = col;
                
                // Ajouter les pions
                if (row === players[1].row && col === players[1].col) {
                    const pawn = document.createElement('div');
                    pawn.className = 'pawn player1';
                    cell.appendChild(pawn);
                    cell.classList.add('occupied');
                } else if (row === players[2].row && col === players[2].col) {
                    const pawn = document.createElement('div');
                    pawn.className = 'pawn player2';
                    cell.appendChild(pawn);
                    cell.classList.add('occupied');
                }
                
                if (onCellClick) {
                    cell.addEventListener('click', () => onCellClick(row, col));
                }
                if (onCellHover) {
                    cell.addEventListener('mouseenter', () => onCellHover(row, col));
                }
                if (onCellLeave) {
                    cell.addEventListener('mouseleave', () => onCellLeave(row, col));
                }
                
                this.boardElement.appendChild(cell);
            }
        }
    }

    /**
     * Met à jour l'affichage complet du jeu
     * @param {Object} gameState - État du jeu depuis GameEngine
     * @param {Map} horizontalWalls - Murs horizontaux
     * @param {Map} verticalWalls - Murs verticaux
     * @param {Function} isValidMove - Fonction pour valider les mouvements
     */
    updateDisplay(gameState, horizontalWalls, verticalWalls, isValidMove, eventManager) {
        // Réinitialiser le plateau avec les événements
        this.initBoard(
            gameState.players,
            eventManager ? (row, col) => eventManager.handleCellClick(row, col) : null,
            eventManager ? (row, col) => eventManager.handleCellHover(row, col) : null,
            eventManager ? (row, col) => eventManager.handleCellLeave(row, col) : null
        );
        
        // Nettoyer les classes de mur
        const allCells = document.querySelectorAll('.cell');
        allCells.forEach(cell => {
            cell.classList.remove('wall-player-1', 'wall-player-2', 
                                  'wall-horizontal-top', 'wall-horizontal-bottom',
                                  'wall-vertical-left', 'wall-vertical-right',
                                  'wall-top-player-1', 'wall-top-player-2',
                                  'wall-bottom-player-1', 'wall-bottom-player-2',
                                  'wall-left-player-1', 'wall-left-player-2',
                                  'wall-right-player-1', 'wall-right-player-2');
        });
        
        // Afficher les murs horizontaux
        const cellWallColors = new Map();
        horizontalWalls.forEach((player, wallKey) => {
            const parts = wallKey.split('-');
            const row = parseInt(parts[0]);
            const col = parseInt(parts[1]);
            
            for (let i = 0; i < 2 && col + i < this.boardSize; i++) {
                const cellKey = `${row}-${col + i}`;
                const cell = document.querySelector(`[data-row="${row}"][data-col="${col + i}"]`);
                if (cell) {
                    cell.classList.add('wall-horizontal-bottom');
                    cellWallColors.set(`${cellKey}-bottom`, player);
                }
            }
            
            if (row + 1 < this.boardSize) {
                for (let i = 0; i < 2 && col + i < this.boardSize; i++) {
                    const cellKey = `${row + 1}-${col + i}`;
                    const cell = document.querySelector(`[data-row="${row + 1}"][data-col="${col + i}"]`);
                    if (cell) {
                        cell.classList.add('wall-horizontal-top');
                        cellWallColors.set(`${cellKey}-top`, player);
                    }
                }
            }
        });

        // Afficher les murs verticaux
        verticalWalls.forEach((player, wallKey) => {
            const parts = wallKey.split('-');
            const row = parseInt(parts[0]);
            const col = parseInt(parts[1]);
            
            for (let i = 0; i < 2 && row + i < this.boardSize; i++) {
                const cellKey = `${row + i}-${col}`;
                const cell = document.querySelector(`[data-row="${row + i}"][data-col="${col}"]`);
                if (cell) {
                    cell.classList.add('wall-vertical-right');
                    cellWallColors.set(`${cellKey}-right`, player);
                }
            }
            
            if (col + 1 < this.boardSize) {
                for (let i = 0; i < 2 && row + i < this.boardSize; i++) {
                    const cellKey = `${row + i}-${col + 1}`;
                    const cell = document.querySelector(`[data-row="${row + i}"][data-col="${col + 1}"]`);
                    if (cell) {
                        cell.classList.add('wall-vertical-left');
                        cellWallColors.set(`${cellKey}-left`, player);
                    }
                }
            }
        });
        
        // Appliquer les couleurs des murs
        const cellGroups = new Map();
        cellWallColors.forEach((player, borderKey) => {
            const parts = borderKey.split('-');
            const row = parseInt(parts[0]);
            const col = parseInt(parts[1]);
            const side = parts[2];
            const cellKey = `${row}-${col}`;
            
            if (!cellGroups.has(cellKey)) {
                cellGroups.set(cellKey, new Map());
            }
            cellGroups.get(cellKey).set(side, player);
        });
        
        cellGroups.forEach((sideColors, cellKey) => {
            const [row, col] = cellKey.split('-').map(Number);
            const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
            
            if (cell) {
                sideColors.forEach((player, side) => {
                    const specificClass = `wall-${side}-player-${player}`;
                    cell.classList.add(specificClass);
                });
                
                const uniquePlayers = new Set(sideColors.values());
                if (uniquePlayers.size === 1) {
                    cell.classList.add(`wall-player-${Array.from(uniquePlayers)[0]}`);
                }
            }
        });

        // Mettre à jour les informations des joueurs
        this.updatePlayerInfo(gameState.currentPlayer, gameState.walls);
        
        // Afficher les cases valides si en mode mouvement
        if (this.mode === 'move') {
            this.showValidMoves(gameState.players, gameState.currentPlayer, isValidMove);
        }
    }

    /**
     * Met à jour les informations des joueurs dans l'interface
     * @param {number} currentPlayer - Joueur actuel
     * @param {Object} walls - Nombre de murs restants {1: number, 2: number}
     */
    updatePlayerInfo(currentPlayer, walls) {
        const walls1El = document.getElementById('walls1');
        const walls2El = document.getElementById('walls2');
        const currentPlayerEl = document.getElementById('currentPlayer');
        const player1El = document.getElementById('player1');
        const player2El = document.getElementById('player2');
        
        if (walls1El) walls1El.textContent = walls[1];
        if (walls2El) walls2El.textContent = walls[2];
        if (currentPlayerEl) currentPlayerEl.textContent = `Joueur ${currentPlayer}`;
        if (player1El) player1El.classList.toggle('active', currentPlayer === 1);
        if (player2El) player2El.classList.toggle('active', currentPlayer === 2);
    }

    /**
     * Affiche les cases valides pour le mouvement
     * @param {Object} players - Positions des joueurs
     * @param {number} currentPlayer - Joueur actuel
     * @param {Function} isValidMove - Fonction de validation
     */
    showValidMoves(players, currentPlayer, isValidMove) {
        const currentPos = players[currentPlayer];
        
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (row === currentPos.row && col === currentPos.col) continue;
                
                if (isValidMove(currentPos.row, currentPos.col, row, col)) {
                    const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
                    if (cell && !cell.classList.contains('occupied')) {
                        cell.classList.add('valid-move');
                    }
                }
            }
        }
    }

    /**
     * Affiche un aperçu de mur au survol
     * @param {number} row - Ligne
     * @param {number} col - Colonne
     * @param {string} orientation - 'horizontal' ou 'vertical'
     * @param {boolean} canPlace - Si le mur peut être placé
     */
    showWallPreview(row, col, orientation, canPlace) {
        this.clearWallPreview();
        
        // Vérifier les limites du plateau
        if (orientation === 'horizontal' && col >= this.boardSize - 1) return;
        if (orientation === 'vertical' && row >= this.boardSize - 1) return;
        
        if (orientation === 'horizontal') {
            // Mur horizontal : bordure inférieure sur la ligne supérieure (row, col) et (row, col+1)
            // Bordure supérieure sur la ligne inférieure (row+1, col) et (row+1, col+1)
            for (let i = 0; i < 2 && col + i < this.boardSize; i++) {
                const previewCell = document.querySelector(`[data-row="${row}"][data-col="${col + i}"]`);
                if (previewCell && !previewCell.classList.contains('occupied')) {
                    const isPlayer1Pos = previewCell.querySelector('.pawn.player1');
                    const isPlayer2Pos = previewCell.querySelector('.pawn.player2');
                    if (!isPlayer1Pos && !isPlayer2Pos) {
                        if (canPlace) {
                            previewCell.classList.add('wall-preview', 'horizontal');
                        } else {
                            previewCell.classList.add('wall-preview', 'invalid', 'horizontal');
                        }
                    }
                }
            }
            // Bordure supérieure sur la ligne inférieure
            if (row + 1 < this.boardSize) {
                for (let i = 0; i < 2 && col + i < this.boardSize; i++) {
                    const previewCell = document.querySelector(`[data-row="${row + 1}"][data-col="${col + i}"]`);
                    if (previewCell && !previewCell.classList.contains('occupied')) {
                        const isPlayer1Pos = previewCell.querySelector('.pawn.player1');
                        const isPlayer2Pos = previewCell.querySelector('.pawn.player2');
                        if (!isPlayer1Pos && !isPlayer2Pos) {
                            if (canPlace) {
                                previewCell.classList.add('wall-preview', 'horizontal-top');
                            } else {
                                previewCell.classList.add('wall-preview', 'invalid', 'horizontal-top');
                            }
                        }
                    }
                }
            }
        } else {
            // Mur vertical : bordure droite sur la colonne gauche (row, col) et (row+1, col)
            // Bordure gauche sur la colonne droite (row, col+1) et (row+1, col+1)
            for (let i = 0; i < 2 && row + i < this.boardSize; i++) {
                const previewCell = document.querySelector(`[data-row="${row + i}"][data-col="${col}"]`);
                if (previewCell && !previewCell.classList.contains('occupied')) {
                    const isPlayer1Pos = previewCell.querySelector('.pawn.player1');
                    const isPlayer2Pos = previewCell.querySelector('.pawn.player2');
                    if (!isPlayer1Pos && !isPlayer2Pos) {
                        if (canPlace) {
                            previewCell.classList.add('wall-preview', 'vertical');
                        } else {
                            previewCell.classList.add('wall-preview', 'invalid', 'vertical');
                        }
                    }
                }
            }
            // Bordure gauche sur la colonne droite
            if (col + 1 < this.boardSize) {
                for (let i = 0; i < 2 && row + i < this.boardSize; i++) {
                    const previewCell = document.querySelector(`[data-row="${row + i}"][data-col="${col + 1}"]`);
                    if (previewCell && !previewCell.classList.contains('occupied')) {
                        const isPlayer1Pos = previewCell.querySelector('.pawn.player1');
                        const isPlayer2Pos = previewCell.querySelector('.pawn.player2');
                        if (!isPlayer1Pos && !isPlayer2Pos) {
                            if (canPlace) {
                                previewCell.classList.add('wall-preview', 'vertical-left');
                            } else {
                                previewCell.classList.add('wall-preview', 'invalid', 'vertical-left');
                            }
                        }
                    }
                }
            }
        }
    }

    /**
     * Efface l'aperçu de mur
     */
    clearWallPreview() {
        const cells = document.querySelectorAll('.cell');
        cells.forEach(cell => {
            cell.classList.remove('wall-preview', 'horizontal', 'horizontal-top', 
                                 'vertical', 'vertical-left', 'invalid');
        });
    }

    /**
     * Efface les surlignages de cases valides
     */
    clearHighlights() {
        const cells = document.querySelectorAll('.cell');
        cells.forEach(cell => {
            cell.classList.remove('valid-move');
        });
    }

    /**
     * Affiche un message à l'utilisateur
     * @param {string} message - Message à afficher
     * @param {string} type - Type de message ('error', 'winner', '')
     */
    showMessage(message, type = '') {
        const messageEl = document.getElementById('message');
        if (!messageEl) return;
        
        messageEl.textContent = message;
        messageEl.className = `message ${type}`;
        messageEl.style.display = 'block';
    }

    /**
     * Efface le message
     */
    clearMessage() {
        const messageEl = document.getElementById('message');
        if (messageEl) {
            messageEl.style.display = 'none';
        }
    }

    /**
     * Définit le mode (move ou wall)
     * @param {string} mode - 'move' ou 'wall'
     */
    setMode(mode) {
        this.mode = mode;
        const moveBtn = document.getElementById('moveBtn');
        const wallBtn = document.getElementById('wallBtn');
        const wallOrientationGroup = document.getElementById('wallOrientationGroup');
        
        if (moveBtn) moveBtn.classList.toggle('active', mode === 'move');
        if (wallBtn) wallBtn.classList.toggle('active', mode === 'wall');
        if (wallOrientationGroup) {
            wallOrientationGroup.style.display = mode === 'wall' ? 'block' : 'none';
        }
    }

    /**
     * Définit l'orientation du mur
     * @param {string} orientation - 'horizontal' ou 'vertical'
     */
    setWallOrientation(orientation) {
        this.wallPreviewOrientation = orientation;
        const horizontalBtn = document.getElementById('horizontalBtn');
        const verticalBtn = document.getElementById('verticalBtn');
        
        if (horizontalBtn) horizontalBtn.classList.toggle('active', orientation === 'horizontal');
        if (verticalBtn) verticalBtn.classList.toggle('active', orientation === 'vertical');
    }

    /**
     * Met à jour la barre d'évaluation
     * @param {Object} evaluation - Données d'évaluation depuis Evaluator
     */
    updateEvaluationBar(evaluation) {
        if (!evaluation) return;
        
        // Mettre à jour les barres de progression
        const player1Fill = document.getElementById('player1Fill');
        const player2Fill = document.getElementById('player2Fill');
        const player1Label = document.getElementById('player1Label');
        const player2Label = document.getElementById('player2Label');
        
        if (player1Fill && player2Fill && player1Label && player2Label) {
            player1Fill.style.width = `${evaluation.percent1}%`;
            player2Fill.style.width = `${evaluation.percent2}%`;
            player1Label.textContent = `${evaluation.percent1}%`;
            player2Label.textContent = `${evaluation.percent2}%`;
        }
        
        // Mettre à jour les détails
        const distance1El = document.getElementById('distance1');
        const distance2El = document.getElementById('distance2');
        const wallsCount1El = document.getElementById('wallsCount1');
        const wallsCount2El = document.getElementById('wallsCount2');
        const advantageEl = document.getElementById('advantage');
        const advantageItem = document.getElementById('advantageItem');
        
        if (distance1El) distance1El.textContent = evaluation.distance1;
        if (distance2El) distance2El.textContent = evaluation.distance2;
        if (wallsCount1El) wallsCount1El.textContent = evaluation.walls1;
        if (wallsCount2El) wallsCount2El.textContent = evaluation.walls2;
        
        // Afficher l'avantage si disponible
        if (evaluation.details && evaluation.details.advantage) {
            if (advantageEl) advantageEl.textContent = evaluation.details.advantage;
            if (advantageItem) advantageItem.style.display = 'flex';
        } else if (advantageItem) {
            advantageItem.style.display = 'none';
        }
    }
}
