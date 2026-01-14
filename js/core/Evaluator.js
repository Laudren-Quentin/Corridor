/**
 * Evaluator - Calcule l'évaluation de la position (probabilité de victoire)
 * Prend en compte : distance, murs, robustesse, capacité de blocage, etc.
 */
class Evaluator {
    constructor(gameEngine) {
        this.gameEngine = gameEngine;
    }

    /**
     * Calcule l'évaluation complète de la position
     * @returns {Object} - {percent1, percent2, distance1, distance2, walls1, walls2, details}
     */
    calculateEvaluation() {
        const distance1 = this.gameEngine.calculateDistanceToGoal(1);
        const distance2 = this.gameEngine.calculateDistanceToGoal(2);
        const state = this.gameEngine.getState();
        const walls1 = state.walls[1];
        const walls2 = state.walls[2];
        
        // Si un joueur ne peut pas atteindre son objectif, l'autre gagne
        if (distance1 === Infinity && distance2 === Infinity) {
            return { 
                percent1: 50, 
                percent2: 50, 
                distance1: '∞', 
                distance2: '∞', 
                walls1, 
                walls2,
                details: { reason: 'Les deux joueurs sont bloqués' }
            };
        }
        if (distance1 === Infinity) {
            return { 
                percent1: 5, 
                percent2: 95, 
                distance1: '∞', 
                distance2: distance2, 
                walls1, 
                walls2,
                details: { reason: 'Joueur 1 bloqué' }
            };
        }
        if (distance2 === Infinity) {
            return { 
                percent1: 95, 
                percent2: 5, 
                distance1: distance1, 
                distance2: '∞', 
                walls1, 
                walls2,
                details: { reason: 'Joueur 2 bloqué' }
            };
        }
        
        // Calculer les scores pour chaque joueur
        const score1 = this.calculatePlayerScore(1, distance1, walls1, distance2, walls2);
        const score2 = this.calculatePlayerScore(2, distance2, walls2, distance1, walls1);
        
        // Calculer les pourcentages
        const totalScore = score1 + score2;
        let percent1 = 50;
        let percent2 = 50;
        
        if (totalScore > 0) {
            percent1 = Math.round((score1 / totalScore) * 100);
            percent2 = 100 - percent1;
        } else {
            // Si les scores sont égaux, utiliser la distance comme tie-breaker
            if (distance1 < distance2) {
                percent1 = 55;
                percent2 = 45;
            } else if (distance2 < distance1) {
                percent1 = 45;
                percent2 = 55;
            }
        }
        
        // Ajustement final pour les cas extrêmes
        const distanceDiff = distance2 - distance1;
        if (Math.abs(distanceDiff) >= 3) {
            const extremeAdvantage = Math.min(25, Math.abs(distanceDiff) * 6);
            if (distanceDiff > 0) {
                percent1 = Math.min(98, percent1 + extremeAdvantage);
                percent2 = 100 - percent1;
            } else {
                percent2 = Math.min(98, percent2 + extremeAdvantage);
                percent1 = 100 - percent2;
            }
        }
        
        // Limiter les valeurs extrêmes (minimum 2%, maximum 98%)
        percent1 = Math.max(2, Math.min(98, percent1));
        percent2 = 100 - percent1;
        
        // Calculer les détails pour l'affichage
        const details = this.calculateDetails(1, distance1, walls1, distance2, walls2, score1, score2);
        
        return {
            percent1,
            percent2,
            distance1: distance1 === Infinity ? '∞' : distance1,
            distance2: distance2 === Infinity ? '∞' : distance2,
            walls1,
            walls2,
            details
        };
    }

    /**
     * Calcule le score d'un joueur
     * @param {number} player - Numéro du joueur
     * @param {number} distance - Distance du joueur à son objectif
     * @param {number} walls - Nombre de murs restants
     * @param {number} opponentDistance - Distance de l'adversaire
     * @param {number} opponentWalls - Murs restants de l'adversaire
     * @returns {number} - Score du joueur
     */
    calculatePlayerScore(player, distance, walls, opponentDistance, opponentWalls) {
        const maxDistance = 8;
        
        // 1. SCORE DE DISTANCE (facteur principal) - Exponentiel
        const distanceScore = Math.pow(maxDistance - distance + 1, 2.5) * 8;
        
        // 2. BONUS DE PROXIMITÉ (facteur critique)
        let proximityBonus = 0;
        if (distance <= 1) {
            proximityBonus = 200; // Énorme bonus si à 1 case
        } else if (distance <= 2) {
            proximityBonus = 100;
        } else if (distance <= 3) {
            proximityBonus = 50;
        } else if (distance <= 4) {
            proximityBonus = 25;
        } else if (distance <= 5) {
            proximityBonus = 10;
        }
        
        // 3. ROBUSTESSE (nombre de chemins alternatifs)
        const robustness = this.countAlternativePaths(player);
        const robustnessBonus = Math.min(robustness, 5) * 8;
        
        // 4. CAPACITÉ DE BLOQUER L'ADVERSAIRE
        const blockingPotential = this.estimateBlockingPotential(player);
        const blockingBonus = blockingPotential * 2;
        
        // 5. VALEUR DES MURS (ajustée selon la situation)
        // Si proche de la victoire, les murs sont moins utiles
        const wallsValue = distance <= 2 ? walls * 0.8 : walls * 1.8;
        const wallsBonus = wallsValue;
        
        // 6. AVANTAGE EN MURS (si on a plus de murs que l'adversaire)
        const wallsDiff = walls - opponentWalls;
        const wallsAdvantageMultiplier = Math.max(1, (distance + opponentDistance) / 4);
        const wallsAdvantage = wallsDiff > 0 ? wallsDiff * 4 * wallsAdvantageMultiplier : 0;
        
        // 7. AVANTAGE DE DISTANCE RELATIVE
        // Si on est significativement plus proche que l'adversaire
        const distanceDiff = opponentDistance - distance;
        let distanceAdvantage = 0;
        if (distanceDiff > 0) {
            // On est plus proche
            if (Math.abs(distanceDiff) >= 3) {
                distanceAdvantage = 50;
            } else if (Math.abs(distanceDiff) >= 2) {
                distanceAdvantage = 30;
            } else if (Math.abs(distanceDiff) >= 1) {
                distanceAdvantage = 15;
            }
        }
        
        // 8. PÉNALITÉ SI L'ADVERSAIRE EST TRÈS PROCHE
        let opponentProximityPenalty = 0;
        if (opponentDistance <= 1) {
            opponentProximityPenalty = -30; // L'adversaire est très proche
        } else if (opponentDistance <= 2) {
            opponentProximityPenalty = -15;
        } else if (opponentDistance <= 3) {
            opponentProximityPenalty = -5;
        }
        
        // Score total
        return distanceScore + proximityBonus + robustnessBonus + blockingBonus + 
               wallsBonus + wallsAdvantage + distanceAdvantage + opponentProximityPenalty;
    }

