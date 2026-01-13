// Classe Bot - Gère toute la logique de l'intelligence artificielle
class Bot {
    constructor(game) {
        this.game = game; // Référence au jeu pour accéder aux méthodes nécessaires
        this.thinking = false;
        this.difficulty = 'normal'; // 'normal' ou 'pro'
    }

    // Fonction principale du bot
    play() {
        // Déterminer si c'est le tour de ce bot
        const isMyTurn = (this.game.botMode === true && this.game.currentPlayer === 2) ||
                         (this.game.botMode === 'both' && 
                          ((this === this.game.bot && this.game.currentPlayer === 1) ||
                           (this === this.game.bot2 && this.game.currentPlayer === 2)));
        
        if (this.thinking || !isMyTurn) return;
        
        this.thinking = true;
        this.game.showMessage('🤖 Le bot réfléchit...', '');
        
        // Attendre un peu pour l'effet visuel
        setTimeout(() => {
            try {
                console.log('🤖 Bot: Début de la réflexion...');
                const action = this.chooseAction();
                
                if (!action) {
                    console.error('Bot: Aucune action trouvée');
                    this.thinking = false;
                    this.game.showMessage('❌ Le bot ne peut pas jouer !', 'error');
                    return;
                }
                
                console.log(`🤖 Bot: Action choisie - Type: ${action.type}`, action);
                
                if (action.type === 'move') {
                    // Vérifier que le mouvement est valide avant de l'exécuter
                    // Déterminer quelle position de bot utiliser
                    const botPlayer = (this === this.game.bot) ? 1 : 2;
                    const botPos = this.game.players[botPlayer];
                    if (this.game.isValidMove(botPos.row, botPos.col, action.row, action.col)) {
                        this.move(action.row, action.col);
                    } else {
                        console.error('Bot: Mouvement invalide, recherche d\'un autre mouvement...');
                        // Essayer de trouver un mouvement de secours
                        const fallbackMove = this.findBestMove();
                        if (fallbackMove && this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                            this.move(fallbackMove.row, fallbackMove.col);
                        } else {
                            this.thinking = false;
                            this.game.showMessage('❌ Le bot ne peut pas se déplacer !', 'error');
                        }
                    }
                } else if (action.type === 'wall') {
                    const botPlayer = (this === this.game.bot) ? 1 : 2;
                    // Vérifier que le placement est valide avant de l'exécuter
                    if (this.game.walls[botPlayer] > 0 && 
                        action.row >= 0 && action.row < this.game.boardSize - 1 &&
                        action.col >= 0 && action.col < this.game.boardSize - 1 &&
                        !this.game.wouldBlockPath(action.row, action.col, action.orientation)) {
                        this.placeWall(action.row, action.col, action.orientation);
                    } else {
                        console.error('Bot: Placement de mur invalide, recherche d\'un autre placement...');
                        // Essayer de trouver un placement de secours
                        const fallbackWall = this.findStrategicWall();
                        if (fallbackWall && !this.game.wouldBlockPath(fallbackWall.row, fallbackWall.col, fallbackWall.orientation)) {
                            this.placeWall(fallbackWall.row, fallbackWall.col, fallbackWall.orientation);
                        } else {
                            // Si aucun mur ne peut être placé, faire un mouvement à la place
                            const fallbackMove = this.findBestMove();
                            if (fallbackMove) {
                                this.move(fallbackMove.row, fallbackMove.col);
                            } else {
                                this.thinking = false;
                                this.game.showMessage('❌ Le bot ne peut pas jouer !', 'error');
                            }
                        }
                    }
                } else {
                    // Action inconnue
                    console.error('Bot: Type d\'action inconnu:', action.type);
                    this.thinking = false;
                    this.game.showMessage('❌ Erreur du bot !', 'error');
                }
            } catch (error) {
                console.error('Bot: Erreur lors du choix de l\'action:', error);
                this.thinking = false;
                this.game.showMessage('❌ Erreur du bot !', 'error');
            }
        }, 1000);
    }
    
