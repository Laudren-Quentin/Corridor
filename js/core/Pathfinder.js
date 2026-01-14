/**
 * Pathfinder - Gère tous les calculs de chemins et distances
 * Utilise BFS (Breadth-First Search) pour trouver les chemins
 */
class Pathfinder {
    constructor(boardSize) {
        this.boardSize = boardSize;
    }

    /**
     * Vérifie si un joueur peut atteindre son objectif avec les murs donnés
     * @param {Object} playerPos - Position du joueur {row, col}
     * @param {number} player - Numéro du joueur (1 ou 2)
     * @param {Map|Set} hWalls - Murs horizontaux
     * @param {Map|Set} vWalls - Murs verticaux
     * @returns {boolean} - true si le joueur peut atteindre son objectif
     */
    canReachGoal(playerPos, player, hWalls, vWalls) {
        const goalRow = player === 1 ? 8 : 0;
        const visited = new Set();
        const queue = [[playerPos.row, playerPos.col]];
        visited.add(`${playerPos.row}-${playerPos.col}`);

        while (queue.length > 0) {
            const [r, c] = queue.shift();
            
            if (r === goalRow) {
                return true;
            }

            const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];

            for (const [dr, dc] of directions) {
                const nr = r + dr;
                const nc = c + dc;
                const key = `${nr}-${nc}`;

                if (nr < 0 || nr >= this.boardSize || nc < 0 || nc >= this.boardSize) continue;
                if (visited.has(key)) continue;
                if (!this.canMove(r, c, nr, nc, hWalls, vWalls)) continue;

                visited.add(key);
                queue.push([nr, nc]);
            }
        }

        return false;
    }

    /**
     * Vérifie si un mouvement est possible entre deux cases adjacentes
     * @param {number} fromRow - Ligne de départ
     * @param {number} fromCol - Colonne de départ
     * @param {number} toRow - Ligne d'arrivée
     * @param {number} toCol - Colonne d'arrivée
     * @param {Map|Set} hWalls - Murs horizontaux
     * @param {Map|Set} vWalls - Murs verticaux
     * @returns {boolean} - true si le mouvement est possible
     */
    canMove(fromRow, fromCol, toRow, toCol, hWalls, vWalls) {
        const hWallsSet = hWalls instanceof Map ? new Set(hWalls.keys()) : hWalls;
        const vWallsSet = vWalls instanceof Map ? new Set(vWalls.keys()) : vWalls;
        
        const rowDiff = Math.abs(toRow - fromRow);
        const colDiff = Math.abs(toCol - fromCol);
        
        if (rowDiff + colDiff !== 1) {
            return false;
        }

        // Vérifier les murs horizontaux (bloquent les déplacements verticaux)
        if (fromRow !== toRow) {
            const minRow = Math.min(fromRow, toRow);
            const col = fromCol;
            
            for (let wallCol = 0; wallCol < this.boardSize - 1; wallCol++) {
                const wallKey = `${minRow}-${wallCol}-h`;
                if (hWallsSet.has(wallKey)) {
                    if (col >= wallCol && col <= wallCol + 1) {
                        return false;
                    }
                }
            }
        }

        // Vérifier les murs verticaux (bloquent les déplacements horizontaux)
        if (fromCol !== toCol) {
            const minCol = Math.min(fromCol, toCol);
            const row = fromRow;
            
            for (let wallRow = 0; wallRow < this.boardSize - 1; wallRow++) {
                const wallKey = `${wallRow}-${minCol}-v`;
                if (vWallsSet.has(wallKey)) {
                    if (row >= wallRow && row <= wallRow + 1) {
                        return false;
                    }
                }
            }
        }

        return true;
    }

    /**
     * Calcule la distance minimale d'un joueur à son objectif
     * @param {number} fromRow - Ligne de départ
     * @param {number} fromCol - Colonne de départ
     * @param {number} goalRow - Ligne objectif
     * @param {Map|Set} hWalls - Murs horizontaux
     * @param {Map|Set} vWalls - Murs verticaux
     * @returns {number} - Distance minimale (Infinity si inaccessible)
     */
    calculateDistance(fromRow, fromCol, goalRow, hWalls, vWalls) {
        const visited = new Set();
        const queue = [[fromRow, fromCol, 0]];
        visited.add(`${fromRow}-${fromCol}`);
        
        while (queue.length > 0) {
            const [r, c, dist] = queue.shift();
            
            if (r === goalRow) {
                return dist;
            }
            
            const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];
            for (const [dr, dc] of directions) {
                const nr = r + dr;
                const nc = c + dc;
                const key = `${nr}-${nc}`;
                
                if (nr < 0 || nr >= this.boardSize || nc < 0 || nc >= this.boardSize) continue;
                if (visited.has(key)) continue;
                if (!this.canMove(r, c, nr, nc, hWalls, vWalls)) continue;
                
                visited.add(key);
                queue.push([nr, nc, dist + 1]);
            }
        }
        
        return Infinity;
    }

    /**
     * Trouve le chemin optimal d'un joueur à son objectif
     * @param {number} fromRow - Ligne de départ
     * @param {number} fromCol - Colonne de départ
     * @param {number} goalRow - Ligne objectif
     * @param {Map|Set} hWalls - Murs horizontaux
     * @param {Map|Set} vWalls - Murs verticaux
     * @returns {Array} - Chemin optimal [{row, col}, ...]
     */
    findOptimalPath(fromRow, fromCol, goalRow, hWalls, vWalls) {
        const visited = new Set();
        const queue = [[fromRow, fromCol, []]];
        visited.add(`${fromRow}-${fromCol}`);
        
        while (queue.length > 0) {
            const [r, c, path] = queue.shift();
            const newPath = [...path, { row: r, col: c }];
            
            if (r === goalRow) {
                return newPath;
            }
            
            const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];
            for (const [dr, dc] of directions) {
                const nr = r + dr;
                const nc = c + dc;
                const key = `${nr}-${nc}`;
                
                if (nr < 0 || nr >= this.boardSize || nc < 0 || nc >= this.boardSize) continue;
                if (visited.has(key)) continue;
                if (!this.canMove(r, c, nr, nc, hWalls, vWalls)) continue;
                
                visited.add(key);
                queue.push([nr, nc, newPath]);
            }
        }
        
        return [];
    }
}
