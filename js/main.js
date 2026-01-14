/**
 * main.js - Point d'entrée principal de l'application
 * Orchestre tous les modules et gère le cycle de vie du jeu
 */

// Instance globale du jeu
let gameEngine = null;
let uiRenderer = null;
let eventManager = null;
let bot = null;
let bot2 = null;
let botMode = false;

/**
 * Initialise le jeu
 */
function initGame() {
    // Créer les instances des modules
    gameEngine = new GameEngine(9, 10);
    uiRenderer = new UIRenderer(9);
    eventManager = new EventManager(gameEngine, uiRenderer, {
        onMove: handleMove,
        onWallPlacement: handleWallPlacement,
        onModeChange: handleModeChange,
        onReset: handleReset,
        onChangeMode: showModeSelector,
        onGameEnd: handleGameEnd
    });

    // Configurer les événements
    eventManager.setupEventListeners();
    setupModeSelectorListeners();

    // Initialiser l'affichage (sans plateau car pas encore de jeu démarré)
    // Le plateau sera créé quand startGame() sera appelé
}

/**
 * Démarre le jeu avec un mode spécifique
 * @param {boolean|string} mode - false = joueur vs joueur, true = joueur vs bot, 'both' = bot vs bot
 * @param {string} difficulty - 'normal' ou 'pro'
 * @param {string} bot2Difficulty - Difficulté du bot 2 (pour bot vs bot)
 */
function startGame(mode, difficulty = 'normal', bot2Difficulty = null) {
    // Vérifier que le jeu est initialisé
    if (!gameEngine || !uiRenderer) {
        console.error('Erreur: Le jeu n\'est pas encore initialisé');
        return;
    }
    
    botMode = mode;
    
    // Masquer les sélecteurs
    document.getElementById('gameModeSelector').style.display = 'none';
    document.getElementById('difficultySelector').style.display = 'none';
    document.getElementById('gameContainer').style.display = 'block';

    // Réinitialiser le jeu
    gameEngine.reset();
    
    // Créer le contexte pour les bots
    const context = {
        botMode: mode,
        bot: null,
        bot2: null,
        showMessage: (msg, type) => uiRenderer.showMessage(msg, type),
        onMove: handleMove,
        onWallPlacement: handleWallPlacement,
        onGameEnd: handleGameEnd
    };
    
    if (mode === true) {
        // Mode Joueur vs Bot
        bot = new Bot(gameEngine, context);
        bot.difficulty = difficulty;
        bot2 = null;
        context.bot = bot;
        updatePlayerNames('Joueur 1', 'Bot');
    } else if (mode === 'both') {
        // Mode Bot vs Bot
        bot = new Bot(gameEngine, context);
        bot.difficulty = difficulty;
        bot2 = new Bot(gameEngine, context);
        bot2.difficulty = bot2Difficulty || 'normal';
        context.bot = bot;
        context.bot2 = bot2;
        updatePlayerNames('Bot 1', 'Bot 2');
    } else {
        // Mode Joueur vs Joueur
        bot = null;
        bot2 = null;
        updatePlayerNames('Joueur 1', 'Joueur 2');
    }

    // Initialiser l'affichage
    updateDisplay();
    
    // Si c'est le tour d'un bot, le faire jouer
    if (botMode === true && gameEngine.currentPlayer === 2 && bot) {
        setTimeout(() => bot.play(), 800);
    } else if (botMode === 'both') {
        const currentBot = gameEngine.currentPlayer === 1 ? bot : bot2;
        if (currentBot) {
            setTimeout(() => currentBot.play(), 800);
        }
    }
}

/**
 * Configure les écouteurs pour le sélecteur de mode
 */
function setupModeSelectorListeners() {
    const vsPlayerBtn = document.getElementById('vsPlayerBtn');
    const vsBotBtn = document.getElementById('vsBotBtn');
    const botVsBotBtn = document.getElementById('botVsBotBtn');
    const normalBtn = document.getElementById('normalDifficultyBtn');
    const proBtn = document.getElementById('proDifficultyBtn');
    const backBtn = document.getElementById('backToModeBtn');

    let pendingMode = null;
    let pendingBot1Difficulty = null;

    if (vsPlayerBtn) {
        vsPlayerBtn.addEventListener('click', () => {
            startGame(false);
        });
    }

    if (vsBotBtn) {
        vsBotBtn.addEventListener('click', () => {
            document.getElementById('gameModeSelector').style.display = 'none';
            document.getElementById('difficultySelector').style.display = 'flex';
            pendingMode = 'playerVsBot';
        });
    }

    if (botVsBotBtn) {
        botVsBotBtn.addEventListener('click', () => {
            document.getElementById('gameModeSelector').style.display = 'none';
            document.getElementById('difficultySelector').style.display = 'flex';
            document.getElementById('difficultySelector').querySelector('h2').textContent = '🎯 Choisissez la difficulté du Bot 1';
            pendingMode = 'botVsBot';
            pendingBot1Difficulty = null;
        });
    }

    if (normalBtn) {
        normalBtn.addEventListener('click', () => {
            if (pendingMode === 'botVsBot' && !pendingBot1Difficulty) {
                pendingBot1Difficulty = 'normal';
                document.getElementById('difficultySelector').querySelector('h2').textContent = '🎯 Choisissez la difficulté du Bot 2';
            } else if (pendingMode === 'botVsBot' && pendingBot1Difficulty) {
                startGame('both', pendingBot1Difficulty, 'normal');
                pendingMode = null;
                pendingBot1Difficulty = null;
            } else {
                startGame(true, 'normal');
                pendingMode = null;
            }
        });
    }

    if (proBtn) {
        proBtn.addEventListener('click', () => {
            if (pendingMode === 'botVsBot' && !pendingBot1Difficulty) {
                pendingBot1Difficulty = 'pro';
                document.getElementById('difficultySelector').querySelector('h2').textContent = '🎯 Choisissez la difficulté du Bot 2';
            } else if (pendingMode === 'botVsBot' && pendingBot1Difficulty) {
                startGame('both', pendingBot1Difficulty, 'pro');
                pendingMode = null;
                pendingBot1Difficulty = null;
            } else {
                startGame(true, 'pro');
                pendingMode = null;
            }
        });
    }

    if (backBtn) {
        backBtn.addEventListener('click', () => {
            document.getElementById('difficultySelector').style.display = 'none';
            document.getElementById('gameModeSelector').style.display = 'flex';
            pendingMode = null;
            pendingBot1Difficulty = null;
        });
    }
}

