class CorridorGame {
    constructor() {
        this.boardSize = 9;
        this.currentPlayer = 1;
        this.walls = {
            1: 10,
            2: 10
        };
        this.players = {
            1: { row: 0, col: 4 },
            2: { row: 8, col: 4 }
        };
        this.horizontalWalls = new Map();
        this.verticalWalls = new Map();
        this.selectedCell = null;
        this.mode = 'move'; // 'move' or 'wall'
        this.wallPreview = null;
        this.wallPreviewOrientation = 'horizontal';
        this.botMode = false; // Mode bot activé/désactivé (true = joueur vs bot, 'both' = bot vs bot)
        this.bot = null; // Instance du bot (créée si botMode est activé)
        this.bot2 = null; // Instance du bot 2 (pour bot vs bot)
        
        this.initBoard();
        this.setupEventListeners();
        // Initialiser l'interface après le chargement du DOM
        this.setMode('move');
        this.setWallOrientation('horizontal');
        
        // Ne pas afficher le jeu tant que le mode n'est pas sélectionné
        // L'écran de sélection est affiché par défaut
    }

    initBoard() {
        const board = document.getElementById('gameBoard');
        board.innerHTML = '';
        board.style.gridTemplateColumns = `repeat(${this.boardSize}, 1fr)`;
        board.style.gridTemplateRows = `repeat(${this.boardSize}, 1fr)`;

        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = row;
                cell.dataset.col = col;
                
                // Ajouter les pions
                if (row === this.players[1].row && col === this.players[1].col) {
                    const pawn = document.createElement('div');
                    pawn.className = 'pawn player1';
                    cell.appendChild(pawn);
                    cell.classList.add('occupied');
                } else if (row === this.players[2].row && col === this.players[2].col) {
                    const pawn = document.createElement('div');
                    pawn.className = 'pawn player2';
                    cell.appendChild(pawn);
                    cell.classList.add('occupied');
                }
                
                cell.addEventListener('click', () => this.handleCellClick(row, col));
                cell.addEventListener('mouseenter', () => this.handleCellHover(row, col));
                cell.addEventListener('mouseleave', () => this.handleCellLeave(row, col));
                
                board.appendChild(cell);
            }
        }
    }

    setupEventListeners() {
        document.getElementById('resetBtn').addEventListener('click', () => this.reset());
        document.getElementById('changeModeBtn').addEventListener('click', () => this.showModeSelector());
        
        // Toggle pour masquer/afficher les évaluations
        const toggleBtn = document.getElementById('toggleEvaluationBtn');
        const evaluationSection = document.getElementById('evaluationSection');
        if (toggleBtn && evaluationSection) {
            toggleBtn.addEventListener('click', () => {
                evaluationSection.classList.toggle('collapsed');
            });
        }
        
        // Boutons de mode (Déplacer / Placer un mur)
        document.getElementById('moveBtn').addEventListener('click', () => {
            this.setMode('move');
        });
        document.getElementById('wallBtn').addEventListener('click', () => {
            this.setMode('wall');
        });
        
        // Boutons d'orientation (Horizontal / Vertical)
        document.getElementById('horizontalBtn').addEventListener('click', () => {
            this.setWallOrientation('horizontal');
        });
        document.getElementById('verticalBtn').addEventListener('click', () => {
            this.setWallOrientation('vertical');
        });
        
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
            }
        });
        
        // Sélection du mode de jeu au début
        document.getElementById('vsPlayerBtn').addEventListener('click', () => {
            this.startGame(false, 'normal');
        });
        
        document.getElementById('vsBotBtn').addEventListener('click', () => {
            // Afficher le sélecteur de difficulté
            document.getElementById('gameModeSelector').style.display = 'none';
            document.getElementById('difficultySelector').style.display = 'flex';
            document.getElementById('difficultySelector').querySelector('h2').textContent = '🎯 Choisissez la difficulté du bot';
            this.pendingMode = 'playerVsBot';
            this.pendingBot1Difficulty = null;
        });
        
        document.getElementById('botVsBotBtn').addEventListener('click', () => {
            // Afficher le sélecteur de difficulté pour le bot 1
            document.getElementById('gameModeSelector').style.display = 'none';
            document.getElementById('difficultySelector').style.display = 'flex';
            document.getElementById('difficultySelector').querySelector('h2').textContent = '🎯 Choisissez la difficulté du Bot 1';
            this.pendingMode = 'botVsBot';
            this.pendingBot1Difficulty = null;
        });
        
        // Sélection de la difficulté
        document.getElementById('normalDifficultyBtn').addEventListener('click', () => {
            if (this.pendingMode === 'botVsBot' && !this.pendingBot1Difficulty) {
                // Première sélection : difficulté du bot 1
                this.pendingBot1Difficulty = 'normal';
                document.getElementById('difficultySelector').querySelector('h2').textContent = '🎯 Choisissez la difficulté du Bot 2';
            } else if (this.pendingMode === 'botVsBot' && this.pendingBot1Difficulty) {
                // Deuxième sélection : difficulté du bot 2
                this.startGame('both', this.pendingBot1Difficulty, 'normal');
                this.pendingMode = null;
                this.pendingBot1Difficulty = null;
            } else {
                // Mode Joueur vs Bot
                this.startGame(true, 'normal');
                this.pendingMode = null;
            }
        });
        
        document.getElementById('proDifficultyBtn').addEventListener('click', () => {
            if (this.pendingMode === 'botVsBot' && !this.pendingBot1Difficulty) {
                // Première sélection : difficulté du bot 1
                this.pendingBot1Difficulty = 'pro';
                document.getElementById('difficultySelector').querySelector('h2').textContent = '🎯 Choisissez la difficulté du Bot 2';
            } else if (this.pendingMode === 'botVsBot' && this.pendingBot1Difficulty) {
                // Deuxième sélection : difficulté du bot 2
                this.startGame('both', this.pendingBot1Difficulty, 'pro');
                this.pendingMode = null;
                this.pendingBot1Difficulty = null;
            } else {
                // Mode Joueur vs Bot
                this.startGame(true, 'pro');
                this.pendingMode = null;
            }
        });
        
        // Bouton retour
        document.getElementById('backToModeBtn').addEventListener('click', () => {
            document.getElementById('difficultySelector').style.display = 'none';
            document.getElementById('gameModeSelector').style.display = 'flex';
            document.getElementById('difficultySelector').querySelector('h2').textContent = '🎯 Choisissez la difficulté du bot';
            this.pendingMode = null;
            this.pendingBot1Difficulty = null;
        });
    }
    
    // Démarrer le jeu avec le mode sélectionné
    startGame(botMode, difficulty = 'normal', bot2Difficulty = null) {
        this.botMode = botMode;
        
        // VARIABILITÉ : En mode Bot vs Bot, alterner aléatoirement qui commence
        if (this.botMode === 'both' && Math.random() < 0.5) {
            this.currentPlayer = 2; // Le joueur 2 commence parfois
            console.log('🎲 Bot vs Bot: Le joueur 2 commence cette partie');
        } else {
            this.currentPlayer = 1; // Le joueur 1 commence par défaut
            if (this.botMode === 'both') {
                console.log('🎲 Bot vs Bot: Le joueur 1 commence cette partie');
            }
        }
        
        // Créer ou mettre à jour l'instance du bot
        if (this.botMode === true) {
            // Mode Joueur vs Bot
            this.bot = new Bot(this);
            this.bot.difficulty = difficulty;
            this.bot2 = null;
        } else if (this.botMode === 'both') {
            // Mode Bot vs Bot
            this.bot = new Bot(this);
            this.bot.difficulty = difficulty;
            this.bot2 = new Bot(this);
            this.bot2.difficulty = bot2Difficulty || 'normal';
        } else {
            // Mode Joueur vs Joueur
            this.bot = null;
            this.bot2 = null;
        }
        
        // Mettre à jour le nom du joueur 2
        const player2Name = document.getElementById('player2Name');
        const player1Name = document.getElementById('player1Name') || document.querySelector('#player1 .player-name');
        
        if (this.botMode === true && this.bot) {
            const difficultyLabel = this.bot.difficulty === 'pro' ? '🔥 Pro' : '⭐ Normal';
            player2Name.textContent = `🤖 Bot ${difficultyLabel}`;
        } else if (this.botMode === 'both') {
            if (this.bot) {
                const difficultyLabel1 = this.bot.difficulty === 'pro' ? '🔥 Pro' : '⭐ Normal';
                if (player1Name) player1Name.textContent = `🤖 Bot 1 ${difficultyLabel1}`;
            }
            if (this.bot2) {
                const difficultyLabel2 = this.bot2.difficulty === 'pro' ? '🔥 Pro' : '⭐ Normal';
                player2Name.textContent = `🤖 Bot 2 ${difficultyLabel2}`;
            }
        } else {
            player2Name.textContent = 'Joueur 2';
            if (player1Name) player1Name.textContent = 'Joueur 1';
        }
        
        // Masquer les écrans de sélection et afficher le jeu
        document.getElementById('gameModeSelector').style.display = 'none';
        document.getElementById('difficultySelector').style.display = 'none';
        document.getElementById('gameContainer').style.display = 'block';
        
        // Initialiser l'affichage
        this.updateDisplay();
        
        // Vérifier l'état initial du jeu
        this.checkCurrentState();
        
        setTimeout(() => {
            if (this.mode === 'move') {
                this.showValidMoves();
            }
            // Si mode bot vs bot, démarrer le bot qui commence
            if (this.botMode === 'both') {
                const startingBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                if (startingBot && !startingBot.thinking) {
                    setTimeout(() => {
                        if (this.botMode === 'both' && startingBot && !startingBot.thinking) {
                            startingBot.play();
                        }
                    }, 500);
                }
            }
        }, 10);
    }
    
    setMode(mode) {
        this.mode = mode;
        this.clearHighlights();
        
        // Mettre à jour les boutons
        document.getElementById('moveBtn').classList.toggle('active', mode === 'move');
        document.getElementById('wallBtn').classList.toggle('active', mode === 'wall');
        
        // Mettre à jour l'indicateur du plateau
        const gameBoard = document.getElementById('gameBoard');
        gameBoard.classList.toggle('wall-mode', mode === 'wall');
        
        // Afficher/masquer le sélecteur d'orientation des murs
        const wallOrientationGroup = document.getElementById('wallOrientationGroup');
        if (mode === 'wall') {
            wallOrientationGroup.style.display = 'flex';
        } else {
            wallOrientationGroup.style.display = 'none';
            // Afficher les cases disponibles en mode déplacement
            this.showValidMoves();
        }
    }
    
    setWallOrientation(orientation) {
        this.wallPreviewOrientation = orientation;
        this.clearHighlights();
        
        // Mettre à jour les boutons
        document.getElementById('horizontalBtn').classList.toggle('active', orientation === 'horizontal');
        document.getElementById('verticalBtn').classList.toggle('active', orientation === 'vertical');
    }

    handleCellClick(row, col) {
        // Empêcher le joueur de jouer si c'est le tour d'un bot
        if (this.botMode === true && this.currentPlayer === 2 && this.bot && this.bot.thinking) {
            this.showMessage('⏳ C\'est au tour du bot de jouer...', '');
            setTimeout(() => this.clearMessage(), 2000);
            return;
        }
        if (this.botMode === 'both') {
            // En mode bot vs bot, aucun clic humain n'est autorisé
            this.showMessage('⏳ Les bots jouent automatiquement...', '');
            setTimeout(() => this.clearMessage(), 2000);
            return;
        }
        
        if (this.mode === 'move') {
            this.handleMove(row, col);
        } else {
            this.handleWallPlacement(row, col);
        }
    }

    handleMove(row, col) {
        const currentPos = this.players[this.currentPlayer];
        
        // Vérifier que les coordonnées sont valides
        if (row < 0 || row >= this.boardSize || col < 0 || col >= this.boardSize) {
            if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                this.bot.thinking = false;
            } else if (this.botMode === 'both') {
                const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                if (currentBot) currentBot.thinking = false;
            }
            this.showMessage('❌ Coordonnées invalides !', 'error');
            setTimeout(() => this.clearMessage(), 2000);
            return;
        }
        
        // Vérification supplémentaire : ne pas permettre d'aller sur la case d'un autre joueur
        const otherPlayer = this.currentPlayer === 1 ? 2 : 1;
        const otherPos = this.players[otherPlayer];
        if (row === otherPos.row && col === otherPos.col) {
            if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                this.bot.thinking = false;
            } else if (this.botMode === 'both') {
                const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                if (currentBot) currentBot.thinking = false;
            }
            this.showMessage('❌ Vous ne pouvez pas aller sur la case d\'un autre joueur !', 'error');
            setTimeout(() => this.clearMessage(), 2000);
            return;
        }
        
        if (this.isValidMove(currentPos.row, currentPos.col, row, col)) {
            this.players[this.currentPlayer] = { row, col };
            this.clearHighlights();
            
            if (this.checkWin()) {
                // Réinitialiser botThinking si un bot a gagné
                if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                    this.bot.thinking = false;
                } else if (this.botMode === 'both') {
                    const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                    if (currentBot) currentBot.thinking = false;
                }
                this.showMessage(`🎉 Joueur ${this.currentPlayer} a gagné !`, 'winner');
                return;
            }
            
            // Vérifier que les deux joueurs peuvent toujours atteindre leur objectif
            if (!this.checkCurrentState()) {
                // Si un joueur est bloqué, annuler le mouvement (ne devrait jamais arriver avec un mouvement normal)
                this.players[this.currentPlayer] = currentPos;
                if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                    this.bot.thinking = false;
                } else if (this.botMode === 'both') {
                    const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                    if (currentBot) currentBot.thinking = false;
                }
                this.showMessage('❌ ERREUR : Ce mouvement créerait une configuration invalide !', 'error');
                setTimeout(() => this.clearMessage(), 3000);
                return;
            }
            
            // Réinitialiser botThinking avant de changer de joueur (le bot a terminé son tour)
            if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                this.bot.thinking = false;
                this.clearMessage(); // Effacer le message "Le bot réfléchit..."
            } else if (this.botMode === 'both') {
                const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                if (currentBot) {
                    currentBot.thinking = false;
                    this.clearMessage();
                }
            }
            
            this.switchPlayer();
            this.updateDisplay();
        } else {
            if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                this.bot.thinking = false;
            } else if (this.botMode === 'both') {
                const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                if (currentBot) currentBot.thinking = false;
            }
            this.showMessage('Mouvement invalide !', 'error');
            setTimeout(() => this.clearMessage(), 2000);
        }
    }

    handleWallPlacement(row, col) {
        // Vérifier que les coordonnées sont valides
        if (row < 0 || row >= this.boardSize || col < 0 || col >= this.boardSize) {
            if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                this.bot.thinking = false;
            } else if (this.botMode === 'both') {
                const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                if (currentBot) currentBot.thinking = false;
            }
            this.showMessage('❌ Coordonnées invalides !', 'error');
            setTimeout(() => this.clearMessage(), 2000);
            return;
        }
        
        if (this.walls[this.currentPlayer] === 0) {
            if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                this.bot.thinking = false;
            } else if (this.botMode === 'both') {
                const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                if (currentBot) currentBot.thinking = false;
            }
            this.showMessage('Vous n\'avez plus de murs !', 'error');
            setTimeout(() => this.clearMessage(), 2000);
            return;
        }

        // Déterminer l'orientation du mur en fonction de la position
        // Les murs sont placés entre les cases
        // On détecte si on est plus proche d'un bord horizontal ou vertical
        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        if (!cell) {
            if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                this.bot.thinking = false;
            } else if (this.botMode === 'both') {
                const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                if (currentBot) currentBot.thinking = false;
            }
            return;
        }

        // Pour simplifier, on place un mur horizontal si on clique sur la moitié supérieure de la case
        // et vertical si on clique sur la moitié inférieure
        // En pratique, on utilise la position de la souris ou on alterne
        const orientation = this.wallPreviewOrientation || 'horizontal';
        
        // Les murs horizontaux bloquent les déplacements verticaux (haut/bas)
        // Les murs verticaux bloquent les déplacements horizontaux (gauche/droite)
        const wallKey = `${row}-${col}-${orientation === 'horizontal' ? 'h' : 'v'}`;
        
        // Vérifier les limites du plateau
        if (orientation === 'horizontal' && col >= this.boardSize - 1) {
            if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                this.bot.thinking = false;
            } else if (this.botMode === 'both') {
                const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                if (currentBot) currentBot.thinking = false;
            }
            this.showMessage('Mur trop proche du bord !', 'error');
            setTimeout(() => this.clearMessage(), 2000);
            return;
        }
        if (orientation === 'vertical' && row >= this.boardSize - 1) {
            if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                this.bot.thinking = false;
            } else if (this.botMode === 'both') {
                const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                if (currentBot) currentBot.thinking = false;
            }
            this.showMessage('Mur trop proche du bord !', 'error');
            setTimeout(() => this.clearMessage(), 2000);
            return;
        }
        
        // Vérifier les collisions avec d'autres murs
        if (orientation === 'horizontal') {
            // Un mur horizontal à (row, col) s'étend de col à col+1 et bloque entre row et row+1
            // Il ne peut PAS chevaucher avec un autre mur horizontal sur la même rangée
            
            // Vérifier si un mur existe exactement à cette position
            if (this.horizontalWalls.has(wallKey)) {
                if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                    this.bot.thinking = false;
                } else if (this.botMode === 'both') {
                    const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                    if (currentBot) currentBot.thinking = false;
                }
                this.showMessage('Un mur existe déjà ici !', 'error');
                setTimeout(() => this.clearMessage(), 2000);
                return;
            }
            
            // Vérifier les chevauchements : un mur horizontal ne peut pas partager le même espace
            // Un mur horizontal à (row, col) occupe l'espace entre les intersections :
            // - Entre les colonnes col et col+1
            // - Entre les rangées row et row+1
            // 
            // Deux murs horizontaux se chevauchent si :
            // - Ils sont sur la même rangée (hRow === row)
            // - ET ils partagent un espace commun : hCol < col+1 ET hCol+1 > col
            // - MAIS PAS si hCol+1 === col (touche juste à gauche) ou hCol === col+1 (touche juste à droite)
            
            for (const [existingWallKey, existingPlayer] of this.horizontalWalls) {
                const parts = existingWallKey.split('-');
                const hRow = parseInt(parts[0]);
                const hCol = parseInt(parts[1]);
                
                // IMPORTANT : Un mur horizontal à (hRow, hCol) occupe col hCol à hCol+1, rangées hRow à hRow+1
                // Un mur horizontal à (row, col) occupe col col à col+1, rangées row à row+1
                // 
                // Ils se touchent aux extrémités (AUTORISÉ) si :
                // - hCol === col ET hRow + 1 === row : touche en bas (même colonne, rangée adjacente) → AUTORISÉ
                // - hCol === col ET hRow === row + 1 : touche en haut (même colonne, rangée adjacente) → AUTORISÉ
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
                    if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                        this.bot.thinking = false;
                    } else if (this.botMode === 'both') {
                        const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                        if (currentBot) currentBot.thinking = false;
                    }
                    this.showMessage('❌ Ce mur chevaucherait un mur horizontal existant !', 'error');
                    setTimeout(() => this.clearMessage(), 2000);
                    return;
                }
                
                // Sinon, vérifier si colonnes ET rangées se chevauchent (même partiellement)
                const colOverlapsPartial = (hCol < col + 1 && hCol + 1 > col);
                const rowOverlapsPartial = (hRow < row + 1 && hRow + 1 > row);
                const reallyOverlaps = colOverlapsPartial && rowOverlapsPartial;
                
                if (reallyOverlaps) {
                    if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                        this.bot.thinking = false;
                    } else if (this.botMode === 'both') {
                        const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                        if (currentBot) currentBot.thinking = false;
                    }
                    this.showMessage('❌ Ce mur chevaucherait un mur horizontal existant !', 'error');
                    setTimeout(() => this.clearMessage(), 2000);
                    return;
                }
            }
            
            // Vérifier les collisions avec les murs verticaux existants
            // Un mur horizontal à (row, col) occupe l'espace entre :
            // - Colonnes col et col+1
            // - Rangées row et row+1
            // 
            // Un mur vertical à (vRow, vCol) occupe l'espace entre :
            // - Rangées vRow et vRow+1
            // - Colonnes vCol et vCol+1
            //
            // Ils se chevauchent si :
            // - vRow === row ET vCol === col : même position exacte → INTERDIT
            //
            // Ils se touchent aux extrémités (autorisé) si :
            // - vCol === col ET (vRow === row-1 OU vRow === row+1) : touche à gauche → AUTORISÉ
            // - vCol === col+1 ET (vRow === row-1 OU vRow === row+1) : touche à droite → AUTORISÉ
            // - vRow === row ET (vCol === col-1 OU vCol === col+1) : touche en haut/bas → AUTORISÉ
            
            for (const [wallKey, player] of this.verticalWalls) {
                const parts = wallKey.split('-');
                const vRow = parseInt(parts[0]);
                const vCol = parseInt(parts[1]);
                
                // Vérifier si ce mur vertical chevauche le mur horizontal qu'on veut placer
                // Ils se chevauchent si même position exacte
                if (vRow === row && vCol === col) {
                    if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                        this.bot.thinking = false;
                    } else if (this.botMode === 'both') {
                        const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                        if (currentBot) currentBot.thinking = false;
                    }
                    this.showMessage('❌ Un mur vertical chevaucherait ce mur horizontal !', 'error');
                    setTimeout(() => this.clearMessage(), 2000);
                    return;
                }
                // Sinon, ils se touchent aux extrémités → AUTORISÉ
            }
        } else {
            // Un mur vertical à (row, col) s'étend de row à row+1 et bloque entre col et col+1
            // Il ne peut PAS chevaucher avec un autre mur vertical sur la même colonne
            
            if (this.verticalWalls.has(wallKey)) {
                if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                    this.bot.thinking = false;
                } else if (this.botMode === 'both') {
                    const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                    if (currentBot) currentBot.thinking = false;
                }
                this.showMessage('Un mur existe déjà ici !', 'error');
                setTimeout(() => this.clearMessage(), 2000);
                return;
            }
            
            // Vérifier les chevauchements : un mur vertical ne peut pas partager le même espace
            // Un mur vertical à (row, col) occupe l'espace entre :
            // - Rangées row et row+1
            // - Colonnes col et col+1
            // 
            // Deux murs verticaux se chevauchent si :
            // - Ils sont sur la même colonne (vCol === col)
            // - ET ils partagent un espace commun : vRow < row+1 ET vRow+1 > row
            // - MAIS PAS si vRow+1 === row (touche juste en haut) ou vRow === row+1 (touche juste en bas)
            
            for (const [existingWallKey, existingPlayer] of this.verticalWalls) {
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
                    if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                        this.bot.thinking = false;
                    } else if (this.botMode === 'both') {
                        const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                        if (currentBot) currentBot.thinking = false;
                    }
                    this.showMessage('❌ Ce mur chevaucherait un mur vertical existant !', 'error');
                    setTimeout(() => this.clearMessage(), 2000);
                    return;
                }
            }
            
            // Vérifier les collisions avec les murs horizontaux existants
            // Un mur vertical à (row, col) occupe l'espace entre :
            // - Rangées row et row+1
            // - Colonnes col et col+1
            // 
            // Un mur horizontal à (hRow, hCol) occupe l'espace entre :
            // - Colonnes hCol et hCol+1
            // - Rangées hRow et hRow+1
            //
            // Ils se chevauchent si :
            // - hRow === row ET hCol === col : même position exacte → INTERDIT
            //
            // Ils se touchent aux extrémités (autorisé) si :
            // - hCol === col ET (hRow === row-1 OU hRow === row+1) : touche à gauche → AUTORISÉ
            // - hCol === col+1 ET (hRow === row-1 OU hRow === row+1) : touche à droite → AUTORISÉ
            // - hRow === row ET (hCol === col-1 OU hCol === col+1) : touche en haut/bas → AUTORISÉ
            
            for (const [wallKey, player] of this.horizontalWalls) {
                const parts = wallKey.split('-');
                const hRow = parseInt(parts[0]);
                const hCol = parseInt(parts[1]);
                
                // Vérifier si ce mur horizontal chevauche le mur vertical qu'on veut placer
                // Ils se chevauchent si même position exacte
                if (hRow === row && hCol === col) {
                    if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                        this.bot.thinking = false;
                    } else if (this.botMode === 'both') {
                        const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                        if (currentBot) currentBot.thinking = false;
                    }
                    this.showMessage('❌ Un mur horizontal chevaucherait ce mur vertical !', 'error');
                    setTimeout(() => this.clearMessage(), 2000);
                    return;
                }
                // Sinon, ils se touchent aux extrémités → AUTORISÉ
            }
        }

        // Vérifier si le placement bloque complètement un joueur
        // Cette vérification est CRITIQUE : on ne peut jamais bloquer complètement un joueur
        if (this.wouldBlockPath(row, col, orientation)) {
            if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                this.bot.thinking = false;
            } else if (this.botMode === 'both') {
                const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                if (currentBot) currentBot.thinking = false;
            }
            this.showMessage('❌ Ce mur bloquerait complètement un joueur ! Vous devez toujours laisser un chemin.', 'error');
            setTimeout(() => this.clearMessage(), 3000);
            return;
        }

        if (orientation === 'horizontal') {
            this.horizontalWalls.set(wallKey, this.currentPlayer);
        } else {
            this.verticalWalls.set(wallKey, this.currentPlayer);
        }
        
        this.walls[this.currentPlayer]--;
        
        // Vérifier l'état après le placement (sécurité supplémentaire)
        if (!this.checkCurrentState()) {
            // Si un joueur est bloqué, annuler le placement
            if (orientation === 'horizontal') {
                this.horizontalWalls.delete(wallKey);
            } else {
                this.verticalWalls.delete(wallKey);
            }
            this.walls[this.currentPlayer]++;
            if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
                this.bot.thinking = false;
            } else if (this.botMode === 'both') {
                const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                if (currentBot) currentBot.thinking = false;
            }
            this.showMessage('❌ ERREUR : Ce placement a créé une configuration invalide !', 'error');
            setTimeout(() => this.clearMessage(), 3000);
            return;
        }
        
        // Réinitialiser botThinking avant de changer de joueur (le bot a terminé son tour)
        if (this.botMode === true && this.currentPlayer === 2 && this.bot) {
            this.bot.thinking = false;
            this.clearMessage(); // Effacer le message "Le bot réfléchit..."
        } else if (this.botMode === 'both') {
            const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
            if (currentBot) {
                currentBot.thinking = false;
                this.clearMessage();
            }
        }
        
        this.switchPlayer();
        this.updateDisplay();
    }

    wouldBlockPath(row, col, orientation) {
        // Vérification : on teste si chaque joueur peut encore atteindre son objectif
        // On simule le placement du mur et on vérifie si les deux joueurs peuvent toujours gagner
        const testHWalls = orientation === 'horizontal' 
            ? new Map([...this.horizontalWalls, [`${row}-${col}-h`, this.currentPlayer]])
            : new Map([...this.horizontalWalls]);
        
        const testVWalls = orientation === 'vertical'
            ? new Map([...this.verticalWalls, [`${row}-${col}-v`, this.currentPlayer]])
            : new Map([...this.verticalWalls]);
        
        // Vérifier pour le joueur 1 (doit atteindre la ligne 8)
        const player1CanReach = this.canReachGoal(1, testHWalls, testVWalls);
        if (!player1CanReach) {
            return true;
        }
        
        // Vérifier pour le joueur 2 (doit atteindre la ligne 0)
        const player2CanReach = this.canReachGoal(2, testHWalls, testVWalls);
        if (!player2CanReach) {
            return true;
        }
        
        return false;
    }
    
    // Fonction utilitaire pour vérifier l'état actuel du jeu
    // Vérifie que chaque joueur peut toujours atteindre son objectif
    checkCurrentState() {
        // Vérifier le joueur 1 (rouge) - doit atteindre la ligne 8 (bas)
        const player1CanReach = this.canReachGoal(1, this.horizontalWalls, this.verticalWalls);
        if (!player1CanReach) {
            console.error('ERREUR : Le joueur 1 (rouge) ne peut pas atteindre le bas !');
            this.showMessage('⚠️ ERREUR : Le joueur 1 (rouge) est bloqué ! Il ne peut pas atteindre le bas du plateau.', 'error');
            return false;
        }
        
        // Vérifier le joueur 2 (bleu/teal) - doit atteindre la ligne 0 (haut)
        const player2CanReach = this.canReachGoal(2, this.horizontalWalls, this.verticalWalls);
        if (!player2CanReach) {
            console.error('ERREUR : Le joueur 2 (bleu) ne peut pas atteindre le haut !');
            this.showMessage('⚠️ ERREUR : Le joueur 2 (bleu) est bloqué ! Il ne peut pas atteindre le haut du plateau.', 'error');
            return false;
        }
        
        return true;
    }
    
    // Vérifier au début de chaque tour
    checkTurnStart() {
        // Vérifier que le joueur actuel peut toujours atteindre son objectif
        const currentPlayerGoal = this.currentPlayer === 1 ? 8 : 0;
        const canReach = this.canReachGoal(this.currentPlayer, this.horizontalWalls, this.verticalWalls);
        
        if (!canReach) {
            const playerName = this.currentPlayer === 1 ? 'rouge' : 'bleu';
            const direction = this.currentPlayer === 1 ? 'bas' : 'haut';
            console.error(`ERREUR : Le joueur ${this.currentPlayer} (${playerName}) ne peut pas atteindre le ${direction} !`);
            this.showMessage(`⚠️ ERREUR : Le joueur ${this.currentPlayer} (${playerName}) ne peut pas atteindre le ${direction} !`, 'error');
            return false;
        }
        
        return true;
    }

    canReachGoal(player, hWalls, vWalls) {
        // Utiliser BFS (Breadth-First Search) pour vérifier si le joueur peut atteindre son objectif
        // Le joueur 1 (rouge) doit atteindre la ligne 8 (bas)
        // Le joueur 2 (bleu) doit atteindre la ligne 0 (haut)
        const start = this.players[player];
        const goalRow = player === 1 ? 8 : 0;
        const visited = new Set();
        const queue = [[start.row, start.col]];
        visited.add(`${start.row}-${start.col}`);

        while (queue.length > 0) {
            const [r, c] = queue.shift();
            
            // Vérifier si on a atteint l'objectif (n'importe quelle case de la ligne cible)
            if (r === goalRow) {
                return true; // Chemin trouvé !
            }

            // Essayer les 4 directions possibles
            const directions = [
                [0, 1],   // Droite
                [0, -1],  // Gauche
                [1, 0],   // Bas
                [-1, 0]   // Haut
            ];

            for (const [dr, dc] of directions) {
                const nr = r + dr;
                const nc = c + dc;
                const key = `${nr}-${nc}`;

                // Vérifier les limites du plateau
                if (nr < 0 || nr >= this.boardSize || nc < 0 || nc >= this.boardSize) continue;
                
                // Vérifier si déjà visité
                if (visited.has(key)) continue;
                
                // Vérifier si le mouvement est possible (pas de mur bloquant)
                if (!this.canMove(r, c, nr, nc, hWalls, vWalls)) continue;

                // Ajouter à la queue pour exploration
                visited.add(key);
                queue.push([nr, nc]);
            }
        }

        // Aucun chemin trouvé vers l'objectif
        // Le joueur est bloqué et ne peut pas gagner
        return false;
    }

    canMove(fromRow, fromCol, toRow, toCol, hWalls, vWalls) {
        // Convertir les Maps en Sets pour la vérification (on ne se soucie que de l'existence, pas du propriétaire)
        const hWallsSet = hWalls instanceof Map ? new Set(hWalls.keys()) : hWalls;
        const vWallsSet = vWalls instanceof Map ? new Set(vWalls.keys()) : vWalls;
        // Vérifier que c'est un mouvement adjacent (une seule case)
        const rowDiff = Math.abs(toRow - fromRow);
        const colDiff = Math.abs(toCol - fromCol);
        
        if (rowDiff + colDiff !== 1) {
            return false; // Pas un mouvement adjacent
        }

        // Vérifier les murs horizontaux (bloquent les déplacements verticaux)
        if (fromRow !== toRow) {
            // Déplacement vertical (haut ou bas)
            // Un mur horizontal à (row, col) bloque le passage vertical entre row et row+1
            // et s'étend horizontalement sur les colonnes col et col+1
            const minRow = Math.min(fromRow, toRow);
            const col = fromCol;
            
            // Vérifier tous les murs horizontaux qui pourraient bloquer ce passage
            // Un mur horizontal à (minRow, wallCol) bloque entre minRow et minRow+1
            // et couvre les colonnes wallCol et wallCol+1
            // Donc il bloque si col est dans [wallCol, wallCol+1]
            for (let wallCol = 0; wallCol < this.boardSize - 1; wallCol++) {
                const wallKey = `${minRow}-${wallCol}-h`;
                if (hWallsSet.has(wallKey)) {
                    // Ce mur bloque si la colonne actuelle est dans la plage [wallCol, wallCol+1]
                    if (col >= wallCol && col <= wallCol + 1) {
                        return false; // Mur bloque
                    }
                }
            }
        }

        // Vérifier les murs verticaux (bloquent les déplacements horizontaux)
        if (fromCol !== toCol) {
            // Déplacement horizontal (gauche ou droite)
            // Un mur vertical à (row, col) bloque le passage horizontal entre col et col+1
            // et s'étend verticalement sur les lignes row et row+1
            const minCol = Math.min(fromCol, toCol);
            const row = fromRow;
            
            // Vérifier tous les murs verticaux qui pourraient bloquer ce passage
            // Un mur vertical à (wallRow, minCol) bloque entre minCol et minCol+1
            // et couvre les lignes wallRow et wallRow+1
            // Donc il bloque si row est dans [wallRow, wallRow+1]
            for (let wallRow = 0; wallRow < this.boardSize - 1; wallRow++) {
                const wallKey = `${wallRow}-${minCol}-v`;
                if (vWallsSet.has(wallKey)) {
                    // Ce mur bloque si la ligne actuelle est dans la plage [wallRow, wallRow+1]
                    if (row >= wallRow && row <= wallRow + 1) {
                        return false; // Mur bloque
                    }
                }
            }
        }

        return true;
    }

    isValidMove(fromRow, fromCol, toRow, toCol) {
        // VÉRIFICATION PRIORITAIRE : On ne peut jamais aller sur la case d'un autre joueur
        const otherPlayer = this.currentPlayer === 1 ? 2 : 1;
        const otherPos = this.players[otherPlayer];
        
        if (toRow === otherPos.row && toCol === otherPos.col) {
            return false; // Ne peut pas aller sur la case de l'adversaire
        }
        
        // Vérifier que la case de destination est adjacente
        const rowDiff = Math.abs(toRow - fromRow);
        const colDiff = Math.abs(toCol - fromCol);
        
        // Mouvement normal (une case) - vérifier les murs
        if (rowDiff === 1 && colDiff === 0) {
            // Déplacement vertical - vérifier les murs horizontaux
            return this.canMove(fromRow, fromCol, toRow, toCol, this.horizontalWalls, this.verticalWalls);
        }
        if (rowDiff === 0 && colDiff === 1) {
            // Déplacement horizontal - vérifier les murs verticaux
            return this.canMove(fromRow, fromCol, toRow, toCol, this.horizontalWalls, this.verticalWalls);
        }

        // Saut par-dessus un adversaire ou mouvement vers une case adjacente à l'adversaire

        // Vérifier si l'adversaire est adjacent (une case de distance)
        const otherRowDiff = Math.abs(fromRow - otherPos.row);
        const otherColDiff = Math.abs(fromCol - otherPos.col);
        const isAdjacentToOpponent = (otherRowDiff === 1 && otherColDiff === 0) || (otherRowDiff === 0 && otherColDiff === 1);

        if (isAdjacentToOpponent) {
            // Saut en ligne droite par-dessus l'adversaire (2 cases)
            if (rowDiff === 2 && colDiff === 0 && fromCol === otherPos.col) {
                const middleRow = (fromRow + toRow) / 2;
                if (middleRow === otherPos.row) {
                    // Vérifier qu'il n'y a pas de mur entre la position de départ et l'adversaire
                    if (!this.canMove(fromRow, fromCol, otherPos.row, otherPos.col, this.horizontalWalls, this.verticalWalls)) {
                        return false;
                    }
                    // Vérifier qu'il n'y a pas de mur entre l'adversaire et la destination (derrière l'adversaire)
                    if (!this.canMove(otherPos.row, otherPos.col, toRow, toCol, this.horizontalWalls, this.verticalWalls)) {
                        return false;
                    }
                    return true;
                }
            }
            if (rowDiff === 0 && colDiff === 2 && fromRow === otherPos.row) {
                const middleCol = (fromCol + toCol) / 2;
                if (middleCol === otherPos.col) {
                    // Vérifier qu'il n'y a pas de mur entre la position de départ et l'adversaire
                    if (!this.canMove(fromRow, fromCol, otherPos.row, otherPos.col, this.horizontalWalls, this.verticalWalls)) {
                        return false;
                    }
                    // Vérifier qu'il n'y a pas de mur entre l'adversaire et la destination (derrière l'adversaire)
                    if (!this.canMove(otherPos.row, otherPos.col, toRow, toCol, this.horizontalWalls, this.verticalWalls)) {
                        return false;
                    }
                    return true;
                }
            }

            // Mouvement vers une case adjacente à l'adversaire
            // La case de destination doit être adjacente à l'adversaire
            const toOtherRowDiff = Math.abs(toRow - otherPos.row);
            const toOtherColDiff = Math.abs(toCol - otherPos.col);
            const isAdjacentToOpponentFromDestination = (toOtherRowDiff === 1 && toOtherColDiff === 0) || 
                                                         (toOtherRowDiff === 0 && toOtherColDiff === 1);
            
            if (isAdjacentToOpponentFromDestination) {
                // On peut se déplacer vers une case adjacente à l'adversaire
                // Vérifier que le mouvement est possible (pas de mur bloquant)
                // Seulement les mouvements horizontaux ou verticaux (pas de diagonale)
                if ((rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1)) {
                    return this.canMove(fromRow, fromCol, toRow, toCol, this.horizontalWalls, this.verticalWalls);
                }
            }
        }

        return false;
    }

    handleCellHover(row, col) {
        if (this.mode === 'move') {
            const currentPos = this.players[this.currentPlayer];
            if (this.isValidMove(currentPos.row, currentPos.col, row, col)) {
                const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
                if (cell && !cell.classList.contains('occupied')) {
                    cell.classList.add('valid-move');
                }
            }
        } else {
            // Afficher un aperçu du mur avec l'orientation sélectionnée
            const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
            // Ne pas afficher la prévisualisation sur les cases occupées
            if (cell && !cell.classList.contains('occupied')) {
                // Vérifier aussi que ce n'est pas la position d'un joueur
                const isPlayer1Pos = row === this.players[1].row && col === this.players[1].col;
                const isPlayer2Pos = row === this.players[2].row && col === this.players[2].col;
                if (isPlayer1Pos || isPlayer2Pos) return;
                // Vérifier que le placement est valide avant d'afficher la prévisualisation
                const orientation = this.wallPreviewOrientation;
                
                // Vérifier les limites
                if (orientation === 'horizontal' && col >= this.boardSize - 1) return;
                if (orientation === 'vertical' && row >= this.boardSize - 1) return;
                
                // Vérifier les collisions
                const wallKey = `${row}-${col}-${orientation === 'horizontal' ? 'h' : 'v'}`;
                let canPlace = true;
                let reason = '';
                
                if (orientation === 'horizontal') {
                    // Vérifier si un mur existe exactement à cette position
                    if (this.horizontalWalls.has(wallKey)) {
                        canPlace = false;
                        reason = 'collision';
                    }
                    
                    // Vérifier les chevauchements réels (pas juste les extrémités)
                    if (canPlace) {
                        for (const [existingWallKey, existingPlayer] of this.horizontalWalls) {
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
                                canPlace = false;
                                reason = 'collision';
                                break;
                            }
                            
                            // Sinon, vérifier si colonnes ET rangées se chevauchent (même partiellement)
                            const colOverlapsPartial = (hCol < col + 1 && hCol + 1 > col);
                            const rowOverlapsPartial = (hRow < row + 1 && hRow + 1 > row);
                            const reallyOverlaps = colOverlapsPartial && rowOverlapsPartial;
                            
                            if (reallyOverlaps) {
                                canPlace = false;
                                reason = 'collision';
                                break;
                            }
                        }
                        
                        // Vérifier les collisions avec les murs verticaux
                        for (const [wallKey, player] of this.verticalWalls) {
                            const parts = wallKey.split('-');
                            const vRow = parseInt(parts[0]);
                            const vCol = parseInt(parts[1]);
                            
                            // Ils se chevauchent si même position exacte
                            if (vRow === row && vCol === col) {
                                canPlace = false;
                                reason = 'collision';
                                break;
                            }
                        }
                    }
                    // Vérifier qu'il n'y a pas de mur vertical qui traverse ce mur horizontal
                    if (canPlace) {
                        for (const [wallKey, player] of this.verticalWalls) {
                            const parts = wallKey.split('-');
                            const vRow = parseInt(parts[0]);
                            const vCol = parseInt(parts[1]);
                            
                            if (vCol === col || vCol === col + 1) {
                                // Un mur vertical traverse un mur horizontal seulement si vCol === col ET vRow === row
                                const crosses = (vCol === col && vRow === row);
                                
                                if (crosses) {
                                    canPlace = false;
                                    reason = 'collision';
                                    break;
                                }
                            }
                        }
                    }
                } else {
                    // Vérifier si un mur existe exactement à cette position
                    if (this.verticalWalls.has(wallKey)) {
                        canPlace = false;
                        reason = 'collision';
                    }
                    
                    // Vérifier les chevauchements réels (pas juste les extrémités)
                    if (canPlace) {
                        for (const [existingWallKey, existingPlayer] of this.verticalWalls) {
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
                                reason = 'collision';
                                break;
                            }
                        }
                        
                        // Vérifier les collisions avec les murs horizontaux
                        for (const [wallKey, player] of this.horizontalWalls) {
                            const parts = wallKey.split('-');
                            const hRow = parseInt(parts[0]);
                            const hCol = parseInt(parts[1]);
                            
                            // Ils se chevauchent si même position exacte
                            if (hRow === row && hCol === col) {
                                canPlace = false;
                                reason = 'collision';
                                break;
                            }
                        }
                    }
                }
                
                // Vérifier si le mur bloquerait un joueur
                if (canPlace && this.wouldBlockPath(row, col, orientation)) {
                    canPlace = false;
                    reason = 'block';
                }
                
                if (canPlace) {
                    // Prévisualiser le mur comme une ligne entre les cases
                    if (orientation === 'horizontal') {
                        // Mur horizontal : ligne entre row et row+1, de col à col+1
                        // Bordure inférieure sur la ligne supérieure
                        for (let i = 0; i < 2 && col + i < this.boardSize; i++) {
                            const previewCell = document.querySelector(`[data-row="${row}"][data-col="${col + i}"]`);
                            // Vérifier que la case n'est pas occupée par un joueur
                            const isPlayer1Pos = row === this.players[1].row && (col + i) === this.players[1].col;
                            const isPlayer2Pos = row === this.players[2].row && (col + i) === this.players[2].col;
                            if (previewCell && !previewCell.classList.contains('occupied') && !isPlayer1Pos && !isPlayer2Pos) {
                                previewCell.classList.add('wall-preview', 'horizontal');
                            }
                        }
                        // Bordure supérieure sur la ligne inférieure
                        if (row + 1 < this.boardSize) {
                            for (let i = 0; i < 2 && col + i < this.boardSize; i++) {
                                const previewCell = document.querySelector(`[data-row="${row + 1}"][data-col="${col + i}"]`);
                                // Vérifier que la case n'est pas occupée par un joueur
                                const isPlayer1Pos = (row + 1) === this.players[1].row && (col + i) === this.players[1].col;
                                const isPlayer2Pos = (row + 1) === this.players[2].row && (col + i) === this.players[2].col;
                                if (previewCell && !previewCell.classList.contains('occupied') && !isPlayer1Pos && !isPlayer2Pos) {
                                    previewCell.classList.add('wall-preview', 'horizontal-top');
                                }
                            }
                        }
                    } else {
                        // Mur vertical : ligne entre col et col+1, de row à row+1
                        // Bordure droite sur la colonne gauche
                        for (let i = 0; i < 2 && row + i < this.boardSize; i++) {
                            const previewCell = document.querySelector(`[data-row="${row + i}"][data-col="${col}"]`);
                            // Vérifier que la case n'est pas occupée par un joueur
                            const isPlayer1Pos = (row + i) === this.players[1].row && col === this.players[1].col;
                            const isPlayer2Pos = (row + i) === this.players[2].row && col === this.players[2].col;
                            if (previewCell && !previewCell.classList.contains('occupied') && !isPlayer1Pos && !isPlayer2Pos) {
                                previewCell.classList.add('wall-preview', 'vertical');
                            }
                        }
                        // Bordure gauche sur la colonne droite
                        if (col + 1 < this.boardSize) {
                            for (let i = 0; i < 2 && row + i < this.boardSize; i++) {
                                const previewCell = document.querySelector(`[data-row="${row + i}"][data-col="${col + 1}"]`);
                                // Vérifier que la case n'est pas occupée par un joueur
                                const isPlayer1Pos = (row + i) === this.players[1].row && (col + 1) === this.players[1].col;
                                const isPlayer2Pos = (row + i) === this.players[2].row && (col + 1) === this.players[2].col;
                                if (previewCell && !previewCell.classList.contains('occupied') && !isPlayer1Pos && !isPlayer2Pos) {
                                    previewCell.classList.add('wall-preview', 'vertical-left');
                                }
                            }
                        }
                    }
                } else if (reason === 'block') {
                    // Afficher une prévisualisation rouge pour indiquer que c'est bloqué
                    // Mais ne pas l'afficher sur les cases occupées par des joueurs
                    if (orientation === 'horizontal') {
                        // Bordure inférieure sur la ligne supérieure
                        for (let i = 0; i < 2 && col + i < this.boardSize; i++) {
                            const previewCell = document.querySelector(`[data-row="${row}"][data-col="${col + i}"]`);
                            const isPlayer1Pos = row === this.players[1].row && (col + i) === this.players[1].col;
                            const isPlayer2Pos = row === this.players[2].row && (col + i) === this.players[2].col;
                            if (previewCell && !isPlayer1Pos && !isPlayer2Pos) {
                                previewCell.classList.add('wall-preview', 'horizontal', 'invalid');
                            }
                        }
                        // Bordure supérieure sur la ligne inférieure
                        if (row + 1 < this.boardSize) {
                            for (let i = 0; i < 2 && col + i < this.boardSize; i++) {
                                const previewCell = document.querySelector(`[data-row="${row + 1}"][data-col="${col + i}"]`);
                                const isPlayer1Pos = (row + 1) === this.players[1].row && (col + i) === this.players[1].col;
                                const isPlayer2Pos = (row + 1) === this.players[2].row && (col + i) === this.players[2].col;
                                if (previewCell && !isPlayer1Pos && !isPlayer2Pos) {
                                    previewCell.classList.add('wall-preview', 'horizontal-top', 'invalid');
                                }
                            }
                        }
                    } else {
                        // Bordure droite sur la colonne gauche
                        for (let i = 0; i < 2 && row + i < this.boardSize; i++) {
                            const previewCell = document.querySelector(`[data-row="${row + i}"][data-col="${col}"]`);
                            const isPlayer1Pos = (row + i) === this.players[1].row && col === this.players[1].col;
                            const isPlayer2Pos = (row + i) === this.players[2].row && col === this.players[2].col;
                            if (previewCell && !isPlayer1Pos && !isPlayer2Pos) {
                                previewCell.classList.add('wall-preview', 'vertical', 'invalid');
                            }
                        }
                        // Bordure gauche sur la colonne droite
                        if (col + 1 < this.boardSize) {
                            for (let i = 0; i < 2 && row + i < this.boardSize; i++) {
                                const previewCell = document.querySelector(`[data-row="${row + i}"][data-col="${col + 1}"]`);
                                const isPlayer1Pos = (row + i) === this.players[1].row && (col + 1) === this.players[1].col;
                                const isPlayer2Pos = (row + i) === this.players[2].row && (col + 1) === this.players[2].col;
                                if (previewCell && !isPlayer1Pos && !isPlayer2Pos) {
                                    previewCell.classList.add('wall-preview', 'vertical-left', 'invalid');
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    handleCellLeave(row, col) {
        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        if (cell) {
            // En mode déplacement, ne pas supprimer valid-move (les cases doivent rester visibles)
            // En mode mur, supprimer seulement les prévisualisations
            if (this.mode === 'wall') {
                cell.classList.remove('wall-preview', 'horizontal', 'horizontal-top', 'vertical', 'vertical-left', 'invalid');
            }
            // Ne pas supprimer valid-move ici, elle doit rester visible
        }
        
        // Nettoyer aussi les cases adjacentes pour les prévisualisations de murs
        if (this.mode === 'wall') {
            const orientation = this.wallPreviewOrientation;
            if (orientation === 'horizontal') {
                // Nettoyer la ligne supérieure
                for (let i = 0; i < 2 && col + i < this.boardSize; i++) {
                    const previewCell = document.querySelector(`[data-row="${row}"][data-col="${col + i}"]`);
                    if (previewCell) {
                        previewCell.classList.remove('wall-preview', 'horizontal', 'horizontal-top', 'invalid');
                    }
                }
                // Nettoyer la ligne inférieure
                if (row + 1 < this.boardSize) {
                    for (let i = 0; i < 2 && col + i < this.boardSize; i++) {
                        const previewCell = document.querySelector(`[data-row="${row + 1}"][data-col="${col + i}"]`);
                        if (previewCell) {
                            previewCell.classList.remove('wall-preview', 'horizontal', 'horizontal-top', 'invalid');
                        }
                    }
                }
            } else if (orientation === 'vertical') {
                // Nettoyer la colonne gauche
                for (let i = 0; i < 2 && row + i < this.boardSize; i++) {
                    const previewCell = document.querySelector(`[data-row="${row + i}"][data-col="${col}"]`);
                    if (previewCell) {
                        previewCell.classList.remove('wall-preview', 'vertical', 'vertical-left', 'invalid');
                    }
                }
                // Nettoyer la colonne droite
                if (col + 1 < this.boardSize) {
                    for (let i = 0; i < 2 && row + i < this.boardSize; i++) {
                        const previewCell = document.querySelector(`[data-row="${row + i}"][data-col="${col + 1}"]`);
                        if (previewCell) {
                            previewCell.classList.remove('wall-preview', 'vertical', 'vertical-left', 'invalid');
                        }
                    }
                }
            }
        }
    }

    clearHighlights() {
        document.querySelectorAll('.valid-move, .wall-preview').forEach(cell => {
            cell.classList.remove('valid-move', 'wall-preview', 'horizontal', 'horizontal-top', 'vertical', 'vertical-left', 'invalid');
        });
    }

    checkWin() {
        if (this.currentPlayer === 1 && this.players[1].row === 8) {
            return true;
        }
        if (this.currentPlayer === 2 && this.players[2].row === 0) {
            return true;
        }
        return false;
    }

    switchPlayer() {
        this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
        
        // Réinitialiser le mode à "mouvement" par défaut pour chaque nouveau tour
        this.setMode('move');
        
        // Vérifier au début de chaque nouveau tour
        this.checkTurnStart();
        
        // Afficher les cases disponibles pour le nouveau joueur
        this.showValidMoves();
        
        // Si le bot est activé et c'est son tour, le faire jouer
        // (mais pas si on vient de reset ou d'initialiser)
        if (this.botMode === true && this.currentPlayer === 2 && this.bot && !this.bot.thinking) {
            // Mode Joueur vs Bot - seul le joueur 2 est un bot
            setTimeout(() => {
                if (this.botMode === true && this.currentPlayer === 2 && this.bot && !this.bot.thinking) {
                    this.bot.play();
                }
            }, 800);
        } else if (this.botMode === 'both') {
            // Mode Bot vs Bot - les deux joueurs sont des bots
            const currentBot = this.currentPlayer === 1 ? this.bot : this.bot2;
            if (currentBot && !currentBot.thinking) {
                setTimeout(() => {
                    const bot = this.currentPlayer === 1 ? this.bot : this.bot2;
                    if (this.botMode === 'both' && bot && !bot.thinking) {
                        bot.play();
                    }
                }, 800);
            }
        }
    }
    
    // Afficher toutes les cases disponibles pour le joueur actuel
    showValidMoves() {
        if (this.mode !== 'move') return;
        
        const currentPos = this.players[this.currentPlayer];
        
        // Parcourir toutes les cases du plateau
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                // Ignorer la case actuelle du joueur
                if (row === currentPos.row && col === currentPos.col) continue;
                
                // Vérifier si le mouvement est valide
                if (this.isValidMove(currentPos.row, currentPos.col, row, col)) {
                    const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
                    if (cell && !cell.classList.contains('occupied')) {
                        cell.classList.add('valid-move');
                    }
                }
            }
        }
    }

    updateDisplay() {
        // Mettre à jour le plateau
        this.initBoard();
        
        // Mettre à jour les murs (affichés comme des lignes entre les cases)
        // D'abord, nettoyer toutes les classes de mur et de couleur de toutes les cellules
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
        
        // Créer une map pour stocker la couleur de chaque bordure de cellule
        // Structure: "row-col-side" => player où side = 'top', 'bottom', 'left', 'right'
        const cellWallColors = new Map(); // key: "row-col-side" => player
        
        // Parcourir tous les murs horizontaux
        this.horizontalWalls.forEach((player, wallKey) => {
            const parts = wallKey.split('-');
            const row = parseInt(parts[0]);
            const col = parseInt(parts[1]);
            // Un mur horizontal bloque entre row et row+1, s'étend de col à col+1
            // Bordure inférieure sur la ligne row
            for (let i = 0; i < 2 && col + i < this.boardSize; i++) {
                const cellKey = `${row}-${col + i}`;
                const cell = document.querySelector(`[data-row="${row}"][data-col="${col + i}"]`);
                if (cell) {
                    cell.classList.add('wall-horizontal-bottom');
                    // Stocker la couleur pour cette bordure spécifique
                    cellWallColors.set(`${cellKey}-bottom`, player);
                }
            }
            // Bordure supérieure sur la ligne row+1
            if (row + 1 < this.boardSize) {
                for (let i = 0; i < 2 && col + i < this.boardSize; i++) {
                    const cellKey = `${row + 1}-${col + i}`;
                    const cell = document.querySelector(`[data-row="${row + 1}"][data-col="${col + i}"]`);
                    if (cell) {
                        cell.classList.add('wall-horizontal-top');
                        // Stocker la couleur pour cette bordure spécifique (MÊME couleur que bottom)
                        cellWallColors.set(`${cellKey}-top`, player);
                    }
                }
            }
        });

        // Parcourir tous les murs verticaux
        this.verticalWalls.forEach((player, wallKey) => {
            const parts = wallKey.split('-');
            const row = parseInt(parts[0]);
            const col = parseInt(parts[1]);
            // Un mur vertical bloque entre col et col+1, s'étend de row à row+1
            // Bordure droite sur la colonne col
            for (let i = 0; i < 2 && row + i < this.boardSize; i++) {
                const cellKey = `${row + i}-${col}`;
                const cell = document.querySelector(`[data-row="${row + i}"][data-col="${col}"]`);
                if (cell) {
                    cell.classList.add('wall-vertical-right');
                    // Stocker la couleur pour cette bordure spécifique
                    cellWallColors.set(`${cellKey}-right`, player);
                }
            }
            // Bordure gauche sur la colonne col+1
            if (col + 1 < this.boardSize) {
                for (let i = 0; i < 2 && row + i < this.boardSize; i++) {
                    const cellKey = `${row + i}-${col + 1}`;
                    const cell = document.querySelector(`[data-row="${row + i}"][data-col="${col + 1}"]`);
                    if (cell) {
                        cell.classList.add('wall-vertical-left');
                        // Stocker la couleur pour cette bordure spécifique (MÊME couleur que right)
                        cellWallColors.set(`${cellKey}-left`, player);
                    }
                }
            }
        });
        
        // Appliquer les couleurs : pour chaque cellule, déterminer quelle couleur utiliser pour chaque bordure
        // On groupe par cellule pour éviter les conflits
        const cellGroups = new Map(); // key: "row-col" => Set of { side, player }
        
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
        
        // Appliquer les couleurs cellule par cellule
        cellGroups.forEach((sideColors, cellKey) => {
            const [row, col] = cellKey.split('-').map(Number);
            const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
            
            if (cell) {
                // Pour chaque bordure de cette cellule, appliquer la couleur correspondante
                // On doit créer des classes spécifiques pour chaque combinaison bordure-couleur
                sideColors.forEach((player, side) => {
                    // Créer une classe spécifique pour cette bordure et ce joueur
                    const specificClass = `wall-${side}-player-${player}`;
                    cell.classList.add(specificClass);
                });
                
                // Aussi ajouter les classes générales pour le CSS existant
                // Mais seulement si toutes les bordures ont la même couleur
                const uniquePlayers = new Set(sideColors.values());
                if (uniquePlayers.size === 1) {
                    // Toutes les bordures ont la même couleur, on peut utiliser la classe générale
                    cell.classList.add(`wall-player-${Array.from(uniquePlayers)[0]}`);
                } else {
                    // Bordures de couleurs différentes, on doit utiliser les classes spécifiques
                    // Le CSS devra être mis à jour pour supporter wall-{side}-player-{player}
                }
            }
        });

        // Mettre à jour les informations des joueurs
        document.getElementById('walls1').textContent = this.walls[1];
        document.getElementById('walls2').textContent = this.walls[2];
        document.getElementById('currentPlayer').textContent = `Joueur ${this.currentPlayer}`;
        
        // Mettre à jour l'affichage du joueur actif
        document.getElementById('player1').classList.toggle('active', this.currentPlayer === 1);
        document.getElementById('player2').classList.toggle('active', this.currentPlayer === 2);
        
        // Afficher les cases disponibles pour le joueur actuel
        if (this.mode === 'move') {
            this.showValidMoves();
        }
        
        // Vérifier l'état actuel du jeu à chaque mise à jour
        // S'assurer que les deux joueurs peuvent toujours atteindre leur objectif
        this.checkCurrentState();
        
        // Mettre à jour la barre de statistiques
        this.updateEvaluationBar();
    }
    
    // Calcule la distance minimale vers l'objectif (BFS) - similaire à celle du bot
    calculateDistanceToGoal(player) {
        const start = this.players[player];
        const goalRow = player === 1 ? 8 : 0;
        const visited = new Set();
        const queue = [[start.row, start.col, 0]];
        visited.add(`${start.row}-${start.col}`);
        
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
                if (!this.canMove(r, c, nr, nc, this.horizontalWalls, this.verticalWalls)) continue;
                
                visited.add(key);
                queue.push([nr, nc, dist + 1]);
            }
        }
        
        return Infinity; // Pas de chemin trouvé
    }
    
    // Calcule le nombre de chemins alternatifs vers l'objectif (robustesse)
    // Version optimisée : compte les directions possibles depuis la position actuelle
    countAlternativePaths(player) {
        const pos = this.players[player];
        const goalRow = player === 1 ? 8 : 0;
        const directionToGoal = goalRow > pos.row ? 1 : -1; // 1 = vers le bas, -1 = vers le haut
        
        let pathCount = 0;
        const directions = [[directionToGoal, 0], [0, 1], [0, -1]]; // Vers l'objectif, gauche, droite
        
        for (const [dr, dc] of directions) {
            const nr = pos.row + dr;
            const nc = pos.col + dc;
            
            if (nr >= 0 && nr < this.boardSize && nc >= 0 && nc < this.boardSize) {
                if (this.canMove(pos.row, pos.col, nr, nc, this.horizontalWalls, this.verticalWalls)) {
                    pathCount++;
                }
            }
        }
        
        // Bonus si on peut avancer directement vers l'objectif
        const canMoveForward = pathCount > 0 && directions[0][0] === directionToGoal;
        return pathCount + (canMoveForward ? 1 : 0); // Bonus pour chemin direct
    }
    
    // Estime la capacité de bloquer l'adversaire avec les murs restants
    estimateBlockingPotential(player, opponent) {
        const opponentPos = this.players[opponent];
        const opponentGoalRow = opponent === 1 ? 8 : 0;
        const currentDistance = this.calculateDistanceToGoal(opponent);
        const wallsAvailable = this.walls[player];
        
        if (wallsAvailable === 0 || currentDistance === Infinity) return 0;
        
        // Estimer combien de murs sont nécessaires pour augmenter significativement la distance
        // Plus la distance actuelle est petite, moins de murs sont nécessaires pour bloquer
        const blockingEfficiency = currentDistance <= 2 ? 1.5 : currentDistance <= 4 ? 1.2 : 1.0;
        return wallsAvailable * blockingEfficiency;
    }
    
    // Calcule l'évaluation de la position (probabilité de victoire pour chaque joueur)
    calculateEvaluation() {
        const distance1 = this.calculateDistanceToGoal(1);
        const distance2 = this.calculateDistanceToGoal(2);
        const walls1 = this.walls[1];
        const walls2 = this.walls[2];
        
        // Si un joueur ne peut pas atteindre son objectif, l'autre gagne
        if (distance1 === Infinity && distance2 === Infinity) {
            return { percent1: 50, percent2: 50, distance1: '∞', distance2: '∞', walls1, walls2 };
        }
        if (distance1 === Infinity) {
            return { percent1: 5, percent2: 95, distance1: '∞', distance2: distance2, walls1, walls2 };
        }
        if (distance2 === Infinity) {
            return { percent1: 95, percent2: 5, distance1: distance1, distance2: '∞', walls1, walls2 };
        }
        
        // AVANTAGE DE DISTANCE (facteur principal) - Score exponentiel
        const maxDistance = 8;
        const distanceScore1 = Math.pow(maxDistance - distance1 + 1, 2.5) * 8; // Plus exponentiel
        const distanceScore2 = Math.pow(maxDistance - distance2 + 1, 2.5) * 8;
        
        // Bonus exponentiel si très proche de la victoire (facteur critique)
        let proximityBonus1 = 0;
        let proximityBonus2 = 0;
        if (distance1 <= 1) {
            proximityBonus1 = 200; // Énorme bonus si à 1 case
        } else if (distance1 <= 2) {
            proximityBonus1 = 100;
        } else if (distance1 <= 3) {
            proximityBonus1 = 50;
        } else if (distance1 <= 4) {
            proximityBonus1 = 25;
        }
        
        if (distance2 <= 1) {
            proximityBonus2 = 200;
        } else if (distance2 <= 2) {
            proximityBonus2 = 100;
        } else if (distance2 <= 3) {
            proximityBonus2 = 50;
        } else if (distance2 <= 4) {
            proximityBonus2 = 25;
        }
        
        // NOUVEAU : Robustesse (nombre de chemins alternatifs)
        // Plus un joueur a de chemins, moins il est vulnérable
        const paths1 = Math.min(this.countAlternativePaths(1, 3), 5); // Limiter à 5 pour performance
        const paths2 = Math.min(this.countAlternativePaths(2, 3), 5);
        const robustnessBonus1 = paths1 * 8; // Bonus pour avoir plusieurs chemins
        const robustnessBonus2 = paths2 * 8;
        
        // NOUVEAU : Capacité de bloquer l'adversaire
        const blockingPotential1 = this.estimateBlockingPotential(1, 2);
        const blockingPotential2 = this.estimateBlockingPotential(2, 1);
        const blockingBonus1 = blockingPotential1 * 2;
        const blockingBonus2 = blockingPotential2 * 2;
        
        // Bonus pour les murs restants (ajusté selon la situation)
        // Si proche de la victoire, les murs sont moins utiles
        const wallsValue1 = distance1 <= 2 ? walls1 * 0.8 : walls1 * 1.8;
        const wallsValue2 = distance2 <= 2 ? walls2 * 0.8 : walls2 * 1.8;
        const wallsBonus1 = wallsValue1;
        const wallsBonus2 = wallsValue2;
        
        // Bonus si on a plus de murs que l'adversaire (surtout si loin de la victoire)
        const wallsDiff = walls1 - walls2;
        const wallsAdvantageMultiplier = Math.max(1, (distance1 + distance2) / 4); // Plus important si loin
        const wallsAdvantage1 = wallsDiff > 0 ? wallsDiff * 4 * wallsAdvantageMultiplier : 0;
        const wallsAdvantage2 = wallsDiff < 0 ? Math.abs(wallsDiff) * 4 * wallsAdvantageMultiplier : 0;
        
        // NOUVEAU : Ajustement basé sur la différence de distance (facteur critique)
        const distanceDiff = distance2 - distance1; // Positif si J1 plus proche
        
        // Score total avec tous les facteurs
        let totalScore1 = distanceScore1 + proximityBonus1 + wallsBonus1 + wallsAdvantage1 + 
                         robustnessBonus1 + blockingBonus1;
        let totalScore2 = distanceScore2 + proximityBonus2 + wallsBonus2 + wallsAdvantage2 + 
                         robustnessBonus2 + blockingBonus2;
        
        // Ajustement dynamique basé sur la différence de distance
        // Si un joueur est significativement plus proche, augmenter son avantage
        if (Math.abs(distanceDiff) >= 1) {
            const advantageMultiplier = Math.abs(distanceDiff) <= 1 ? 1.2 : 
                                       Math.abs(distanceDiff) <= 2 ? 1.5 : 
                                       Math.abs(distanceDiff) <= 3 ? 2.0 : 2.5;
            
            if (distanceDiff > 0) {
                // J1 plus proche
                totalScore1 *= advantageMultiplier;
            } else {
                // J2 plus proche
                totalScore2 *= advantageMultiplier;
            }
        }
        
        const totalScore = totalScore1 + totalScore2;
        
        // Calculer les pourcentages
        let percent1 = 50;
        let percent2 = 50;
        
        if (totalScore > 0) {
            percent1 = Math.round((totalScore1 / totalScore) * 100);
            percent2 = 100 - percent1;
        } else {
            // Si les scores sont égaux, vérifier la distance
            if (distance1 < distance2) {
                percent1 = 55;
                percent2 = 45;
            } else if (distance2 < distance1) {
                percent1 = 45;
                percent2 = 55;
            }
        }
        
        // Ajustement final basé sur la différence de distance (pour les cas extrêmes)
        if (Math.abs(distanceDiff) >= 3) {
            // Différence de 3 cases ou plus = avantage écrasant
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
        
        return {
            percent1,
            percent2,
            distance1: distance1 === Infinity ? '∞' : distance1,
            distance2: distance2 === Infinity ? '∞' : distance2,
            walls1,
            walls2
        };
    }
    
    // Met à jour la barre d'évaluation
    updateEvaluationBar() {
        const evaluation = this.calculateEvaluation();
        
        // Mettre à jour les barres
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
        
        if (distance1El) distance1El.textContent = evaluation.distance1;
        if (distance2El) distance2El.textContent = evaluation.distance2;
        if (wallsCount1El) wallsCount1El.textContent = evaluation.walls1;
        if (wallsCount2El) wallsCount2El.textContent = evaluation.walls2;
    }

    showMessage(text, type = '') {
        const messageEl = document.getElementById('message');
        messageEl.textContent = text;
        messageEl.className = `message ${type}`;
    }

    clearMessage() {
        const messageEl = document.getElementById('message');
        messageEl.textContent = '';
        messageEl.className = 'message';
    }

    reset() {
        // VARIABILITÉ : En mode Bot vs Bot, alterner aléatoirement qui commence
        if (this.botMode === 'both' && Math.random() < 0.5) {
            this.currentPlayer = 2; // Le joueur 2 commence parfois
            console.log('🎲 Reset: Le joueur 2 commence cette partie');
        } else {
            this.currentPlayer = 1; // Le joueur 1 commence par défaut
            if (this.botMode === 'both') {
                console.log('🎲 Reset: Le joueur 1 commence cette partie');
            }
        }
        
        this.walls = {
            1: 10,
            2: 10
        };
        this.players = {
            1: { row: 0, col: 4 },
            2: { row: 8, col: 4 }
        };
        this.horizontalWalls = new Map();
        this.verticalWalls = new Map();
        if (this.bot) {
            this.bot.thinking = false;
        }
        if (this.bot2) {
            this.bot2.thinking = false;
        }
        this.setMode('move');
        this.setWallOrientation('horizontal');
        this.clearMessage();
        this.updateDisplay();
        
        // Si mode bot vs bot, démarrer le bot qui commence
        if (this.botMode === 'both') {
            setTimeout(() => {
                const startingBot = this.currentPlayer === 1 ? this.bot : this.bot2;
                if (startingBot && !startingBot.thinking) {
                    setTimeout(() => {
                        if (this.botMode === 'both' && startingBot && !startingBot.thinking) {
                            startingBot.play();
                        }
                    }, 500);
                }
            }, 100);
        }
    }
    
    // Retourner à l'écran de sélection
    showModeSelector() {
        document.getElementById('gameModeSelector').style.display = 'flex';
        document.getElementById('difficultySelector').style.display = 'none';
        document.getElementById('gameContainer').style.display = 'none';
        this.reset();
    }
}

// Initialiser le jeu quand la page est chargée
document.addEventListener('DOMContentLoaded', () => {
    window.gameInstance = new CorridorGame();
});