    // Le bot choisit son action (déplacer ou placer un mur)
    chooseAction() {
        // Déterminer quel joueur est ce bot
        const botPlayer = (this === this.game.bot) ? 1 : 2;
        const botPos = this.game.players[botPlayer];
        const opponentPlayer = botPlayer === 1 ? 2 : 1;
        const humanPos = this.game.players[opponentPlayer];
        const goalRow = botPlayer === 1 ? 8 : 0; // Le bot 1 doit atteindre la ligne 8, le bot 2 la ligne 0
        const opponentGoalRow = botPlayer === 1 ? 0 : 8;
        
        console.log(`🤖 Bot: Position actuelle - Bot: (${botPos.row}, ${botPos.col}), Humain: (${humanPos.row}, ${humanPos.col})`);
        
        // Calculer la distance actuelle du bot à son objectif
        const currentDistance = this.calculateDistance(botPos.row, botPos.col, goalRow);
        
        // Calculer la distance de l'adversaire à son objectif
        const humanDistance = this.calculateDistance(humanPos.row, humanPos.col, opponentGoalRow);
        
        const opponentWallsRemaining = this.game.walls[opponentPlayer];
        console.log(`🤖 Bot ${botPlayer}: Distances - Bot vers objectif: ${currentDistance}, Adversaire vers objectif: ${humanDistance}`);
        console.log(`🤖 Bot ${botPlayer}: Murs restants - Bot: ${this.game.walls[botPlayer]}, Adversaire: ${opponentWallsRemaining}`);
        
        // Si le bot est très proche de la victoire, prioriser le mouvement
        // MAIS si l'adversaire a beaucoup de murs, être encore plus agressif
        if (currentDistance <= 2) {
            if (opponentWallsRemaining >= 5) {
                console.log(`🤖 Bot: ⚠️ Proche de la victoire MAIS adversaire a ${opponentWallsRemaining} murs - URGENCE MAXIMALE !`);
            } else {
                console.log('🤖 Bot: Proche de la victoire, priorité au mouvement');
            }
            const bestMove = this.findBestMove();
            if (bestMove) {
                console.log(`🤖 Bot: Meilleur mouvement trouvé: (${bestMove.row}, ${bestMove.col})`);
                return { type: 'move', ...bestMove };
            }
        }
        
        // Si l'adversaire est proche de la victoire, essayer de le bloquer avec un mur
        // D'autant plus si l'adversaire a beaucoup de murs (il peut nous bloquer facilement)
        if (humanDistance <= 3 && this.game.walls[botPlayer] > 0) {
            if (opponentWallsRemaining >= 5) {
                console.log(`🤖 Bot: ⚠️ Adversaire proche de la victoire (distance: ${humanDistance}) ET a ${opponentWallsRemaining} murs - URGENCE DE BLOQUER !`);
            } else {
                console.log(`🤖 Bot: Adversaire proche de la victoire (distance: ${humanDistance}), recherche d'un mur bloquant`);
            }
            const blockingWall = this.findBlockingWall();
            if (blockingWall) {
                console.log(`🤖 Bot: Mur bloquant trouvé: (${blockingWall.row}, ${blockingWall.col}) ${blockingWall.orientation}`);
                return { type: 'wall', ...blockingWall };
            }
        }
        
        // Mode PRO : Toujours choisir l'action optimale (avec variabilité intelligente)
        if (this.difficulty === 'pro') {
            console.log('🤖 Bot [PRO]: Analyse optimale de TOUTES les actions possibles...');
            
            const allActions = [];
            let bestScore = -Infinity;
            
            // PRIORISER LES MOUVEMENTS : Évaluer d'abord les mouvements
            const botPos = this.game.players[botPlayer];
            const goalRow = botPlayer === 1 ? 8 : 0;
            const currentDistance = this.calculateDistance(botPos.row, botPos.col, goalRow);
            
            // Si très proche de la victoire (≤ 3 cases), prioriser fortement les mouvements
            const isCloseToVictory = currentDistance <= 3;
            
            for (let row = 0; row < this.game.boardSize; row++) {
                for (let col = 0; col < this.game.boardSize; col++) {
                    if (this.game.isValidMove(botPos.row, botPos.col, row, col)) {
                        let moveScore = this.evaluateMove({ row, col });
                        
                        // BONUS si proche de la victoire : prioriser encore plus les mouvements
                        if (isCloseToVictory) {
                            moveScore += 40; // Bonus supplémentaire pour les mouvements
                        }
                        
                        allActions.push({ type: 'move', row, col, score: moveScore });
                        if (moveScore > bestScore) {
                            bestScore = moveScore;
                        }
                    }
                }
            }
            
            // Évaluer les murs (seulement si on a encore des murs ET qu'on n'est pas très proche)
            if (this.game.walls[botPlayer] > 0) {
                const allWalls = this.findAllPossibleWalls();
                
                for (const wall of allWalls) {
                    // Évaluer comme mur bloquant (priorité)
                    let blockingScore = this.evaluateBlockingWall(wall);
                    
                    // PÉNALITÉ si on est proche de la victoire : économiser les murs
                    if (isCloseToVictory) {
                        blockingScore -= 30; // Pénalité pour poser des murs quand on est proche
                    }
                    
                    // PÉNALITÉ si on est loin de la victoire : prioriser les mouvements
                    if (currentDistance > 5) {
                        blockingScore -= 20; // Pénalité pour poser des murs trop tôt
                    }
                    
                    allActions.push({ type: 'wall', ...wall, score: blockingScore });
                    if (blockingScore > bestScore) {
                        bestScore = blockingScore;
                    }
                    
                    // Évaluer comme mur stratégique (seulement si pas déjà évalué comme bloquant)
                    let strategicScore = this.evaluateStrategicWall(wall);
                    
                    // PÉNALITÉ encore plus forte pour les murs stratégiques si proche de la victoire
                    if (isCloseToVictory) {
                        strategicScore -= 40; // Pénalité plus forte
                    }
                    
                    // PÉNALITÉ si loin de la victoire
                    if (currentDistance > 5) {
                        strategicScore -= 25;
                    }
                    
                    allActions.push({ type: 'wall', ...wall, score: strategicScore });
                    if (strategicScore > bestScore) {
                        bestScore = strategicScore;
                    }
                }
            }
            
            if (allActions.length === 0) {
                console.warn('🤖 Bot [PRO]: Aucune action possible !');
                return null;
            }
            
            // VARIABILITÉ INTELLIGENTE : Choisir aléatoirement parmi les meilleures actions
            // (celles qui sont à moins de 5% du meilleur score, ou les 3 meilleures)
            let chosenAction = null;
            
            if (bestScore === -Infinity || allActions.length === 0) {
                console.warn('🤖 Bot [PRO]: Aucune action valide trouvée !');
                return null;
            }
            
            const threshold = bestScore * 0.95; // 95% du meilleur score
            const topActions = allActions.filter(action => action.score >= threshold);
            
            // Si plusieurs actions excellentes, prendre les meilleures (top 3 ou toutes celles > 95%)
            let excellentActions = [];
            if (topActions.length > 0) {
                excellentActions = topActions
                    .sort((a, b) => b.score - a.score)
                    .slice(0, Math.max(3, Math.min(topActions.length, 5)));
            }
            
            // Si pas d'actions excellentes, prendre au moins les meilleures actions disponibles
            if (excellentActions.length === 0) {
                console.log('🤖 Bot [PRO]: Aucune action excellente, prise des meilleures actions disponibles');
                excellentActions = allActions
                    .sort((a, b) => b.score - a.score)
                    .slice(0, Math.min(3, allActions.length));
            }
            
            // Choisir aléatoirement parmi les excellentes actions
            if (excellentActions.length > 0) {
                chosenAction = excellentActions[Math.floor(Math.random() * excellentActions.length)];
            }
            
            if (!chosenAction) {
                console.error('🤖 Bot [PRO]: Impossible de choisir une action !');
                return null;
            }
            
            console.log(`🤖 Bot [PRO]: ${allActions.length} action(s) évaluée(s), meilleur score: ${bestScore.toFixed(2)}`);
            console.log(`🤖 Bot [PRO]: ${excellentActions.length} action(s) excellente(s) trouvée(s), choix aléatoire parmi elles`);
            console.log(`🤖 Bot [PRO]: Action choisie: ${chosenAction.type} (${chosenAction.row}, ${chosenAction.col}) score: ${chosenAction.score.toFixed(2)}`);
            
            return { 
                type: chosenAction.type, 
                row: chosenAction.row, 
                col: chosenAction.col, 
                orientation: chosenAction.orientation 
            };
        } else {
            // Mode NORMAL : Choix aléatoire (70% mouvement, 30% mur)
            const randomChoice = Math.random();
            console.log(`🤖 Bot [NORMAL]: Choix aléatoire: ${randomChoice < 0.7 ? 'Mouvement (70%)' : 'Mur (30%)'}`);
            
            if (randomChoice < 0.7 || this.game.walls[botPlayer] === 0) {
                const bestMove = this.findBestMove();
                if (bestMove) {
                    console.log(`🤖 Bot: Meilleur mouvement trouvé: (${bestMove.row}, ${bestMove.col})`);
                    return { type: 'move', ...bestMove };
                }
            }
            
            // Essayer de placer un mur stratégique
            if (this.game.walls[botPlayer] > 0) {
                console.log('🤖 Bot: Recherche d\'un mur stratégique');
                const strategicWall = this.findStrategicWall();
                if (strategicWall) {
                    console.log(`🤖 Bot: Mur stratégique trouvé: (${strategicWall.row}, ${strategicWall.col}) ${strategicWall.orientation}`);
                    return { type: 'wall', ...strategicWall };
                }
            }
        }
        
        // Par défaut, faire le meilleur mouvement
        console.log('🤖 Bot: Par défaut, recherche du meilleur mouvement');
        const bestMove = this.findBestMove();
        if (bestMove) {
            console.log(`🤖 Bot: Meilleur mouvement trouvé: (${bestMove.row}, ${bestMove.col})`);
            return { type: 'move', ...bestMove };
        }
        
        // Si aucun mouvement n'est possible, passer le tour (ne devrait jamais arriver)
        console.warn('🤖 Bot: Aucun mouvement trouvé, reste sur place');
        return { type: 'move', row: botPos.row, col: botPos.col };
    }
    
    // Trouve le meilleur mouvement pour le bot
    findBestMove() {
        const botPlayer = (this === this.game.bot) ? 1 : 2;
        const botPos = this.game.players[botPlayer];
        const goalRow = botPlayer === 1 ? 8 : 0;
        let bestMove = null;
        let bestDistance = Infinity;
        const validMoves = [];
        
        // Parcourir toutes les cases valides
        for (let row = 0; row < this.game.boardSize; row++) {
            for (let col = 0; col < this.game.boardSize; col++) {
                if (this.game.isValidMove(botPos.row, botPos.col, row, col)) {
                    const distance = this.calculateDistance(row, col, goalRow);
                    validMoves.push({ row, col, distance });
                    if (distance < bestDistance) {
                        bestDistance = distance;
                        bestMove = { row, col };
                    }
                }
            }
        }
        
        console.log(`🤖 Bot: Mouvements valides trouvés: ${validMoves.length}`, validMoves);
        if (bestMove) {
            console.log(`🤖 Bot: Meilleur mouvement: (${bestMove.row}, ${bestMove.col}) avec distance ${bestDistance}`);
        }
        
        return bestMove;
    }
    