/**
 * Met à jour l'affichage complet
 */
function updateDisplay() {
    const state = gameEngine.getState();
    uiRenderer.updateDisplay(
        state,
        gameEngine.wallManager.getHorizontalWalls(),
        gameEngine.wallManager.getVerticalWalls(),
        (fromRow, fromCol, toRow, toCol) => {
            return gameEngine.isValidMove(fromRow, fromCol, toRow, toCol);
        },
        eventManager
    );
    
    // Mettre à jour l'évaluation
    const evaluation = gameEngine.evaluator.calculateEvaluation();
    uiRenderer.updateEvaluationBar(evaluation);
}

/**
 * Gère un mouvement
 */
function handleMove(row, col) {
    updateDisplay();
    
    // Si c'est le tour d'un bot, le faire jouer
    if (botMode === true && gameEngine.currentPlayer === 2 && bot && !bot.thinking) {
        setTimeout(() => bot.play(), 800);
    } else if (botMode === 'both') {
        const currentBot = gameEngine.currentPlayer === 1 ? bot : bot2;
        if (currentBot && !currentBot.thinking) {
            setTimeout(() => currentBot.play(), 800);
        }
    }
}

/**
 * Gère le placement d'un mur
 */
function handleWallPlacement(row, col, orientation) {
    updateDisplay();
    
    // Si c'est le tour d'un bot, le faire jouer
    if (botMode === true && gameEngine.currentPlayer === 2 && bot && !bot.thinking) {
        setTimeout(() => bot.play(), 800);
    } else if (botMode === 'both') {
        const currentBot = gameEngine.currentPlayer === 1 ? bot : bot2;
        if (currentBot && !currentBot.thinking) {
            setTimeout(() => currentBot.play(), 800);
        }
    }
}

/**
 * Gère le changement de mode
 */
function handleModeChange(mode) {
    // Mode changé, rien de spécial à faire
}

/**
 * Gère la réinitialisation
 */
function handleReset() {
    gameEngine.reset();
    updateDisplay();
    
    // Si c'est le tour d'un bot, le faire jouer
    if (botMode === true && gameEngine.currentPlayer === 2 && bot) {
        setTimeout(() => bot.play(), 800);
    } else if (botMode === 'both') {
        const currentBot = gameEngine.currentPlayer === 1 ? bot : bot2;
        if (currentBot) {
            setTimeout(() => currentBot.play(), 800);
        }
    }
}

/**
 * Affiche le sélecteur de mode
 */
function showModeSelector() {
    document.getElementById('gameContainer').style.display = 'none';
    document.getElementById('gameModeSelector').style.display = 'flex';
    bot = null;
    bot2 = null;
    botMode = false;
}

/**
 * Gère la fin du jeu
 */
function handleGameEnd(winner) {
    // Le jeu est terminé, désactiver les interactions
    if (bot) bot.thinking = false;
    if (bot2) bot2.thinking = false;
}

/**
 * Met à jour les noms des joueurs
 */
function updatePlayerNames(name1, name2) {
    const player1Name = document.getElementById('player1Name');
    const player2Name = document.getElementById('player2Name');
    if (player1Name) player1Name.textContent = name1;
    if (player2Name) player2Name.textContent = name2;
}

// Initialiser le jeu quand le DOM et tous les scripts sont prêts
// Les scripts sont chargés de manière synchrone, donc on attend que le DOM soit prêt
function initializeWhenReady() {
    // Vérifier que toutes les classes nécessaires sont disponibles
    if (typeof GameEngine === 'undefined' || typeof Bot === 'undefined' || 
        typeof UIRenderer === 'undefined' || typeof EventManager === 'undefined') {
        // Les scripts ne sont pas encore chargés, réessayer
        setTimeout(initializeWhenReady, 50);
        return;
    }
    
    // Tout est prêt, initialiser
    initGame();
}

// Attendre que le DOM soit prêt
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeWhenReady);
} else {
    // DOM déjà chargé, initialiser directement
    initializeWhenReady();
}
