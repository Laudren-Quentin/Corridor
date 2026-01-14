/**
 * WallManager - Gère la validation et le placement des murs
 * Contient toute la logique de détection de collisions et chevauchements
 */
class WallManager {
    constructor(boardSize, pathfinder) {
        this.boardSize = boardSize;
        this.pathfinder = pathfinder;
        this.horizontalWalls = new Map();
        this.verticalWalls = new Map();
    }

    /**
     * Vérifie si un mur peut être placé à la position donnée
     * @param {number} row - Ligne
     * @param {number} col - Colonne
     * @param {string} orientation - 'horizontal' ou 'vertical'
     * @param {Object} players - Positions des joueurs {1: {row, col}, 2: {row, col}}
     * @returns {Object} - {canPlace: boolean, reason: string}
     */
    canPlaceWall(row, col, orientation, players) {
        // Vérifier les limites du plateau
        if (row < 0 || row >= this.boardSize || col < 0 || col >= this.boardSize) {
            return { canPlace: false, reason: 'Coordonnées invalides' };
        }

        if (orientation === 'horizontal' && col >= this.boardSize - 1) {
            return { canPlace: false, reason: 'Mur trop proche du bord' };
        }
        if (orientation === 'vertical' && row >= this.boardSize - 1) {
            return { canPlace: false, reason: 'Mur trop proche du bord' };
        }

        const wallKey = `${row}-${col}-${orientation === 'horizontal' ? 'h' : 'v'}`;

        if (orientation === 'horizontal') {
            // Vérifier si un mur existe exactement à cette position
            if (this.horizontalWalls.has(wallKey)) {
                return { canPlace: false, reason: 'Un mur existe déjà ici' };
            }

            // Vérifier les chevauchements avec les murs horizontaux existants
            for (const [existingWallKey] of this.horizontalWalls) {
                const parts = existingWallKey.split('-');
                const hRow = parseInt(parts[0]);
                const hCol = parseInt(parts[1]);

                // Vérifier les extrémités (autorisées)
                const touchesBottom = (hCol === col && hRow + 1 === row);
                const touchesTop = (hCol === col && hRow === row + 1);
                const touchesRightBottom = (hCol + 1 === col && hRow + 1 === row);
                const touchesLeftBottom = (hCol === col + 1 && hRow + 1 === row);
                const touchesRightTop = (hCol + 1 === col && hRow === row + 1);
                const touchesLeftTop = (hCol === col + 1 && hRow === row + 1);
                const touches = touchesBottom || touchesTop || touchesRightBottom || 
                               touchesLeftBottom || touchesRightTop || touchesLeftTop;

                if (touches) {
                    continue;
                }

                // Vérifier si colonnes ET rangées se chevauchent
                const colOverlaps = (hCol === col || hCol === col + 1 || hCol + 1 === col);
                const rowOverlaps = (hRow === row || hRow + 1 === row || hRow === row + 1);

                if (colOverlaps && rowOverlaps) {
                    return { canPlace: false, reason: 'Ce mur chevaucherait un mur horizontal existant' };
                }

                // Vérifier chevauchement partiel
                const colOverlapsPartial = (hCol < col + 1 && hCol + 1 > col);
                const rowOverlapsPartial = (hRow < row + 1 && hRow + 1 > row);
                const reallyOverlaps = colOverlapsPartial && rowOverlapsPartial;

                if (reallyOverlaps) {
                    return { canPlace: false, reason: 'Ce mur chevaucherait un mur horizontal existant' };
                }
            }

            // Vérifier les collisions avec les murs verticaux
            for (const [wallKey] of this.verticalWalls) {
                const parts = wallKey.split('-');
                const vRow = parseInt(parts[0]);
                const vCol = parseInt(parts[1]);

                if (vRow === row && vCol === col) {
                    return { canPlace: false, reason: 'Un mur vertical chevaucherait ce mur horizontal' };
                }
            }
        } else {
            // Vérifier si un mur existe exactement à cette position
            if (this.verticalWalls.has(wallKey)) {
                return { canPlace: false, reason: 'Un mur existe déjà ici' };
            }

            // Vérifier les chevauchements avec les murs verticaux existants
            for (const [existingWallKey] of this.verticalWalls) {
                const parts = existingWallKey.split('-');
                const vRow = parseInt(parts[0]);
                const vCol = parseInt(parts[1]);

                const rowOverlaps = (vRow <= row + 1 && vRow + 1 >= row);
                const colOverlaps = (vCol === col);

                // Vérifier les extrémités (colonnes différentes)
                const touchesLeft = (vCol + 1 === col && vRow === row);
                const touchesRight = (vCol === col + 1 && vRow === row);
                const touchesTopLeft = (vRow + 1 === row && vCol + 1 === col);
                const touchesTopRight = (vRow + 1 === row && vCol === col + 1);
                const touchesBottomLeft = (vRow === row + 1 && vCol + 1 === col);
                const touchesBottomRight = (vRow === row + 1 && vCol === col + 1);

                const isTouchingExtremity = touchesLeft || touchesRight ||
                                           touchesTopLeft || touchesTopRight || 
                                           touchesBottomLeft || touchesBottomRight;

                const reallyOverlaps = rowOverlaps && colOverlaps && !isTouchingExtremity;

                if (reallyOverlaps) {
                    return { canPlace: false, reason: 'Ce mur chevaucherait un mur vertical existant' };
                }
            }

            // Vérifier les collisions avec les murs horizontaux
            for (const [wallKey] of this.horizontalWalls) {
                const parts = wallKey.split('-');
                const hRow = parseInt(parts[0]);
                const hCol = parseInt(parts[1]);

                if (hRow === row && hCol === col) {
                    return { canPlace: false, reason: 'Un mur horizontal chevaucherait ce mur vertical' };
                }
            }
        }

        // Vérifier si le placement bloque complètement un joueur
        if (this.wouldBlockPath(row, col, orientation, players)) {
            return { canPlace: false, reason: 'Ce mur bloquerait complètement un joueur' };
        }

        return { canPlace: true, reason: '' };
    }