    // Calcule la distance minimale vers l'objectif (BFS)
    calculateDistance(fromRow, fromCol, goalRow) {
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
                
                if (nr < 0 || nr >= this.game.boardSize || nc < 0 || nc >= this.game.boardSize) continue;
                if (visited.has(key)) continue;
                if (!this.game.canMove(r, c, nr, nc, this.game.horizontalWalls, this.game.verticalWalls)) continue;
                
                visited.add(key);
                queue.push([nr, nc, dist + 1]);
            }
        }
        
        return Infinity; // Pas de chemin trouvé
    }
    
    // Trouve un mur qui bloque l'adversaire
    findBlockingWall() {
        const botPlayer = (this === this.game.bot) ? 1 : 2;
        const opponentPlayer = botPlayer === 1 ? 2 : 1;
        const humanPos = this.game.players[opponentPlayer];
        const goalRow = opponentPlayer === 1 ? 8 : 0;
        const blockingWalls = [];
        
        console.log('🤖 Bot: Recherche d\'un mur bloquant pour l\'humain...');
        
        // Chercher un mur qui bloque un chemin direct vers l'objectif
        for (let row = 0; row < this.game.boardSize - 1; row++) {
            for (let col = 0; col < this.game.boardSize - 1; col++) {
                // Essayer un mur horizontal
                if (!this.game.wouldBlockPath(row, col, 'horizontal')) {
                    const wallKey = `${row}-${col}-h`;
                    // Vérifier qu'il n'y a pas déjà un mur à cette position
                    if (!this.game.horizontalWalls.has(wallKey)) {
                        // Les murs horizontaux adjacents se touchent aux extrémités mais ne se chevauchent pas
                        // Donc on n'a pas besoin de vérifier les chevauchements pour les murs adjacents
                        {
                            // Vérifier qu'il n'y a pas de mur vertical qui traverse ce mur horizontal
                            // Les extrémités (row, col) et (row, col+1) sont autorisées
                            // Mais les traversements (row-1, col), (row+1, col), etc. sont interdits
                            let canPlace = true;
                            if (row > 0 && this.game.verticalWalls.has(`${row - 1}-${col}-v`)) canPlace = false;
                            if (row < this.game.boardSize - 1 && this.game.verticalWalls.has(`${row + 1}-${col}-v`)) canPlace = false;
                            if (row > 0 && this.game.verticalWalls.has(`${row - 1}-${col + 1}-v`)) canPlace = false;
                            if (row < this.game.boardSize - 1 && this.game.verticalWalls.has(`${row + 1}-${col + 1}-v`)) canPlace = false;
                            if (canPlace) {
                                // Vérifier si ce mur ralentit l'humain
                                const botPlayer = (this === this.game.bot) ? 1 : 2;
                                const testHWalls = new Map([...this.game.horizontalWalls, [`${row}-${col}-h`, botPlayer]]);
                                const newDistance = this.calculateDistanceWithWalls(humanPos.row, humanPos.col, goalRow, testHWalls, this.game.verticalWalls);
                                const oldDistance = this.calculateDistance(humanPos.row, humanPos.col, goalRow);
                                
                                if (newDistance > oldDistance && newDistance !== Infinity) {
                                    blockingWalls.push({ row, col, orientation: 'horizontal', impact: newDistance - oldDistance });
                                }
                            }
                        }
                    }
                }
                
                // Essayer un mur vertical
                if (!this.game.wouldBlockPath(row, col, 'vertical')) {
                    const wallKey = `${row}-${col}-v`;
                    // Vérifier qu'il n'y a pas déjà un mur à cette position
                    if (!this.game.verticalWalls.has(wallKey)) {
                        // Les murs verticaux adjacents se touchent aux extrémités mais ne se chevauchent pas
                        // Donc on n'a pas besoin de vérifier les chevauchements pour les murs adjacents
                        {
                            // Vérifier qu'il n'y a pas de mur horizontal qui traverse ce mur vertical
                            // Les extrémités (row, col) et (row+1, col) sont autorisées
                            // Mais les traversements (row, col-1), (row, col+1), etc. sont interdits
                            let canPlace = true;
                            if (col > 0 && this.game.horizontalWalls.has(`${row}-${col - 1}-h`)) canPlace = false;
                            if (col < this.game.boardSize - 1 && this.game.horizontalWalls.has(`${row}-${col + 1}-h`)) canPlace = false;
                            if (col > 0 && this.game.horizontalWalls.has(`${row + 1}-${col - 1}-h`)) canPlace = false;
                            if (col < this.game.boardSize - 1 && this.game.horizontalWalls.has(`${row + 1}-${col + 1}-h`)) canPlace = false;
                            if (canPlace) {
                                const botPlayer = (this === this.game.bot) ? 1 : 2;
                                const testVWalls = new Map([...this.game.verticalWalls, [`${row}-${col}-v`, botPlayer]]);
                                const newDistance = this.calculateDistanceWithWalls(humanPos.row, humanPos.col, goalRow, this.game.horizontalWalls, testVWalls);
                                const oldDistance = this.calculateDistance(humanPos.row, humanPos.col, goalRow);
                                
                                if (newDistance > oldDistance && newDistance !== Infinity) {
                                    blockingWalls.push({ row, col, orientation: 'vertical', impact: newDistance - oldDistance });
                                }
                            }
                        }
                    }
                }
            }
        }
        
        if (blockingWalls.length > 0) {
            // Choisir le mur avec le plus grand impact
            const bestWall = blockingWalls.reduce((best, wall) => wall.impact > best.impact ? wall : best);
            console.log(`🤖 Bot: ${blockingWalls.length} mur(s) bloquant(s) trouvé(s)`, blockingWalls);
            console.log(`🤖 Bot: Meilleur mur bloquant: (${bestWall.row}, ${bestWall.col}) ${bestWall.orientation} - Impact: +${bestWall.impact} cases`);
            return { row: bestWall.row, col: bestWall.col, orientation: bestWall.orientation };
        }
        
        console.log('🤖 Bot: Aucun mur bloquant trouvé');
        return null;
    }
    
    // Calcule la distance avec des murs spécifiques
    calculateDistanceWithWalls(fromRow, fromCol, goalRow, hWalls, vWalls) {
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
                
                if (nr < 0 || nr >= this.game.boardSize || nc < 0 || nc >= this.game.boardSize) continue;
                if (visited.has(key)) continue;
                if (!this.game.canMove(r, c, nr, nc, hWalls, vWalls)) continue;
                
                visited.add(key);
                queue.push([nr, nc, dist + 1]);
            }
        }
        
        return Infinity;
    }
    
    // Trouve TOUS les murs possibles (pour le mode PRO)
    findAllPossibleWalls() {
        const possibleWalls = [];
        
        for (let row = 0; row < this.game.boardSize - 1; row++) {
            for (let col = 0; col < this.game.boardSize - 1; col++) {
                // Essayer un mur horizontal
                if (!this.game.wouldBlockPath(row, col, 'horizontal')) {
                    const wallKey = `${row}-${col}-h`;
                    // Vérifier qu'il n'y a pas déjà un mur à cette position
                    if (!this.game.horizontalWalls.has(wallKey)) {
                        // Les murs horizontaux adjacents se touchent aux extrémités mais ne se chevauchent pas
                        // Donc on n'a pas besoin de vérifier les chevauchements pour les murs adjacents
                        {
                            // Vérifier qu'il n'y a pas de mur vertical qui traverse ce mur horizontal
                            // Les extrémités (row, col) et (row, col+1) sont autorisées
                            // Mais les traversements (row-1, col), (row+1, col), etc. sont interdits
                            let canPlace = true;
                            if (row > 0 && this.game.verticalWalls.has(`${row - 1}-${col}-v`)) canPlace = false;
                            if (row < this.game.boardSize - 1 && this.game.verticalWalls.has(`${row + 1}-${col}-v`)) canPlace = false;
                            if (row > 0 && this.game.verticalWalls.has(`${row - 1}-${col + 1}-v`)) canPlace = false;
                            if (row < this.game.boardSize - 1 && this.game.verticalWalls.has(`${row + 1}-${col + 1}-v`)) canPlace = false;
                            if (canPlace) {
                                possibleWalls.push({ row, col, orientation: 'horizontal' });
                            }
                        }
                    }
                }
                
                // Essayer un mur vertical
                if (!this.game.wouldBlockPath(row, col, 'vertical')) {
                    const wallKey = `${row}-${col}-v`;
                    // Vérifier qu'il n'y a pas déjà un mur à cette position
                    if (!this.game.verticalWalls.has(wallKey)) {
                        // Vérifier les chevauchements avec les murs verticaux existants
                        let canPlace = true;
                        for (const [existingWallKey, existingPlayer] of this.game.verticalWalls) {
                            const parts = existingWallKey.split('-');
                            const vRow = parseInt(parts[0]);
                            const vCol = parseInt(parts[1]);
                            
                            // IMPORTANT : Un mur vertical à (vRow, vCol) occupe row vRow à vRow+1, col vCol à vCol+1
                            // Un mur vertical à (row, col) occupe row row à row+1, col col à col+1
                            // Ils se chevauchent si les rangées se chevauchent ET les colonnes se chevauchent

                            // Détecter le chevauchement réel des rangées
                            // vRow <= row + 1 && vRow + 1 >= row signifie que les rangées se chevauchent
                            const rowOverlaps = (vRow <= row + 1 && vRow + 1 >= row);
                            // Pour les colonnes, ils doivent être sur la même colonne pour se chevaucher
                            const colOverlaps = (vCol === col);

                            // Vérifier si c'est juste une extrémité (se touchent) - seulement si colonnes différentes
                            const touchesLeft = (vCol + 1 === col && vRow === row); // Touche à gauche (extrémité)
                            const touchesRight = (vCol === col + 1 && vRow === row); // Touche à droite (extrémité)

                            // Nouveaux cas d'extrémités pour les coins (colonnes différentes)
                            const touchesTopLeft = (vRow + 1 === row && vCol + 1 === col);
                            const touchesTopRight = (vRow + 1 === row && vCol === col + 1);
                            const touchesBottomLeft = (vRow === row + 1 && vCol + 1 === col);
                            const touchesBottomRight = (vRow === row + 1 && vCol === col + 1);

                            // Seules les extrémités avec colonnes différentes sont autorisées
                            const isTouchingExtremity = touchesLeft || touchesRight ||
                                                         touchesTopLeft || touchesTopRight || touchesBottomLeft || touchesBottomRight;

                            // Ils se chevauchent vraiment si rangées ET colonnes se chevauchent, mais pas juste une extrémité
                            const reallyOverlaps = rowOverlaps && colOverlaps && !isTouchingExtremity;
                            
                            if (reallyOverlaps) {
                                canPlace = false;
                                break;
                            }
                        }
                        
                        // Vérifier qu'il n'y a pas de mur horizontal qui traverse ce mur vertical
                        // Les extrémités (row, col) et (row+1, col) sont autorisées
                        // Mais les traversements (row, col-1), (row, col+1), etc. sont interdits
                        if (canPlace) {
                            if (col > 0 && this.game.horizontalWalls.has(`${row}-${col - 1}-h`)) canPlace = false;
                            if (col < this.game.boardSize - 1 && this.game.horizontalWalls.has(`${row}-${col + 1}-h`)) canPlace = false;
                            if (col > 0 && this.game.horizontalWalls.has(`${row + 1}-${col - 1}-h`)) canPlace = false;
                            if (col < this.game.boardSize - 1 && this.game.horizontalWalls.has(`${row + 1}-${col + 1}-h`)) canPlace = false;
                            if (canPlace) {
                                possibleWalls.push({ row, col, orientation: 'vertical' });
                            }
                        }
                    }
                }
            }
        }
        
        return possibleWalls;
    }
    
    // Trouve un mur stratégique
    findStrategicWall() {
        // Placer un mur près du chemin de l'adversaire
        const botPlayer = (this === this.game.bot) ? 1 : 2;
        const opponentPlayer = botPlayer === 1 ? 2 : 1;
        const humanPos = this.game.players[opponentPlayer];
        
        console.log(`🤖 Bot: Recherche d'un mur stratégique près de l'humain (${humanPos.row}, ${humanPos.col})`);
        
        // Essayer quelques positions stratégiques
        const strategicPositions = [
            { row: Math.max(0, humanPos.row - 1), col: humanPos.col, orientation: 'horizontal' },
            { row: humanPos.row, col: Math.max(0, humanPos.col - 1), orientation: 'vertical' },
            { row: humanPos.row, col: humanPos.col, orientation: 'horizontal' },
            { row: humanPos.row, col: humanPos.col, orientation: 'vertical' },
        ];
        
        for (const pos of strategicPositions) {
            // Vérifier les limites du plateau
            if (pos.row < 0 || pos.row >= this.game.boardSize - 1 || 
                pos.col < 0 || pos.col >= this.game.boardSize - 1) {
                continue;
            }
            
            // Vérifier que le mur ne bloque pas un chemin
            if (this.game.wouldBlockPath(pos.row, pos.col, pos.orientation)) {
                continue;
            }
            
            // Vérifier qu'il n'y a pas déjà un mur à cette position
            const wallKey = `${pos.row}-${pos.col}-${pos.orientation === 'horizontal' ? 'h' : 'v'}`;
            if (pos.orientation === 'horizontal') {
                // Vérifier qu'il n'y a pas de mur à cette position
                if (this.game.horizontalWalls.has(wallKey)) {
                    continue;
                }
                // Les murs horizontaux adjacents se touchent aux extrémités mais ne se chevauchent pas
                // Donc on n'a pas besoin de vérifier les chevauchements pour les murs adjacents
                // Vérifier qu'il n'y a pas de mur vertical qui traverse ce mur horizontal
                // Les extrémités (row, col) et (row, col+1) sont autorisées
                // Mais les traversements (row-1, col), (row+1, col), etc. sont interdits
                let canPlace = true;
                if (pos.row > 0 && this.game.verticalWalls.has(`${pos.row - 1}-${pos.col}-v`)) canPlace = false;
                if (pos.row < this.game.boardSize - 1 && this.game.verticalWalls.has(`${pos.row + 1}-${pos.col}-v`)) canPlace = false;
                if (pos.row > 0 && this.game.verticalWalls.has(`${pos.row - 1}-${pos.col + 1}-v`)) canPlace = false;
                if (pos.row < this.game.boardSize - 1 && this.game.verticalWalls.has(`${pos.row + 1}-${pos.col + 1}-v`)) canPlace = false;
                if (!canPlace) {
                    continue;
                }
            } else {
                // Vérifier qu'il n'y a pas de mur à cette position
                if (this.game.verticalWalls.has(wallKey)) {
                    continue;
                }
                // Les murs verticaux adjacents se touchent aux extrémités mais ne se chevauchent pas
                // Donc on n'a pas besoin de vérifier les chevauchements pour les murs adjacents
                // Vérifier qu'il n'y a pas de mur horizontal qui traverse ce mur vertical
                // Les extrémités (row, col) et (row+1, col) sont autorisées
                // Mais les traversements (row, col-1), (row, col+1), etc. sont interdits
                let canPlace = true;
                if (pos.col > 0 && this.game.horizontalWalls.has(`${pos.row}-${pos.col - 1}-h`)) canPlace = false;
                if (pos.col < this.game.boardSize - 1 && this.game.horizontalWalls.has(`${pos.row}-${pos.col + 1}-h`)) canPlace = false;
                if (pos.col > 0 && this.game.horizontalWalls.has(`${pos.row + 1}-${pos.col - 1}-h`)) canPlace = false;
                if (pos.col < this.game.boardSize - 1 && this.game.horizontalWalls.has(`${pos.row + 1}-${pos.col + 1}-h`)) canPlace = false;
                if (!canPlace) {
                    continue;
                }
            }
            
            // Si toutes les vérifications passent, retourner cette position
            console.log(`🤖 Bot: Mur stratégique trouvé: (${pos.row}, ${pos.col}) ${pos.orientation}`);
            return pos;
        }
        
        console.log('🤖 Bot: Aucun mur stratégique trouvé');
        return null;
    }
    
    // Évalue la valeur d'un mouvement (pour le mode PRO)
    evaluateMove(move) {
        const botPlayer = (this === this.game.bot) ? 1 : 2;
        const botPos = this.game.players[botPlayer];
        const goalRow = botPlayer === 1 ? 8 : 0;
        const opponentPlayer = botPlayer === 1 ? 2 : 1;
        const humanPos = this.game.players[opponentPlayer];
        const humanGoalRow = opponentPlayer === 1 ? 8 : 0;
        
        // Distance du bot après le mouvement
        const botDistance = this.calculateDistance(move.row, move.col, goalRow);
        const currentBotDistance = this.calculateDistance(botPos.row, botPos.col, goalRow);
        
        // Distance de l'humain (ne change pas avec notre mouvement)
        const humanDistance = this.calculateDistance(humanPos.row, humanPos.col, humanGoalRow);
        
        // Score de base : réduction de distance du bot (AUGMENTÉ pour prioriser les mouvements)
        let score = (currentBotDistance - botDistance) * 25; // Gain de distance (augmenté de 15 à 25)
        
        // Bonus exponentiel si on se rapproche beaucoup (AUGMENTÉ)
        if (botDistance <= 1) {
            score += 150; // Très proche de la victoire (augmenté de 100 à 150)
        } else if (botDistance <= 2) {
            score += 100; // Proche de la victoire (augmenté de 60 à 100)
        } else if (botDistance <= 3) {
            score += 50; // Assez proche (augmenté de 30 à 50)
        } else if (botDistance <= 4) {
            score += 20; // Nouveau bonus pour distance moyenne
        }
        
        // Pénalité si l'humain est très proche de gagner (on devrait plutôt bloquer)
        if (humanDistance <= 1) {
            score -= 50; // L'humain est très proche, priorité au blocage
        } else if (humanDistance <= 2) {
            score -= 30;
        } else if (humanDistance <= 3) {
            score -= 15;
        }
        
        // Bonus si on bloque le chemin de l'adversaire en se déplaçant
        // (si on se place sur un chemin optimal de l'adversaire)
        const opponentPath = this.findOptimalPath(humanPos.row, humanPos.col, humanGoalRow);
        const isOnOpponentPath = opponentPath.some(pos => pos.row === move.row && pos.col === move.col);
        if (isOnOpponentPath) {
            score += 20; // Bonus pour bloquer le chemin optimal de l'adversaire
        }
        
        // Considérer les murs restants
        const wallsRemaining = this.game.walls[botPlayer];
        const opponentWallsRemaining = this.game.walls[opponentPlayer];
        
        // Si on a beaucoup de murs et l'adversaire peu, on peut être plus agressif
        if (wallsRemaining > opponentWallsRemaining + 3) {
            score += 10; // Avantage en murs
        }
        
        // Si on a peu de murs, prioriser le mouvement
        if (wallsRemaining <= 2) {
            score += 15; // Priorité au mouvement si peu de murs
        }
        
        // STRATÉGIE ANTI-BLOQUAGE : Si l'adversaire a beaucoup de murs, être plus agressif
        if (opponentWallsRemaining >= 7) {
            // L'adversaire peut bloquer facilement, prioriser le mouvement vers la victoire
            score += 25; // Urgence de gagner avant d'être bloqué
            if (botDistance <= 3) {
                score += 30; // Bonus supplémentaire si proche de la victoire
            }
        } else if (opponentWallsRemaining >= 5) {
            // L'adversaire a encore des murs, être prudent mais agressif
            score += 15;
            if (botDistance <= 2) {
                score += 20;
            }
        }
        
        // Si l'adversaire a peu de murs, on peut être plus stratégique
        if (opponentWallsRemaining <= 2) {
            // L'adversaire ne peut plus beaucoup bloquer, on peut prendre plus de temps
            score -= 5; // Légère pénalité pour favoriser les murs si on en a
        }
        
        return score;
    }
    
    // Trouve le chemin optimal (BFS) pour visualisation
    findOptimalPath(fromRow, fromCol, goalRow) {
        const visited = new Set();
        const queue = [[fromRow, fromCol, []]];
        visited.add(`${fromRow}-${fromCol}`);
        
        while (queue.length > 0) {
            const [r, c, path] = queue.shift();
            const currentPath = [...path, { row: r, col: c }];
            
            if (r === goalRow) {
                return currentPath;
            }
            
            const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];
            for (const [dr, dc] of directions) {
                const nr = r + dr;
                const nc = c + dc;
                const key = `${nr}-${nc}`;
                
                if (nr < 0 || nr >= this.game.boardSize || nc < 0 || nc >= this.game.boardSize) continue;
                if (visited.has(key)) continue;
                if (!this.game.canMove(r, c, nr, nc, this.game.horizontalWalls, this.game.verticalWalls)) continue;
                
                visited.add(key);
                queue.push([nr, nc, currentPath]);
            }
        }
        
        return [];
    }
    
    // Évalue la valeur d'un mur bloquant (pour le mode PRO)
    evaluateBlockingWall(wall) {
        const botPlayer = (this === this.game.bot) ? 1 : 2;
        const opponentPlayer = botPlayer === 1 ? 2 : 1;
        const humanPos = this.game.players[opponentPlayer];
        const humanGoalRow = opponentPlayer === 1 ? 8 : 0;
        const botPos = this.game.players[botPlayer];
        const botGoalRow = botPlayer === 1 ? 8 : 0;
        
        // Simuler le placement du mur
        const testHWalls = wall.orientation === 'horizontal' 
            ? new Map([...this.game.horizontalWalls, [`${wall.row}-${wall.col}-h`, botPlayer]])
            : new Map([...this.game.horizontalWalls]);
        const testVWalls = wall.orientation === 'vertical'
            ? new Map([...this.game.verticalWalls, [`${wall.row}-${wall.col}-v`, botPlayer]])
            : new Map([...this.game.verticalWalls]);
        
        // Nouvelle distance de l'humain
        const newHumanDistance = this.calculateDistanceWithWalls(humanPos.row, humanPos.col, humanGoalRow, testHWalls, testVWalls);
        const oldHumanDistance = this.calculateDistance(humanPos.row, humanPos.col, humanGoalRow);
        
        // Nouvelle distance du bot (pour vérifier qu'on ne se bloque pas)
        const newBotDistance = this.calculateDistanceWithWalls(botPos.row, botPos.col, botGoalRow, testHWalls, testVWalls);
        const oldBotDistance = this.calculateDistance(botPos.row, botPos.col, botGoalRow);
        
        // Score de base : impact sur l'humain
        // IMPORTANT : Ne donner des points que si le mur a un impact réel (au moins +1 case)
        let score = 0;
        const impact = newHumanDistance - oldHumanDistance;
        
        if (impact <= 0) {
            // Le mur n'a pas d'impact ou le réduit, pénalité sévère
            score = impact * 30; // Pénalité forte
        } else {
            // Le mur augmente la distance de l'adversaire
            score = impact * 15; // Impact sur l'humain (réduit de 20 à 15)
        }
        
        // Bonus exponentiel si l'humain est proche de gagner (seulement si impact réel)
        if (impact > 0) {
            if (oldHumanDistance <= 1) {
                score += 100; // Urgence critique de bloquer
            } else if (oldHumanDistance <= 2) {
                score += 60; // Urgence élevée
            } else if (oldHumanDistance <= 3) {
                score += 40; // Urgence modérée
            }
        }
        
        // PÉNALITÉ si le mur n'a pas d'impact réel (distance inchangée)
        if (impact === 0) {
            score -= 50; // Pénalité sévère pour les murs inutiles
        }
        
        // Bonus si le mur bloque plusieurs chemins possibles
        // (approximation : si le mur est sur le chemin optimal de l'adversaire)
        const opponentPath = this.findOptimalPath(humanPos.row, humanPos.col, humanGoalRow);
        const blocksOptimalPath = opponentPath.some((pos, idx) => {
            if (idx === 0) return false;
            const prev = opponentPath[idx - 1];
            // Vérifier si le mur bloque le passage entre prev et pos
            if (wall.orientation === 'horizontal') {
                const minRow = Math.min(prev.row, pos.row);
                return minRow === wall.row && 
                       ((prev.col >= wall.col && prev.col <= wall.col + 1) ||
                        (pos.col >= wall.col && pos.col <= wall.col + 1));
            } else {
                const minCol = Math.min(prev.col, pos.col);
                return minCol === wall.col &&
                       ((prev.row >= wall.row && prev.row <= wall.row + 1) ||
                        (pos.row >= wall.row && pos.row <= wall.row + 1));
            }
        });
        if (blocksOptimalPath) {
            score += 30; // Bonus pour bloquer le chemin optimal
        }
        
        // Pénalité si on se bloque aussi (augmentée)
        if (newBotDistance > oldBotDistance) {
            score -= (newBotDistance - oldBotDistance) * 8; // Pénalité augmentée (de 5 à 8)
        }
        
        // Considérer les murs restants
        const wallsRemaining = this.game.walls[botPlayer];
        const opponentWallsRemaining = this.game.walls[opponentPlayer];
        
        // Bonus si on a beaucoup de murs (on peut être plus agressif)
        if (wallsRemaining >= 5) {
            score += 10; // On peut se permettre d'être agressif
        }
        
        // Pénalité si on a peu de murs (économiser les murs)
        if (wallsRemaining <= 2) {
            score -= 20; // Économiser les murs si on en a peu
        }
        
        // STRATÉGIE ANTI-BLOQUAGE : Si l'adversaire a beaucoup de murs, bloquer agressivement
        if (opponentWallsRemaining >= 7) {
            // L'adversaire peut bloquer facilement, bloquer en priorité
            score += 40; // Urgence de bloquer avant d'être bloqué soi-même
            if (oldHumanDistance <= 3) {
                score += 30; // Bonus supplémentaire si l'adversaire est proche
            }
        } else if (opponentWallsRemaining >= 5) {
            // L'adversaire a encore des murs, être stratégique
            score += 20;
            if (oldHumanDistance <= 2) {
                score += 25;
            }
        }
        
        // Si l'adversaire a peu de murs, on peut être plus sélectif
        if (opponentWallsRemaining <= 2) {
            // L'adversaire ne peut plus beaucoup bloquer, on peut économiser nos murs
            score -= 10; // Légère pénalité pour économiser les murs
        }
        
        // Bonus si le mur est proche de l'adversaire (plus efficace)
        const distanceToOpponent = Math.abs(wall.row - humanPos.row) + Math.abs(wall.col - humanPos.col);
        if (distanceToOpponent <= 2) {
            score += 15; // Proche de l'adversaire = plus efficace
        }
        
        return score;
    }
    
    // Évalue la valeur d'un mur stratégique (pour le mode PRO)
    evaluateStrategicWall(wall) {
        const botPlayer = (this === this.game.bot) ? 1 : 2;
        const opponentPlayer = botPlayer === 1 ? 2 : 1;
        const humanPos = this.game.players[opponentPlayer];
        const humanGoalRow = opponentPlayer === 1 ? 8 : 0;
        const botPos = this.game.players[botPlayer];
        const botGoalRow = botPlayer === 1 ? 8 : 0;
        
        // Simuler le placement du mur
        const testHWalls = wall.orientation === 'horizontal' 
            ? new Map([...this.game.horizontalWalls, [`${wall.row}-${wall.col}-h`, botPlayer]])
            : new Map([...this.game.horizontalWalls]);
        const testVWalls = wall.orientation === 'vertical'
            ? new Map([...this.game.verticalWalls, [`${wall.row}-${wall.col}-v`, botPlayer]])
            : new Map([...this.game.verticalWalls]);
        
        // Nouvelle distance de l'humain
        const newHumanDistance = this.calculateDistanceWithWalls(humanPos.row, humanPos.col, humanGoalRow, testHWalls, testVWalls);
        const oldHumanDistance = this.calculateDistance(humanPos.row, humanPos.col, humanGoalRow);
        
        // Nouvelle distance du bot
        const newBotDistance = this.calculateDistanceWithWalls(botPos.row, botPos.col, botGoalRow, testHWalls, testVWalls);
        const oldBotDistance = this.calculateDistance(botPos.row, botPos.col, botGoalRow);
        
        // Score de base : impact sur l'humain (seulement si impact réel)
        const impact = newHumanDistance - oldHumanDistance;
        let score = 0;
        
        if (impact <= 0) {
            // Le mur n'a pas d'impact ou le réduit, pénalité
            score = impact * 20;
        } else {
            // Le mur augmente la distance de l'adversaire
            score = impact * 8; // Réduit de 12 à 8 pour les murs stratégiques
        }
        
        // PÉNALITÉ si le mur n'a pas d'impact réel
        if (impact === 0) {
            score -= 30; // Pénalité pour les murs inutiles
        }
        
        // Bonus pour placer un mur près de l'humain (gradient)
        const distanceToHuman = Math.abs(wall.row - humanPos.row) + Math.abs(wall.col - humanPos.col);
        if (distanceToHuman === 0) {
            score += 25; // Directement sur l'humain
        } else if (distanceToHuman === 1) {
            score += 15; // Très proche
        } else if (distanceToHuman === 2) {
            score += 8; // Proche
        }
        
        // Bonus si le mur est sur le chemin optimal de l'adversaire
        const opponentPath = this.findOptimalPath(humanPos.row, humanPos.col, humanGoalRow);
        const isOnOpponentPath = opponentPath.some((pos, idx) => {
            if (idx === 0) return false;
            const prev = opponentPath[idx - 1];
            if (wall.orientation === 'horizontal') {
                const minRow = Math.min(prev.row, pos.row);
                return minRow === wall.row && 
                       ((prev.col >= wall.col && prev.col <= wall.col + 1) ||
                        (pos.col >= wall.col && pos.col <= wall.col + 1));
            } else {
                const minCol = Math.min(prev.col, pos.col);
                return minCol === wall.col &&
                       ((prev.row >= wall.row && prev.row <= wall.row + 1) ||
                        (pos.row >= wall.row && pos.row <= wall.row + 1));
            }
        });
        if (isOnOpponentPath) {
            score += 20; // Sur le chemin optimal
        }
        
        // Pénalité si on se bloque aussi
        if (newBotDistance > oldBotDistance) {
            score -= (newBotDistance - oldBotDistance) * 6;
        }
        
        // Considérer les murs restants
        const wallsRemaining = this.game.walls[botPlayer];
        const opponentWallsRemaining = this.game.walls[opponentPlayer];
        
        if (wallsRemaining <= 2) {
            score -= 15; // Économiser les murs si on en a peu
        }
        
        // STRATÉGIE ANTI-BLOQUAGE : Si l'adversaire a beaucoup de murs, placer des murs stratégiques
        if (opponentWallsRemaining >= 7) {
            // L'adversaire peut bloquer facilement, placer des murs pour le ralentir
            score += 25; // Urgence de ralentir l'adversaire
            if (oldHumanDistance <= 3) {
                score += 20; // Bonus si l'adversaire est proche
            }
        } else if (opponentWallsRemaining >= 5) {
            score += 15;
        }
        
        // Si l'adversaire a peu de murs, on peut être plus sélectif
        if (opponentWallsRemaining <= 2) {
            score -= 10; // Économiser les murs si l'adversaire ne peut plus bloquer
        }
        
        return score;
    }
    
    // Le bot effectue un mouvement
    move(row, col) {
        // Vérifier que le mouvement est valide avant de l'exécuter
        const botPlayer = (this === this.game.bot) ? 1 : 2;
        const botPos = this.game.players[botPlayer];
        console.log(`🤖 Bot: Tentative de mouvement de (${botPos.row}, ${botPos.col}) vers (${row}, ${col})`);
        
        if (!this.game.isValidMove(botPos.row, botPos.col, row, col)) {
            console.error('Bot: Mouvement invalide détecté, recherche d\'un autre mouvement...');
            // Essayer de trouver un autre mouvement valide
            const fallbackMove = this.findBestMove();
            if (fallbackMove && this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                console.log(`🤖 Bot: Mouvement de secours: (${fallbackMove.row}, ${fallbackMove.col})`);
                this.game.handleMove(fallbackMove.row, fallbackMove.col);
            } else {
                console.error('Bot: Aucun mouvement valide trouvé ! Passage du tour...');
                this.thinking = false;
                this.game.clearMessage();
                // Passer le tour si aucun mouvement n'est possible
                this.game.switchPlayer();
            }
            return;
        }
        
        console.log(`🤖 Bot: ✅ Mouvement validé et exécuté: (${botPos.row}, ${botPos.col}) → (${row}, ${col})`);
        try {
            this.game.handleMove(row, col);
        } catch (error) {
            console.error('Bot: Erreur lors du mouvement:', error);
            this.thinking = false;
            this.game.clearMessage();
            // Essayer un mouvement de secours
            const fallbackMove = this.findBestMove();
            if (fallbackMove && this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                this.game.handleMove(fallbackMove.row, fallbackMove.col);
            } else {
                this.game.switchPlayer();
            }
        }
    }
    
    // Le bot place un mur
    placeWall(row, col, orientation) {
        const botPlayer = (this === this.game.bot) ? 1 : 2;
        console.log(`🤖 Bot ${botPlayer}: Tentative de placement de mur à (${row}, ${col}) orientation: ${orientation}`);
        
        // Vérifier que le placement est valide avant de l'exécuter
        if (this.game.walls[botPlayer] === 0) {
            console.error('Bot: Plus de murs disponibles, passage à un mouvement...');
            // Essayer un mouvement à la place
            const fallbackMove = this.findBestMove();
            if (fallbackMove) {
                const botPos = this.game.players[botPlayer];
                if (this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                    console.log('Bot: Passage à un mouvement de secours');
                    this.move(fallbackMove.row, fallbackMove.col);
                    return;
                }
            }
            this.thinking = false;
            this.game.clearMessage();
            this.game.switchPlayer();
            return;
        }
        
        // Vérifier les limites
        if (orientation === 'horizontal' && col >= this.game.boardSize - 1) {
            console.error('Bot: Mur horizontal trop proche du bord, recherche d\'une alternative...');
            // Essayer un mouvement à la place
            const fallbackMove = this.findBestMove();
            if (fallbackMove) {
                const botPos = this.game.players[botPlayer];
                if (this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                    console.log('Bot: Passage à un mouvement de secours');
                    this.move(fallbackMove.row, fallbackMove.col);
                    return;
                }
            }
            this.thinking = false;
            this.game.clearMessage();
            this.game.switchPlayer();
            return;
        }
        if (orientation === 'vertical' && row >= this.game.boardSize - 1) {
            console.error('Bot: Mur vertical trop proche du bord, recherche d\'une alternative...');
            // Essayer un mouvement à la place
            const fallbackMove = this.findBestMove();
            if (fallbackMove) {
                const botPos = this.game.players[botPlayer];
                if (this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                    console.log('Bot: Passage à un mouvement de secours');
                    this.move(fallbackMove.row, fallbackMove.col);
                    return;
                }
            }
            this.thinking = false;
            this.game.clearMessage();
            this.game.switchPlayer();
            return;
        }
        
        // Vérifier les collisions
        const wallKey = `${row}-${col}-${orientation === 'horizontal' ? 'h' : 'v'}`;
        if (orientation === 'horizontal') {
            // Vérifier si un mur existe exactement à cette position
            if (this.game.horizontalWalls.has(wallKey)) {
                console.error('Bot: Collision avec un mur horizontal existant, recherche d\'une alternative...');
                // Essayer un mouvement à la place
                const fallbackMove = this.findBestMove();
                if (fallbackMove) {
                    const botPos = this.game.players[botPlayer];
                    if (this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                        console.log('Bot: Passage à un mouvement de secours');
                        this.move(fallbackMove.row, fallbackMove.col);
                        return;
                    }
                }
                this.thinking = false;
                this.game.clearMessage();
                this.game.switchPlayer();
                return;
            }
            
            // Vérifier les chevauchements réels (pas juste les extrémités)
            // Un mur horizontal à (row, col) occupe entre col et col+1, rangées row et row+1
            // Deux murs horizontaux se chevauchent si colonnes ET rangées se chevauchent (pas juste se touchent)
            for (const [existingWallKey, existingPlayer] of this.game.horizontalWalls) {
                const parts = existingWallKey.split('-');
                const hRow = parseInt(parts[0]);
                const hCol = parseInt(parts[1]);
                
                // IMPORTANT : Un mur horizontal à (hRow, hCol) occupe col hCol à hCol+1, rangées hRow à hRow+1
                // Un mur horizontal à (row, col) occupe col col à col+1, rangées row à row+1
                // 
                // Ils se touchent aux extrémités (AUTORISÉ) si :
                // - hCol === col ET hRow + 1 === row : touche en bas → AUTORISÉ
                // - hCol === col ET hRow === row + 1 : touche en haut → AUTORISÉ
                // - hCol + 1 === col ET hRow + 1 === row : touche à droite en bas → AUTORISÉ
                // - hCol === col + 1 ET hRow + 1 === row : touche à gauche en bas → AUTORISÉ
                // - hCol + 1 === col ET hRow === row + 1 : touche à droite en haut → AUTORISÉ
                // - hCol === col + 1 ET hRow === row + 1 : touche à gauche en haut → AUTORISÉ
                //
                // Ils se chevauchent (INTERDIT) si :
                // - hCol === col ET hRow === row : mêmes colonnes et rangées (même position) → INTERDIT
                // - OU colonnes ET rangées se chevauchent (même partiellement) → INTERDIT
                
                const touchesBottom = (hCol === col && hRow + 1 === row);
                const touchesTop = (hCol === col && hRow === row + 1);
                const touchesRightBottom = (hCol + 1 === col && hRow + 1 === row);
                const touchesLeftBottom = (hCol === col + 1 && hRow + 1 === row);
                const touchesRightTop = (hCol + 1 === col && hRow === row + 1);
                const touchesLeftTop = (hCol === col + 1 && hRow === row + 1);
                const touches = touchesBottom || touchesTop || touchesRightBottom || touchesLeftBottom || touchesRightTop || touchesLeftTop;
                
                // Si c'est juste une extrémité, c'est autorisé
                if (touches) {
                    continue; // Passer au mur suivant
                }
                
                // Sinon, vérifier si colonnes ET rangées se chevauchent
                const colOverlaps = (hCol === col || hCol === col + 1 || hCol + 1 === col);
                const rowOverlaps = (hRow === row || hRow + 1 === row || hRow === row + 1);
                
                if (colOverlaps && rowOverlaps) {
                    console.error('Bot: Ce mur chevaucherait un mur horizontal existant, recherche d\'une alternative...');
                    // Essayer un mouvement à la place
                    const fallbackMove = this.findBestMove();
                    if (fallbackMove) {
                        const botPos = this.game.players[botPlayer];
                        if (this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                            console.log('Bot: Passage à un mouvement de secours');
                            this.move(fallbackMove.row, fallbackMove.col);
                            return;
                        }
                    }
                    this.thinking = false;
                    this.game.clearMessage();
                    this.game.switchPlayer();
                    return;
                }
                
                // Sinon, vérifier si colonnes ET rangées se chevauchent (même partiellement)
                const colOverlapsPartial = (hCol < col + 1 && hCol + 1 > col);
                const rowOverlapsPartial = (hRow < row + 1 && hRow + 1 > row);
                const reallyOverlaps = colOverlapsPartial && rowOverlapsPartial;
                
                if (reallyOverlaps) {
                    console.error('Bot: Ce mur chevaucherait un mur horizontal existant, recherche d\'une alternative...');
                    // Essayer un mouvement à la place
                    const fallbackMove = this.findBestMove();
                    if (fallbackMove) {
                        const botPos = this.game.players[botPlayer];
                        if (this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                            console.log('Bot: Passage à un mouvement de secours');
                            this.move(fallbackMove.row, fallbackMove.col);
                            return;
                        }
                    }
                    this.thinking = false;
                    this.game.clearMessage();
                    this.game.switchPlayer();
                    return;
                }
            }
            
            // Vérifier les collisions avec les murs verticaux
            for (const [wallKey, player] of this.game.verticalWalls) {
                const parts = wallKey.split('-');
                const vRow = parseInt(parts[0]);
                const vCol = parseInt(parts[1]);
                
                // Ils se chevauchent si même position exacte
                if (vRow === row && vCol === col) {
                    console.error('Bot: Un mur vertical chevaucherait ce mur horizontal, recherche d\'une alternative...');
                    // Essayer un mouvement à la place
                    const fallbackMove = this.findBestMove();
                    if (fallbackMove) {
                        const botPos = this.game.players[botPlayer];
                        if (this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                            console.log('Bot: Passage à un mouvement de secours');
                            this.move(fallbackMove.row, fallbackMove.col);
                            return;
                        }
                    }
                    this.thinking = false;
                    this.game.clearMessage();
                    this.game.switchPlayer();
                    return;
                }
            }
            
        } else {
            // Vérifier si un mur existe exactement à cette position
            if (this.game.verticalWalls.has(wallKey)) {
                console.error('Bot: Collision avec un mur vertical existant, recherche d\'une alternative...');
                // Essayer un mouvement à la place
                const fallbackMove = this.findBestMove();
                if (fallbackMove) {
                    const botPos = this.game.players[botPlayer];
                    if (this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                        console.log('Bot: Passage à un mouvement de secours');
                        this.move(fallbackMove.row, fallbackMove.col);
                        return;
                    }
                }
                this.thinking = false;
                this.game.clearMessage();
                this.game.switchPlayer();
                return;
            }
            
            // Vérifier les chevauchements réels (pas juste les extrémités)
            // Un mur vertical à (row, col) occupe entre row et row+1, colonnes col et col+1
            // Deux murs verticaux se chevauchent si rangées ET colonnes se chevauchent (pas juste se touchent)
            for (const [existingWallKey, existingPlayer] of this.game.verticalWalls) {
                const parts = existingWallKey.split('-');
                const vRow = parseInt(parts[0]);
                const vCol = parseInt(parts[1]);
                
                // IMPORTANT : Un mur vertical à (vRow, vCol) occupe row vRow à vRow+1, col vCol à vCol+1
                // Un mur vertical à (row, col) occupe row row à row+1, col col à col+1
                // Ils se chevauchent si les rangées se chevauchent ET les colonnes se chevauchent

                // Détecter le chevauchement réel des rangées
                // vRow <= row + 1 && vRow + 1 >= row signifie que les rangées se chevauchent
                const rowOverlaps = (vRow <= row + 1 && vRow + 1 >= row);
                // Pour les colonnes, ils doivent être sur la même colonne pour se chevaucher
                const colOverlaps = (vCol === col);

                // Vérifier si c'est juste une extrémité (se touchent) - seulement si colonnes différentes
                const touchesLeft = (vCol + 1 === col && vRow === row); // Touche à gauche (extrémité)
                const touchesRight = (vCol === col + 1 && vRow === row); // Touche à droite (extrémité)

                // Nouveaux cas d'extrémités pour les coins (colonnes différentes)
                const touchesTopLeft = (vRow + 1 === row && vCol + 1 === col);
                const touchesTopRight = (vRow + 1 === row && vCol === col + 1);
                const touchesBottomLeft = (vRow === row + 1 && vCol + 1 === col);
                const touchesBottomRight = (vRow === row + 1 && vCol === col + 1);

                // Seules les extrémités avec colonnes différentes sont autorisées
                const isTouchingExtremity = touchesLeft || touchesRight ||
                                             touchesTopLeft || touchesTopRight || touchesBottomLeft || touchesBottomRight;

                // Ils se chevauchent vraiment si rangées ET colonnes se chevauchent, mais pas juste une extrémité
                const reallyOverlaps = rowOverlaps && colOverlaps && !isTouchingExtremity;
                
                if (reallyOverlaps) {
                    console.error('Bot: Ce mur chevaucherait un mur vertical existant, recherche d\'une alternative...');
                    // Essayer un mouvement à la place
                    const fallbackMove = this.findBestMove();
                    if (fallbackMove) {
                        const botPos = this.game.players[botPlayer];
                        if (this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                            console.log('Bot: Passage à un mouvement de secours');
                            this.move(fallbackMove.row, fallbackMove.col);
                            return;
                        }
                    }
                    this.thinking = false;
                    this.game.clearMessage();
                    this.game.switchPlayer();
                    return;
                }
            }
            
            // Vérifier les collisions avec les murs horizontaux
            for (const [wallKey, player] of this.game.horizontalWalls) {
                const parts = wallKey.split('-');
                const hRow = parseInt(parts[0]);
                const hCol = parseInt(parts[1]);
                
                // Ils se chevauchent si même position exacte
                if (hRow === row && hCol === col) {
                    console.error('Bot: Un mur horizontal chevaucherait ce mur vertical, recherche d\'une alternative...');
                    // Essayer un mouvement à la place
                    const fallbackMove = this.findBestMove();
                    if (fallbackMove) {
                        const botPos = this.game.players[botPlayer];
                        if (this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                            console.log('Bot: Passage à un mouvement de secours');
                            this.move(fallbackMove.row, fallbackMove.col);
                            return;
                        }
                    }
                    this.thinking = false;
                    this.game.clearMessage();
                    this.game.switchPlayer();
                    return;
                }
            }
        }
        
        // Vérifier que le mur ne bloque pas un joueur
        if (this.game.wouldBlockPath(row, col, orientation)) {
            console.error('Bot: Ce mur bloquerait un joueur, recherche d\'une alternative...');
            // Essayer un mouvement à la place
            const fallbackMove = this.findBestMove();
            if (fallbackMove) {
                const botPos = this.game.players[botPlayer];
                if (this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                    console.log('Bot: Passage à un mouvement de secours');
                    this.move(fallbackMove.row, fallbackMove.col);
                    return;
                }
            }
            this.thinking = false;
            this.game.clearMessage();
            this.game.switchPlayer();
            return;
        }
        
        // Vérifier que les coordonnées sont valides
        if (row < 0 || row >= this.game.boardSize - 1 || col < 0 || col >= this.game.boardSize - 1) {
            console.error('Bot: Coordonnées de mur invalides, recherche d\'une alternative...');
            // Essayer un mouvement à la place
            const fallbackMove = this.findBestMove();
            if (fallbackMove) {
                const botPos = this.game.players[botPlayer];
                if (this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                    console.log('Bot: Passage à un mouvement de secours');
                    this.move(fallbackMove.row, fallbackMove.col);
                    return;
                }
            }
            this.thinking = false;
            this.game.clearMessage();
            this.game.switchPlayer();
            return;
        }
        
        console.log(`🤖 Bot: ✅ Placement de mur validé et exécuté: (${row}, ${col}) ${orientation}`);
        try {
            this.game.wallPreviewOrientation = orientation;
            this.game.handleWallPlacement(row, col);
        } catch (error) {
            console.error('Bot: Erreur lors du placement du mur:', error);
            this.thinking = false;
            this.game.clearMessage();
            // Essayer un mouvement de secours
            const fallbackMove = this.findBestMove();
            if (fallbackMove) {
                const botPos = this.game.players[botPlayer];
                if (this.game.isValidMove(botPos.row, botPos.col, fallbackMove.row, fallbackMove.col)) {
                    this.game.handleMove(fallbackMove.row, fallbackMove.col);
                } else {
                    this.game.switchPlayer();
                }
            } else {
                this.game.switchPlayer();
            }
        }
    }
}
