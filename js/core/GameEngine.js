/**
 * GameEngine - Moteur de jeu principal
 * Gère les règles, la validation des mouvements et l'état du jeu
 */
class GameEngine {
    constructor(boardSize = 9, initialWalls = 10) {
        this.boardSize = boardSize;
        this.currentPlayer = 1;
        this.walls = {
            1: initialWalls,
            2: initialWalls
        };
        
        // Initialiser les modules
        this.board = new Board(boardSize);
        this.pathfinder = new Pathfinder(boardSize);
        this.wallManager = new WallManager(boardSize, this.pathfinder);
        this.evaluator = new Evaluator(this);
    }

    /**
     * Vérifie si un mouvement est valide
     * @param {number} fromRow - Ligne de départ
     * @param {number} fromCol - Colonne de départ
     * @param {number} toRow - Ligne d'arrivée
     * @param {number} toCol - Colonne d'arrivée
     * @returns {boolean} - true si le mouvement est valide
     */
    isValidMove(fromRow, fromCol, toRow, toCol) {
        const currentPos = this.board.getPlayerPosition(this.currentPlayer);
        
        // Vérifier que c'est bien le joueur actuel qui bouge
        if (fromRow !== currentPos.row || fromCol !== currentPos.col) {
            return false;
        }

        // Vérifier que la case de destination est valide
        if (!this.board.isValidPosition(toRow, toCol)) {
            return false;
        }

        // Ne peut pas aller sur la case d'un autre joueur
        const otherPlayer = this.currentPlayer === 1 ? 2 : 1;
        const otherPos = this.board.getPlayerPosition(otherPlayer);
        
        if (toRow === otherPos.row && toCol === otherPos.col) {
            return false;
        }

        const rowDiff = Math.abs(toRow - fromRow);
        const colDiff = Math.abs(toCol - fromCol);

        // Mouvement normal (une case) - vérifier les murs
        if (rowDiff === 1 && colDiff === 0) {
            return this.pathfinder.canMove(
                fromRow, fromCol, toRow, toCol,
                this.wallManager.getHorizontalWalls(),
                this.wallManager.getVerticalWalls()
            );
        }
        if (rowDiff === 0 && colDiff === 1) {
            return this.pathfinder.canMove(
                fromRow, fromCol, toRow, toCol,
                this.wallManager.getHorizontalWalls(),
                this.wallManager.getVerticalWalls()
            );
        }

        // Saut par-dessus un adversaire
        const otherRowDiff = Math.abs(fromRow - otherPos.row);
        const otherColDiff = Math.abs(fromCol - otherPos.col);
        const isAdjacentToOpponent = (otherRowDiff === 1 && otherColDiff === 0) || 
                                     (otherRowDiff === 0 && otherColDiff === 1);

        if (isAdjacentToOpponent) {
            // Saut en ligne droite par-dessus l'adversaire (2 cases)
            if (rowDiff === 2 && colDiff === 0 && fromCol === otherPos.col) {
                const middleRow = (fromRow + toRow) / 2;
                if (middleRow === otherPos.row) {
                    if (!this.pathfinder.canMove(
                        fromRow, fromCol, otherPos.row, otherPos.col,
                        this.wallManager.getHorizontalWalls(),
                        this.wallManager.getVerticalWalls()
                    )) {
                        return false;
                    }
                    return this.pathfinder.canMove(
                        otherPos.row, otherPos.col, toRow, toCol,
                        this.wallManager.getHorizontalWalls(),
                        this.wallManager.getVerticalWalls()
                    );
                }
            }
            if (rowDiff === 0 && colDiff === 2 && fromRow === otherPos.row) {
                const middleCol = (fromCol + toCol) / 2;
                if (middleCol === otherPos.col) {
                    if (!this.pathfinder.canMove(
                        fromRow, fromCol, otherPos.row, otherPos.col,
                        this.wallManager.getHorizontalWalls(),
                        this.wallManager.getVerticalWalls()
                    )) {
                        return false;
                    }
                    return this.pathfinder.canMove(
                        otherPos.row, otherPos.col, toRow, toCol,
                        this.wallManager.getHorizontalWalls(),
                        this.wallManager.getVerticalWalls()
                    );
                }
            }

            // Saut diagonal si case adjacente à l'adversaire est bloquée
            if (rowDiff === 1 && colDiff === 1) {
                // Vérifier si on peut sauter en diagonale
                const canMoveToOpponent = this.pathfinder.canMove(
                    fromRow, fromCol, otherPos.row, otherPos.col,
                    this.wallManager.getHorizontalWalls(),
                    this.wallManager.getVerticalWalls()
                );
                
                if (!canMoveToOpponent) {
                    // Si on ne peut pas aller directement vers l'adversaire, on peut sauter en diagonale
                    // Vérifier que la case diagonale est accessible
                    const diagonalRow = otherPos.row + (toRow - fromRow);
                    const diagonalCol = otherPos.col + (toCol - fromCol);
                    
                    if (diagonalRow === toRow && diagonalCol === toCol) {
                        // Vérifier qu'il n'y a pas de mur entre l'adversaire et la destination
                        return this.pathfinder.canMove(
                            otherPos.row, otherPos.col, toRow, toCol,
                            this.wallManager.getHorizontalWalls(),
                            this.wallManager.getVerticalWalls()
                        );
                    }
                }
            }
        }

        return false;
    }

