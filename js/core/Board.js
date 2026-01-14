/**
 * Board - Gère le plateau et les positions des joueurs
 */
class Board {
    constructor(boardSize = 9) {
        this.boardSize = boardSize;
        this.players = {
            1: { row: 0, col: 4 },
            2: { row: 8, col: 4 }
        };
    }

    /**
     * Obtient la position d'un joueur
     * @param {number} player - Numéro du joueur (1 ou 2)
     * @returns {Object} - {row, col}
     */
    getPlayerPosition(player) {
        return this.players[player];
    }

    /**
     * Déplace un joueur
     * @param {number} player - Numéro du joueur
     * @param {number} row - Nouvelle ligne
     * @param {number} col - Nouvelle colonne
     */
    movePlayer(player, row, col) {
        this.players[player] = { row, col };
    }

    /**
     * Vérifie si une position est valide
     * @param {number} row - Ligne
     * @param {number} col - Colonne
     * @returns {boolean} - true si valide
     */
    isValidPosition(row, col) {
        return row >= 0 && row < this.boardSize && col >= 0 && col < this.boardSize;
    }

    /**
     * Vérifie si un joueur a atteint son objectif
     * @param {number} player - Numéro du joueur
     * @returns {boolean} - true si le joueur a gagné
     */
    hasPlayerWon(player) {
        const pos = this.players[player];
        const goalRow = player === 1 ? 8 : 0;
        return pos.row === goalRow;
    }

    /**
     * Réinitialise les positions des joueurs
     */
    reset() {
        this.players = {
            1: { row: 0, col: 4 },
            2: { row: 8, col: 4 }
        };
    }

    /**
     * Obtient la taille du plateau
     * @returns {number} - Taille du plateau
     */
    getSize() {
        return this.boardSize;
    }
}