    /**
     * Compte le nombre de chemins alternatifs vers l'objectif
     * @param {number} player - Numéro du joueur
     * @returns {number} - Nombre de chemins (limité à 5)
     */
    countAlternativePaths(player) {
        const pos = this.gameEngine.board.getPlayerPosition(player);
        const goalRow = player === 1 ? 8 : 0;
        const directionToGoal = goalRow > pos.row ? 1 : -1;
        
        let pathCount = 0;
        const directions = [
            [directionToGoal, 0], // Vers l'objectif
            [0, 1],               // Droite
            [0, -1]              // Gauche
        ];
        
        const hWalls = this.gameEngine.wallManager.getHorizontalWalls();
        const vWalls = this.gameEngine.wallManager.getVerticalWalls();
        
        for (const [dr, dc] of directions) {
            const nr = pos.row + dr;
            const nc = pos.col + dc;
            
            const boardSize = this.gameEngine.board.getSize();
            if (nr >= 0 && nr < boardSize && 
                nc >= 0 && nc < boardSize) {
                if (this.gameEngine.pathfinder.canMove(
                    pos.row, pos.col, nr, nc, hWalls, vWalls)) {
                    pathCount++;
                }
            }
        }
        
        // Bonus si on peut avancer directement vers l'objectif
        const canMoveForward = pathCount > 0 && directions[0][0] === directionToGoal;
        return Math.min(pathCount + (canMoveForward ? 1 : 0), 5);
    }

    /**
     * Estime la capacité de bloquer l'adversaire avec les murs restants
     * @param {number} player - Numéro du joueur
     * @returns {number} - Score de capacité de blocage (0-10)
     */
    estimateBlockingPotential(player) {
        const state = this.gameEngine.getState();
        const walls = state.walls[player];
        const opponent = player === 1 ? 2 : 1;
        const opponentPos = this.gameEngine.board.getPlayerPosition(opponent);
        const opponentGoalRow = opponent === 1 ? 8 : 0;
        const opponentDistance = this.gameEngine.calculateDistanceToGoal(opponent);
        
        // Plus on a de murs, plus on peut bloquer
        // Plus l'adversaire est proche, plus c'est urgent de bloquer
        let potential = walls * 0.5; // Base : 0.5 par mur
        
        // Bonus si l'adversaire est proche
        if (opponentDistance <= 2) {
            potential += 3;
        } else if (opponentDistance <= 4) {
            potential += 1.5;
        }
        
        // Bonus si on a beaucoup plus de murs que l'adversaire
        const wallsDiff = walls - state.walls[opponent];
        if (wallsDiff >= 3) {
            potential += 2;
        } else if (wallsDiff >= 1) {
            potential += 1;
        }
        
        return Math.min(potential, 10); // Limiter à 10
    }

    /**
     * Calcule les détails de l'évaluation pour l'affichage
     * @param {number} player - Numéro du joueur de référence
     * @param {number} distance1 - Distance du joueur 1
     * @param {number} walls1 - Murs du joueur 1
     * @param {number} distance2 - Distance du joueur 2
     * @param {number} walls2 - Murs du joueur 2
     * @param {number} score1 - Score du joueur 1
     * @param {number} score2 - Score du joueur 2
     * @returns {Object} - Détails de l'évaluation
     */
    calculateDetails(player, distance1, walls1, distance2, walls2, score1, score2) {
        const distanceDiff = distance2 - distance1;
        const wallsDiff = walls1 - walls2;
        
        let advantage = '';
        if (Math.abs(distanceDiff) >= 3) {
            advantage = distanceDiff > 0 ? 'J1 a un avantage écrasant' : 'J2 a un avantage écrasant';
        } else if (Math.abs(distanceDiff) >= 2) {
            advantage = distanceDiff > 0 ? 'J1 a un avantage significatif' : 'J2 a un avantage significatif';
        } else if (Math.abs(distanceDiff) >= 1) {
            advantage = distanceDiff > 0 ? 'J1 a un léger avantage' : 'J2 a un léger avantage';
        } else {
            advantage = 'Position équilibrée';
        }
        
        if (wallsDiff !== 0) {
            advantage += wallsDiff > 0 ? ' (J1 a plus de murs)' : ' (J2 a plus de murs)';
        }
        
        return {
            advantage,
            distanceDiff: distanceDiff > 0 ? `+${distanceDiff}` : `${distanceDiff}`,
            wallsDiff: wallsDiff > 0 ? `+${wallsDiff}` : `${wallsDiff}`,
            score1: Math.round(score1),
            score2: Math.round(score2)
        };
    }
}