    /**
     * Exécute un mouvement
     * @param {number} toRow - Ligne d'arrivée
     * @param {number} toCol - Colonne d'arrivée
     * @returns {Object} - {success: boolean, reason: string, winner: number|null}
     */
    makeMove(toRow, toCol) {
        const currentPos = this.board.getPlayerPosition(this.currentPlayer);
        
        if (!this.isValidMove(currentPos.row, currentPos.col, toRow, toCol)) {
            return { success: false, reason: 'Mouvement invalide', winner: null };
        }

        // Effectuer le mouvement
        this.board.movePlayer(this.currentPlayer, toRow, toCol);

        // Vérifier la victoire
        if (this.board.hasPlayerWon(this.currentPlayer)) {
            return { success: true, reason: '', winner: this.currentPlayer };
        }

        // Vérifier que les deux joueurs peuvent toujours atteindre leur objectif
        if (!this.checkCurrentState()) {
            // Annuler le mouvement
            this.board.movePlayer(this.currentPlayer, currentPos.row, currentPos.col);
            return { success: false, reason: 'Ce mouvement créerait une configuration invalide', winner: null };
        }

        // Changer de joueur
        this.switchPlayer();

        return { success: true, reason: '', winner: null };
    }

    /**
     * Place un mur
     * @param {number} row - Ligne
     * @param {number} col - Colonne
     * @param {string} orientation - 'horizontal' ou 'vertical'
     * @returns {Object} - {success: boolean, reason: string}
     */
    placeWall(row, col, orientation) {
        // Vérifier qu'il reste des murs
        if (this.walls[this.currentPlayer] === 0) {
            return { success: false, reason: 'Vous n\'avez plus de murs' };
        }

        // Vérifier si le mur peut être placé
        const validation = this.wallManager.canPlaceWall(
            row, col, orientation, 
            {
                1: this.board.getPlayerPosition(1),
                2: this.board.getPlayerPosition(2)
            }
        );

        if (!validation.canPlace) {
            return { success: false, reason: validation.reason };
        }

        // Placer le mur
        this.wallManager.placeWall(row, col, orientation, this.currentPlayer);
        this.walls[this.currentPlayer]--;

        // Vérification supplémentaire après placement
        if (!this.checkCurrentState()) {
            // Annuler le placement
            this.wallManager.removeWall(row, col, orientation);
            this.walls[this.currentPlayer]++;
            return { success: false, reason: 'Ce placement créerait une configuration invalide' };
        }

        // Changer de joueur
        this.switchPlayer();

        return { success: true, reason: '' };
    }

    /**
     * Vérifie que les deux joueurs peuvent toujours atteindre leur objectif
     * @returns {boolean} - true si l'état est valide
     */
    checkCurrentState() {
        const players = {
            1: this.board.getPlayerPosition(1),
            2: this.board.getPlayerPosition(2)
        };

        const player1CanReach = this.pathfinder.canReachGoal(
            players[1], 1,
            this.wallManager.getHorizontalWalls(),
            this.wallManager.getVerticalWalls()
        );
        if (!player1CanReach) {
            return false;
        }

        const player2CanReach = this.pathfinder.canReachGoal(
            players[2], 2,
            this.wallManager.getHorizontalWalls(),
            this.wallManager.getVerticalWalls()
        );
        if (!player2CanReach) {
            return false;
        }

        return true;
    }

    /**
     * Change de joueur
     */
    switchPlayer() {
        this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
    }

    /**
     * Réinitialise le jeu
     */
    reset() {
        this.currentPlayer = 1;
        this.walls = {
            1: 10,
            2: 10
        };
        this.board.reset();
        this.wallManager.reset();
    }

    /**
     * Obtient l'état actuel du jeu
     * @returns {Object} - État du jeu
     */
    getState() {
        return {
            currentPlayer: this.currentPlayer,
            players: {
                1: this.board.getPlayerPosition(1),
                2: this.board.getPlayerPosition(2)
            },
            walls: { ...this.walls },
            horizontalWalls: new Map(this.wallManager.getHorizontalWalls()),
            verticalWalls: new Map(this.wallManager.getVerticalWalls())
        };
    }

    /**
     * Calcule la distance d'un joueur à son objectif
     * @param {number} player - Numéro du joueur
     * @returns {number} - Distance minimale
     */
    calculateDistanceToGoal(player) {
        const pos = this.board.getPlayerPosition(player);
        const goalRow = player === 1 ? 8 : 0;
        
        return this.pathfinder.calculateDistance(
            pos.row, pos.col, goalRow,
            this.wallManager.getHorizontalWalls(),
            this.wallManager.getVerticalWalls()
        );
    }
}