    /**
     * Vérifie si placer un mur bloquerait un joueur
     * @param {number} row - Ligne
     * @param {number} col - Colonne
     * @param {string} orientation - 'horizontal' ou 'vertical'
     * @param {Object} players - Positions des joueurs
     * @returns {boolean} - true si un joueur serait bloqué
     */
    wouldBlockPath(row, col, orientation, players) {
        const testHWalls = orientation === 'horizontal' 
            ? new Map([...this.horizontalWalls, [`${row}-${col}-h`, 1]])
            : new Map([...this.horizontalWalls]);
        
        const testVWalls = orientation === 'vertical'
            ? new Map([...this.verticalWalls, [`${row}-${col}-v`, 1]])
            : new Map([...this.verticalWalls]);

        // Vérifier pour le joueur 1
        const player1CanReach = this.pathfinder.canReachGoal(players[1], 1, testHWalls, testVWalls);
        if (!player1CanReach) {
            return true;
        }

        // Vérifier pour le joueur 2
        const player2CanReach = this.pathfinder.canReachGoal(players[2], 2, testHWalls, testVWalls);
        if (!player2CanReach) {
            return true;
        }

        return false;
    }

    /**
     * Place un mur
     * @param {number} row - Ligne
     * @param {number} col - Colonne
     * @param {string} orientation - 'horizontal' ou 'vertical'
     * @param {number} player - Numéro du joueur
     */
    placeWall(row, col, orientation, player) {
        const wallKey = `${row}-${col}-${orientation === 'horizontal' ? 'h' : 'v'}`;
        
        if (orientation === 'horizontal') {
            this.horizontalWalls.set(wallKey, player);
        } else {
            this.verticalWalls.set(wallKey, player);
        }
    }

    /**
     * Retire un mur
     * @param {number} row - Ligne
     * @param {number} col - Colonne
     * @param {string} orientation - 'horizontal' ou 'vertical'
     */
    removeWall(row, col, orientation) {
        const wallKey = `${row}-${col}-${orientation === 'horizontal' ? 'h' : 'v'}`;
        
        if (orientation === 'horizontal') {
            this.horizontalWalls.delete(wallKey);
        } else {
            this.verticalWalls.delete(wallKey);
        }
    }

    /**
     * Réinitialise tous les murs
     */
    reset() {
        this.horizontalWalls.clear();
        this.verticalWalls.clear();
    }

    /**
     * Obtient les murs horizontaux
     * @returns {Map} - Map des murs horizontaux
     */
    getHorizontalWalls() {
        return this.horizontalWalls;
    }

    /**
     * Obtient les murs verticaux
     * @returns {Map} - Map des murs verticaux
     */
    getVerticalWalls() {
        return this.verticalWalls;
    }
}
