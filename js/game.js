// État du jeu
const gameState = {
    score: 0,
    tickets: 0,
    lives: 4,
    isPlaying: true, // Le jeu est actif par défaut
    soundEnabled: false, // Désactiver les sons par défaut
    goldenTicketAwardedThisGame: false,
    currentRound: 0,
    totalRounds: 15,
    timePerRound: 15, // secondes
    timeLeft: 0,
    timer: null,
    currentWord: '',
    currentTiles: [],
    selectedTiles: [],
    wordSlots: [],
    difficulty: 'easy', // easy, medium, hard
    progress: {
        easy: { current: 0, max: 5 },
        medium: { current: 0, max: 5 },
        hard: { current: 0, max: 5 }
    },
    currentDifficulty: 'easy',
    usedWords: [],
    words: {
        easy: [],
        medium: [],
        hard: []
    },
    sounds: {
        click: new Audio('assets/sounds/click.mp3'),
        success: new Audio('assets/sounds/success.mp3'),
        error: new Audio('assets/sounds/error.mp3'),
        loseLife: new Audio('assets/sounds/lose-life.mp3'),
        gameOver: new Audio('assets/sounds/game-over.mp3'),
        win: new Audio('assets/sounds/win.mp3')
    }
};

// Éléments du DOM
const elements = {
    // Écrans
    startScreen: document.getElementById('start-screen'),
    gameScreen: document.getElementById('game-screen'),
    endScreen: document.getElementById('end-screen'),
    howToPlayModal: document.getElementById('how-to-play-modal'),
    
    // Boutons
    playBtn: document.getElementById('play-btn'),
    howToPlayBtn: document.getElementById('how-to-play-btn'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    validateBtn: document.getElementById('validate-btn'),
    playAgainBtn: document.getElementById('play-again-btn'),
    menuBtn: document.getElementById('menu-btn'),
    soundToggle: document.getElementById('sound-toggle'),
    
    // Éléments du jeu
    scoreEl: document.getElementById('score'),
    ticketsEl: document.getElementById('tickets'),
    finalScoreEl: document.getElementById('final-score'),
    finalTicketsEl: document.getElementById('final-tickets'),
    heartsContainer: document.getElementById('hearts'),
    wordDisplay: document.getElementById('word-display'),
    tilesContainer: document.getElementById('tiles-container'),
    timerBar: document.querySelector('.timer-progress')
};

// Charger les mots depuis le fichier JSON
async function loadWords() {
    try {
        const response = await fetch('assets/data/words.json');
        if (!response.ok) {
            throw new Error('Impossible de charger les mots');
        }
        const data = await response.json();
        gameState.words = data;
        return true;
    } catch (error) {
        console.error('Erreur lors du chargement des mots:', error);
        // Utiliser des mots par défaut en cas d'erreur
        gameState.words = {
            easy: ['CHAT', 'MAISON', 'FLEUR', 'TABLE', 'CHAISE'],
            medium: ['LICORNE', 'MAGIQUE', 'FORET', 'NUAGE', 'PLUIE'],
            hard: ['EXTRAVAGANCE', 'MYSTERE', 'PHENIX', 'QUINTESSENCE']
        };
        return false;
    }
}

// Initialisation du jeu
async function init() {
    // Charger les mots
    await loadWords();
    
    // Charger l'état sauvegardé si disponible
    loadGame();
    
    // Configurer les écouteurs d'événements
    setupEventListeners();
    
    // Démarrer avec l'écran d'accueil
    showScreen('start');
}

// Configuration des écouteurs d'événements
function setupEventListeners() {
    // Boutons de l'écran d'accueil
    elements.playBtn.addEventListener('click', startGame);
    elements.howToPlayBtn.addEventListener('click', () => showModal(true));
    elements.closeModalBtn.addEventListener('click', () => showModal(false));
    
    // Boutons du jeu
    elements.validateBtn.addEventListener('click', validateWord);
    
    // Boutons de fin de partie
    elements.playAgainBtn.addEventListener('click', startGame);
    elements.menuBtn.addEventListener('click', () => showScreen('start'));
    
    // Bouton de son
    elements.soundToggle.addEventListener('change', (e) => {
        gameState.soundEnabled = e.target.checked;
        saveGame();
    });
    
    // Gestion du clavier pour le jeu
    document.addEventListener('keydown', handleKeyPress);
    
    // Gestion du glisser-déposer pour mobile
    setupDragAndDrop();
}

// Gestion des écrans
function showScreen(screenName) {
    // Cacher tous les écrans
    elements.startScreen.classList.add('hidden');
    elements.gameScreen.classList.add('hidden');
    elements.endScreen.classList.add('hidden');

    const ticketsBadge = document.querySelector('.tickets');
    if (ticketsBadge) {
        ticketsBadge.style.display = screenName === 'game' ? 'none' : '';
    }
    
    // Afficher l'écran demandé
    switch (screenName) {
        case 'start':
            elements.startScreen.classList.remove('hidden');
            break;
        case 'game':
            elements.gameScreen.classList.remove('hidden');
            break;
        case 'end':
            elements.endScreen.classList.remove('hidden');
            updateEndScreen();
            break;
    }
}

// Gestion de la modale
function showModal(show) {
    if (show) {
        elements.howToPlayModal.classList.add('show');
    } else {
        elements.howToPlayModal.classList.remove('show');
    }
}

// Démarrage d'une nouvelle partie
function startGame() {
    // Réinitialiser l'état du jeu
    gameState.score = 0;
    gameState.tickets = 0;
    gameState.lives = 4;
    gameState.currentRound = 0;
    gameState.isPlaying = true;
    gameState.goldenTicketAwardedThisGame = false;
    
    // Mettre à jour l'interface
    updateScore();
    updateHearts();
    
    // Afficher l'écran de jeu
    showScreen('game');
    
    // Commencer la première manche
    startNewRound();
}

// Réinitialisation complète de l'état du jeu
function resetGameState() {
    console.log('Réinitialisation de l\'état du jeu...');
    
    // Arrêter le timer s'il est en cours
    if (gameState.timer) {
        clearInterval(gameState.timer);
        gameState.timer = null;
    }
    
    // Réinitialiser les sélections
    gameState.selectedTiles = [];
    gameState.wordSlots = [];
    gameState.currentTiles = [];
    
    // Vider les conteneurs
    if (elements.tilesContainer) {
        elements.tilesContainer.innerHTML = '';
    }
    if (elements.wordDisplay) {
        elements.wordDisplay.innerHTML = '';
    }
    
    // Réactiver le jeu
    gameState.isPlaying = true;
    gameState.isGameOver = false;
    
    console.log('État du jeu réinitialisé');
}

// Démarrage d'une nouvelle manche
function startNewRound() {
    console.log('=== DÉBUT startNewRound ===');
    console.log('État actuel:', {
        currentRound: gameState.currentRound,
        totalRounds: gameState.totalRounds,
        isPlaying: gameState.isPlaying,
        isGameOver: gameState.isGameOver,
        lives: gameState.lives
    });

    // Vérifier si la partie est terminée
    if (gameState.currentRound >= gameState.totalRounds) {
        console.log('Fin de partie - toutes les manches sont terminées');
        endGame(true);
        return;
    }
    
    // Réinitialiser l'état du jeu
    resetGameState();
    
    // Incrémenter le numéro de la manche
    gameState.currentRound++;
    
    console.log('Nouvelle manche démarrée:', {
        round: gameState.currentRound,
        totalRounds: gameState.totalRounds,
        difficulty: gameState.currentDifficulty,
        lives: gameState.lives,
        score: gameState.score
    });
    
    // Fonction pour obtenir un mot aléatoire
    function getRandomWord(difficulty) {
        // S'assurer que la difficulté existe
        if (!gameState.words[difficulty] || !Array.isArray(gameState.words[difficulty])) {
            console.error(`Difficulté invalide: ${difficulty}`);
            difficulty = 'easy'; // Fallback sur easy en cas d'erreur
        }
        
        // Initialiser usedWords si nécessaire
        if (!Array.isArray(gameState.usedWords)) {
            gameState.usedWords = [];
        }
        
        const availableWords = gameState.words[difficulty].filter(
            word => !gameState.usedWords.includes(word)
        );
        
        if (availableWords.length === 0) {
            // Si on a utilisé tous les mots, on réinitialise
            gameState.usedWords = [];
            return gameState.words[difficulty][
                Math.floor(Math.random() * gameState.words[difficulty].length)
            ];
        }
        
        const word = availableWords[
            Math.floor(Math.random() * availableWords.length)
        ];
        gameState.usedWords.push(word);
        return word;
    }
    
    try {
        // Choisir un mot aléatoire selon la difficulté actuelle
        gameState.currentWord = getRandomWord(gameState.currentDifficulty);
        
        // Vérifier que le mot est valide
        if (!gameState.currentWord || typeof gameState.currentWord !== 'string') {
            throw new Error('Mot invalide généré');
        }
        
        // Réinitialiser les emplacements du mot
        gameState.wordSlots = [];
        
        // Réinitialiser les tuiles sélectionnées
        gameState.selectedTiles = [];
        
        // Vider le conteneur des tuiles
        if (elements.tilesContainer) {
            elements.tilesContainer.innerHTML = '';
        }
        
        // Vider l'affichage du mot
        if (elements.wordDisplay) {
            elements.wordDisplay.innerHTML = '';
        }
        
        // Préparer les tuiles
        prepareTiles();
        
        // Mettre à jour l'affichage
        updateWordDisplay();
        
        // Réinitialiser le chrono
        resetTimer();
        
        // Démarrer le chrono
        startTimer();
        
    } catch (error) {
        console.error('Erreur lors du démarrage d\'une nouvelle manche:', error);
        // En cas d'erreur, on réessaye avec des paramètres par défaut
        gameState.currentWord = 'ERREUR';
        gameState.wordSlots = Array(6).fill().map(() => ({
            letter: '',
            isFilled: false,
            element: null
        }));
        updateWordDisplay();
    }
}

// Préparation des tuiles pour la manche en cours
function prepareTiles() {
    try {
        // Vérifier que le mot courant existe
        if (!gameState.currentWord || typeof gameState.currentWord !== 'string') {
            throw new Error('Aucun mot courant défini pour préparer les tuiles');
        }
        
        // Réinitialiser les tuiles
        gameState.currentTiles = [];
        
        // Vérifier que le conteneur des tuiles existe
        if (!elements.tilesContainer) {
            throw new Error('Conteneur des tuiles introuvable');
        }
        
        // Vider le conteneur des tuiles
        elements.tilesContainer.innerHTML = '';
        
        // Créer un tableau avec les lettres du mot
        const letters = gameState.currentWord.split('');
        
        // Vérifier qu'on a bien des lettres
        if (letters.length === 0) {
            throw new Error('Aucune lettre trouvée dans le mot');
        }
        
        // Mélanger les lettres
        const shuffledLetters = shuffleArray([...letters]);
        
        // Créer les tuiles pour chaque lettre
        shuffledLetters.forEach((letter, index) => {
            // Créer l'élément de la tuile
            const tile = document.createElement('div');
            tile.className = 'tile';
            tile.textContent = letter.toUpperCase();
            tile.draggable = true;
            tile.dataset.index = index;
            
            // Ajouter un identifiant unique à la tuile
            const tileId = `tile-${Date.now()}-${index}`;
            tile.id = tileId;
            
            // Stocker la tuile dans l'état du jeu
            gameState.currentTiles.push({
                id: tileId,
                letter: letter.toUpperCase(),
                index: index,
                isSelected: false,
                element: tile
            });
            
            // Ajouter la tuile au conteneur
            elements.tilesContainer.appendChild(tile);
            
            // Ajouter l'écouteur d'événements pour le clic
            tile.addEventListener('click', (e) => {
                e.stopPropagation();
                selectTile(tile);
            });
        });
        
        // Configurer le glisser-déposer
        setupDragAndDrop();
        
    } catch (error) {
        console.error('Erreur lors de la préparation des tuiles:', error);
        
        // En cas d'erreur, créer des tuiles par défaut
        gameState.currentTiles = [
            { id: 'tile-err-1', letter: 'E', index: 0, isSelected: false },
            { id: 'tile-err-2', letter: 'R', index: 1, isSelected: false },
            { id: 'tile-err-3', letter: 'R', index: 2, isSelected: false },
            { id: 'tile-err-4', letter: 'E', index: 3, isSelected: false },
            { id: 'tile-err-5', letter: 'U', index: 4, isSelected: false },
            { id: 'tile-err-6', letter: 'R', index: 5, isSelected: false }
        ];
        
        // Afficher un message d'erreur
        showFeedback('Erreur de chargement des tuiles', 'error');
    }
}

// Mise à jour de l'affichage du mot à trouver
function updateWordDisplay() {
    console.log('Mise à jour de l\'affichage du mot...');
    
    // Vérifier si l'élément wordDisplay existe
    if (!elements.wordDisplay) {
        console.error('Élément wordDisplay non trouvé');
        return;
    }
    
    // Vérifier que currentWord est défini
    if (!gameState.currentWord) {
        console.error('Aucun mot courant défini');
        return;
    }
    
    // Sauvegarder l'état actuel des emplacements
    const currentSlots = [...(gameState.wordSlots || [])];
    
    // Vider l'affichage
    elements.wordDisplay.innerHTML = '';
    
    // Initialiser gameState.wordSlots s'il n'existe pas ou n'a pas la bonne longueur
    if (!gameState.wordSlots || gameState.wordSlots.length !== gameState.currentWord.length) {
        gameState.wordSlots = new Array(gameState.currentWord.length).fill(null).map(() => ({
            element: null,
            letter: '',
            isFilled: false
        }));
    }
    
    // Créer les emplacements pour chaque lettre du mot
    for (let i = 0; i < gameState.currentWord.length; i++) {
        // Toujours créer un nouvel élément car innerHTML a été vidé
        const slotElement = document.createElement('div');
        slotElement.className = 'letter-slot';
        slotElement.dataset.index = i;
        elements.wordDisplay.appendChild(slotElement);

        slotElement.onclick = (e) => {
            e.stopPropagation();
            if (gameState.wordSlots && gameState.wordSlots[i] && gameState.wordSlots[i].isFilled) {
                deselectLetter(i);
            }
        };
        
        // Mettre à jour l'état de l'emplacement
        const slotState = {
            element: slotElement,
            letter: gameState.wordSlots[i]?.letter || '',
            isFilled: gameState.wordSlots[i]?.isFilled || false
        };
        
        // Mettre à jour l'affichage en fonction de l'état
        if (slotState.isFilled && slotState.letter) {
            slotElement.textContent = slotState.letter;
            slotElement.classList.add('filled');
            
            // Mettre à jour la référence à la tuile sélectionnée
            const selectedTile = gameState.selectedTiles.find(t => t.slotIndex === i);
            if (selectedTile) {
                slotElement.dataset.tileIndex = selectedTile.tileIndex;
                const tile = gameState.currentTiles[selectedTile.tileIndex];
                if (tile) {
                    tile.isSelected = true;
                    if (tile.element) {
                        tile.element.classList.add('selected');
                    }
                }
            }
        } else {
            slotElement.textContent = '';
            slotElement.className = 'letter-slot';
            delete slotElement.dataset.tileIndex;
        }
        
        // Mettre à jour l'état du slot
        gameState.wordSlots[i] = slotState;
    }
    
    console.log('Affichage du mot mis à jour:', {
        wordSlots: gameState.wordSlots,
        currentWord: gameState.currentWord
    });
}

// Sélection d'une tuile
function selectTile(tileElement) {
    console.log('Sélection de la tuile:', tileElement);
    playSound('click');
    
    // Trouver l'index de la tuile cliquée
    const tileIndex = parseInt(tileElement.dataset.index);
    const tile = gameState.currentTiles[tileIndex];
    
    if (!tile) {
        console.error('Tuile non trouvée pour l\'index:', tileIndex);
        return;
    }
    
    // Vérifier si la tuile est déjà sélectionnée
    const existingSelection = gameState.selectedTiles.find(t => t.tileIndex === tileIndex);
    if (existingSelection) {
        console.log('Tuile déjà sélectionnée, tentative de désélection');
        deselectLetter(existingSelection.slotIndex);
        return;
    }
    
    // Vérifier si la tuile est déjà utilisée dans un autre emplacement
    const isTileInUse = gameState.selectedTiles.some(t => t.tileIndex === tileIndex);
    if (isTileInUse) {
        console.log('Cette tuile est déjà utilisée dans un autre emplacement');
        return;
    }
    
    // Vérifier si toutes les cases sont déjà remplies
    const allFilled = gameState.wordSlots.every(slot => slot && slot.isFilled);
    if (allFilled) {
        console.log('Tous les emplacements sont déjà utilisés');
        return;
    }
    
    // Trouver le premier emplacement vide disponible
    let targetSlotIndex = -1;
    for (let i = 0; i < gameState.wordSlots.length; i++) {
        const slot = gameState.wordSlots[i];
        if (slot && !slot.isFilled) {
            targetSlotIndex = i;
            console.log('Emplacement vide trouvé à l\'index:', targetSlotIndex);
            break;
        }
    }
    
    if (targetSlotIndex === -1) {
        console.log('Aucun emplacement vide disponible');
        return;
    }
    const targetSlot = gameState.wordSlots[targetSlotIndex];
    
    console.log('Emplacement sélectionné:', {
        index: targetSlotIndex,
        letter: tile.letter,
        isFilled: false,
        element: targetSlot.element ? 'exists' : 'null'
    });
    
    // Mettre à jour la tuile
    tile.isSelected = true;
    if (tile.element) {
        tile.element.classList.add('selected');
    }
    
    // Mettre à jour l'emplacement
    targetSlot.letter = tile.letter;
    targetSlot.isFilled = true;
    
    // Mettre à jour l'affichage de l'emplacement
    if (targetSlot.element) {
        targetSlot.element.textContent = tile.letter;
        targetSlot.element.classList.add('filled');
        targetSlot.element.dataset.tileIndex = tileIndex;
    }
    
    console.log('Affichage mis à jour pour l\'emplacement', targetSlotIndex, 'avec la lettre', tile.letter);
    
    // Ajouter à la sélection
    gameState.selectedTiles.push({
        tileIndex: tileIndex,
        slotIndex: targetSlotIndex
    });
    
    console.log('Tuile sélectionnée:', {
        tileIndex: tileIndex,
        slotIndex: targetSlotIndex,
        letter: tile.letter,
        selectedTiles: [...gameState.selectedTiles]
    });
    
    // Afficher l'état après la mise à jour
    console.log('Emplacements après sélection:', gameState.wordSlots.map((slot, i) => 
        slot ? `[${i}]: ${slot.letter || '_'} (filled: ${slot.isFilled}, element: ${slot.element ? 'exists' : 'null'})` : `[${i}]: null`
    ));
}

function deselectLetter(slotIndex) {
    console.log('Tentative de désélection à l\'index:', slotIndex);
    
    // Vérifier que l'index est valide
    if (slotIndex < 0 || slotIndex >= gameState.wordSlots.length) {
        console.error('Index d\'emplacement invalide:', slotIndex);
        return;
    }
    
    const slot = gameState.wordSlots[slotIndex];
    if (!slot) {
        console.error('Emplacement non trouvé à l\'index:', slotIndex);
        return;
    }
    
    if (!slot.isFilled) {
        console.log('Emplacement déjà vide, annulation');
        return;
    }
    
    // Trouver la sélection correspondante
    const selectedTileIndex = gameState.selectedTiles.findIndex(t => t.slotIndex === slotIndex);
    if (selectedTileIndex === -1) {
        console.error('Aucune tuile trouvée pour l\'emplacement:', slotIndex);
        return;
    }
    
    const selectedTile = gameState.selectedTiles[selectedTileIndex];
    const tile = gameState.currentTiles[selectedTile.tileIndex];
    
    // Réactiver la tuile
    if (tile) {
        tile.isSelected = false;
        if (tile.element) {
            tile.element.classList.remove('selected');
        }
        console.log('Tuile réactivée:', selectedTile.tileIndex);
    } else {
        console.error('Tuile non trouvée pour l\'index:', selectedTile.tileIndex);
    }
    
    // Réinitialiser l'emplacement
    slot.letter = '';
    slot.isFilled = false;
    
    if (slot.element) {
        slot.element.textContent = '';
        slot.element.className = 'letter-slot';
        delete slot.element.dataset.tileIndex;
    }
    
    // Retirer de la sélection
    gameState.selectedTiles.splice(selectedTileIndex, 1);
    
    console.log('Lettre désélectionnée', {
        slotIndex,
        tileIndex: selectedTile.tileIndex,
        remainingSelected: gameState.selectedTiles.length,
        slotInfo: {
            letter: slot.letter,
            isFilled: slot.isFilled,
            element: slot.element ? 'exists' : 'null'
        }
    });
    
    // Mise à jour de l'affichage
    updateWordDisplay();
}

// Gestion du chronomètre
function startTimer() {
    gameState.timeLeft = gameState.timePerRound;
    updateTimerDisplay();
    
    gameState.timer = setInterval(() => {
        gameState.timeLeft = Math.max(0, gameState.timeLeft - 0.1);
        updateTimerDisplay();
        
        if (gameState.timeLeft === 0) {
            clearInterval(gameState.timer);
            timeUp();
        }
    }, 100);
}

function updateTimerDisplay() {
    const safeTimeLeft = Math.max(0, gameState.timeLeft);
    const percentage = (safeTimeLeft / gameState.timePerRound) * 100;
    elements.timerBar.style.width = `${Math.max(0, percentage)}%`;
    
    // Mettre à jour l'affichage du temps restant avec 1 décimale
    const timeLeftElement = document.getElementById('time-left');
    if (timeLeftElement) {
        timeLeftElement.textContent = safeTimeLeft.toFixed(1);
    }
    
    // Changer la couleur en fonction du temps restant
    if (percentage < 20) {
        elements.timerBar.style.background = '#ff6b6b';
    } else if (percentage < 50) {
        elements.timerBar.style.background = '#ffd166';
    } else {
        elements.timerBar.style.background = 'linear-gradient(90deg, #4ecdc4, #a8e6cf)';
    }
}

function resetTimer() {
    clearInterval(gameState.timer);
    gameState.timeLeft = gameState.timePerRound;
    updateTimerDisplay();
}

function resetRound() {
    console.log('Réinitialisation de la manche en cours...');
    
    // Réinitialiser les sélections de tuiles
    gameState.selectedTiles = [];
    
    // Réinitialiser l'état des emplacements de mot
    if (gameState.wordSlots && gameState.wordSlots.length > 0) {
        gameState.wordSlots.forEach(slot => {
            if (slot) {
                slot.letter = '';
                slot.isFilled = false;
                if (slot.element) {
                    slot.element.textContent = '';
                    slot.element.classList.remove('filled');
                    delete slot.element.dataset.tileIndex;
                }
            }
        });
    }
    
    // Réactiver toutes les tuiles
    if (gameState.currentTiles && gameState.currentTiles.length > 0) {
        gameState.currentTiles.forEach(tile => {
            if (tile) {
                tile.isSelected = false;
                if (tile.element) {
                    tile.element.classList.remove('selected');
                }
            }
        });
    }
    
    // Redémarrer le timer
    resetTimer();
    
    // Si le jeu n'est pas terminé, redémarrer le timer
    if (gameState.lives > 0 && !gameState.isGameOver) {
        startTimer();
    }
    
    console.log('Manche réinitialisée');
}

function timeUp() {
    // Éviter les déclenchements multiples
    if (gameState.isGameOver || !gameState.isPlaying) return;
    
    // Désactiver temporairement le jeu
    gameState.isPlaying = false;
    
    // Arrêter le timer
    clearInterval(gameState.timer);
    gameState.timer = null;
    
    // Effet visuel avec la réponse correcte
    showFeedback('Temps écoulé !', 'error', gameState.currentWord);
    playSound('loseLife');
    
    // Perdre une vie
    gameState.lives--;
    updateHearts();
    
    // Vérifier si la partie est terminée
    if (gameState.lives <= 0) {
        gameState.isGameOver = true;
        setTimeout(() => {
            endGame(false);
        }, 1500);
    } else {
        // Réactiver le jeu pour la prochaine manche
        setTimeout(() => {
            // S'assurer que le jeu n'est pas déjà terminé
            if (!gameState.isGameOver) {
                gameState.isPlaying = true;
                startNewRound();
            }
        }, 1500);
    }
}

// Mise à jour du score
function updateScore() {
    elements.scoreEl.textContent = gameState.score;
    elements.ticketsEl.textContent = gameState.tickets;
    
    // Sauvegarder la progression
    saveGame();
    
    // Mettre à jour la difficulté en fonction du score
    updateDifficulty();
}

// Mettre à jour la difficulté en fonction du score
function updateDifficulty() {
    const previousDifficulty = gameState.currentDifficulty;
    
    // Seuils ajustés pour 15 manches (5 mots par difficulté, ~20 pts par mot)
    // Facile: 0-100 pts (5 mots), Moyen: 100-200 pts (5 mots), Difficile: 200+ pts (5 mots)
    if (gameState.score >= 200) {
        gameState.currentDifficulty = 'hard';
    } else if (gameState.score >= 100) {
        gameState.currentDifficulty = 'medium';
    } else {
        gameState.currentDifficulty = 'easy';
    }
    
    // Mettre à jour l'affichage de la difficulté
    const difficultyEl = document.getElementById('current-difficulty');
    if (difficultyEl) {
        const difficultyLabels = {
            'easy': 'Facile',
            'medium': 'Moyen',
            'hard': 'Difficile'
        };
        difficultyEl.textContent = difficultyLabels[gameState.currentDifficulty] || 'Facile';
    }
    
    // Mettre à jour la barre de progression
    const progressBar = document.getElementById('difficulty-progress');
    if (progressBar) {
        let progressPercent = 0;
        if (gameState.score < 100) {
            // Progression vers "Moyen" (0-100 pts)
            progressPercent = (gameState.score / 100) * 100;
        } else if (gameState.score < 200) {
            // Progression vers "Difficile" (100-200 pts)
            progressPercent = ((gameState.score - 100) / 100) * 100;
        } else {
            // Difficulté max atteinte
            progressPercent = 100;
        }
        progressBar.style.width = `${Math.min(100, progressPercent)}%`;
    }
    
    if (previousDifficulty !== gameState.currentDifficulty) {
        console.log('Difficulté changée:', previousDifficulty, '->', gameState.currentDifficulty);
    }
}

// Mise à jour des cœurs
function updateHearts() {
    const hearts = elements.heartsContainer.querySelectorAll('i');
    hearts.forEach((heart, index) => {
        if (index < gameState.lives) {
            heart.classList.remove('lost');
        } else {
            heart.classList.add('lost');
        }
    });
    
    // Effet de secousse
    elements.heartsContainer.classList.add('shake');
    setTimeout(() => {
        elements.heartsContainer.classList.remove('shake');
    }, 500);
}

// Fin de partie
function endGame(isWin) {
    clearInterval(gameState.timer);
    gameState.isPlaying = false;

    if (isWin && !gameState.goldenTicketAwardedThisGame) {
        gameState.tickets += 1;
        gameState.goldenTicketAwardedThisGame = true;
        saveGame();
    }
    
    // Nettoyer tous les messages de feedback
    clearAllFeedback();
    
    // Mettre à jour l'interface
    document.getElementById('final-score').textContent = gameState.score;
    document.getElementById('final-tickets').textContent = gameState.tickets;
    
    // Afficher l'écran de fin
    showScreen('end');
    
    // Jouer le son de fin
    playSound(isWin ? 'win' : 'gameOver');
    
    // Sauvegarder les meilleurs scores
    saveBestScores();
}

// Mise à jour de l'écran de fin
function updateEndScreen() {
    // Mettre à jour les scores
    elements.finalScoreEl.textContent = gameState.score;
    elements.finalTicketsEl.textContent = gameState.tickets;
    
    // Mettre à jour le message en fonction du résultat
    const message = gameState.lives > 0 ? 'Félicitations !' : 'Partie terminée !';
    document.querySelector('#end-screen h2').textContent = message;
}

// Gestion du clavier
function handleKeyPress(e) {
    if (!gameState.isPlaying) return;
    
    // Touche Entrée pour valider
    if (e.key === 'Enter') {
        validateWord();
    }
    
    // Touche Échap pour effacer la sélection
    if (e.key === 'Escape') {
        if (gameState.selectedTiles.length > 0) {
            const lastSelected = gameState.selectedTiles[gameState.selectedTiles.length - 1];
            deselectLetter(lastSelected.slotIndex);
        }
    }
}

// Validation du mot
function validateWord() {
    console.log('Validation du mot en cours...');
    
    // Vérifier si le jeu est en cours et actif
    if (gameState.isGameOver || !gameState.isPlaying) {
        console.log('Validation annulée: jeu non actif');
        return;
    }
    
    // Vérifier si tous les emplacements sont remplis
    const isComplete = gameState.wordSlots.every(slot => slot && slot.isFilled);
    console.log('Tous les emplacements sont remplis:', isComplete);
    
    if (!isComplete) {
        console.log('Validation échouée: emplacements non remplis');
        showFeedback('Remplis tous les emplacements !', 'error');
        return;
    }
    
    // Désactiver temporairement la validation pour éviter les doubles clics
    gameState.isPlaying = false;
    
    // Récupérer le mot soumis
    const submittedWord = gameState.wordSlots
        .map(slot => slot.letter)
        .join('')
        .toLowerCase();
    
    console.log('Mot soumis:', submittedWord);
    console.log('Mot attendu:', gameState.currentWord.toLowerCase());
    
    const isCorrect = submittedWord === gameState.currentWord.toLowerCase();
    console.log('Le mot est correct:', isCorrect);
    
    if (isCorrect) {
        // Calculer le score
        const timeBonus = Math.ceil((gameState.timeLeft / gameState.timePerRound) * 10);
        const wordScore = gameState.currentWord.length * 10 + timeBonus;
        
        // Mettre à jour le score
        gameState.score += wordScore;
        
        // Mettre à jour la progression
        gameState.progress[gameState.currentDifficulty].current++;
        updateDifficulty();
        updateScore();
        
        // Afficher le feedback et jouer le son
        playSound('success');
        showFeedback(`Bien joué ! +${wordScore} points`, 'success');
        
        // Passer à la manche suivante après un délai
        setTimeout(startNewRound, 1500);
    } else {
        // Mauvaise réponse
        gameState.lives--;
        updateHearts();
        
        // Afficher la bonne réponse
        showFeedback('Essaie encore !', 'error', gameState.currentWord);
        
        // Vérifier si la partie est terminée
        if (gameState.lives <= 0) {
            endGame(false);
        } else {
            // Passer à la manche suivante après un court délai
            setTimeout(startNewRound, 1500);
        }
    }
}

// Configuration du glisser-déposer pour mobile
function setupDragAndDrop() {
    let draggedTile = null;
    
    // Écouteurs pour les tuiles
    document.addEventListener('dragstart', (e) => {
        if (e.target.classList.contains('tile') && !e.target.classList.contains('selected')) {
            draggedTile = e.target;
            setTimeout(() => {
                e.target.classList.add('dragging');
            }, 0);
        }
    });
    
    document.addEventListener('dragend', (e) => {
        if (e.target.classList.contains('tile')) {
            e.target.classList.remove('dragging');
        }
    });
    
    // Écouteurs pour les emplacements de lettres
    document.addEventListener('dragover', (e) => {
        if (e.target.classList.contains('letter-slot')) {
            e.preventDefault();
        }
    });
    
    document.addEventListener('drop', (e) => {
        e.preventDefault();
        if (e.target.classList.contains('letter-slot') && !e.target.classList.contains('filled') && draggedTile) {
            const tileIndex = parseInt(draggedTile.dataset.index);
            const tile = gameState.currentTiles.find(t => t.index === tileIndex);
            
            if (tile && !tile.isSelected) {
                // Sélectionner la tuile
                selectTile(draggedTile);
            }
        }
    });
}

// Fonction pour supprimer tous les messages de feedback
function clearAllFeedback() {
    const allFeedback = document.querySelectorAll('.feedback-message');
    allFeedback.forEach(feedback => {
        if (feedback.parentNode) {
            feedback.classList.remove('show');
            feedback.classList.add('hide');
            setTimeout(() => {
                if (feedback.parentNode) {
                    feedback.parentNode.removeChild(feedback);
                }
            }, 400);
        }
    });
}

// Affichage d'un message de feedback
function showFeedback(message, type = 'info', correctAnswer = '') {
    // Nettoyer les anciens messages
    clearAllFeedback();
    
    // Créer un nouvel élément de feedback
    const feedbackEl = document.createElement('div');
    feedbackEl.className = `feedback-message ${type} show`;
    document.body.appendChild(feedbackEl);
    
    // Construire le contenu du message
    const messageText = document.createElement('div');
    messageText.className = 'message-text';
    messageText.textContent = message;
    feedbackEl.appendChild(messageText);
    
    // Ajouter la réponse correcte si fournie
    if (correctAnswer) {
        const correctAnswerEl = document.createElement('div');
        correctAnswerEl.className = 'correct-answer';
        correctAnswerEl.textContent = `La réponse était : ${correctAnswer}`;
        feedbackEl.appendChild(correctAnswerEl);
    }
    
    // Masquer après un délai
    const hideDuration = type === 'error' ? 3000 : 2000;
    
    // Ajouter la barre de progression en bas du toast
    const progressBar = document.createElement('div');
    progressBar.className = 'feedback-progress';
    progressBar.style.animationDuration = `${hideDuration}ms`;
    feedbackEl.appendChild(progressBar);
    
    // Forcer le recalcul du style pour l'animation
    feedbackEl.offsetHeight;
    
    feedbackEl.hideTimeout = setTimeout(() => {
        feedbackEl.classList.remove('show');
        feedbackEl.classList.add('hide');
        
        // Supprimer l'élément après l'animation
        setTimeout(() => {
            if (feedbackEl.parentNode) {
                feedbackEl.parentNode.removeChild(feedbackEl);
            }
        }, 400);
    }, hideDuration);
    
    // Retourner une fonction pour fermer le message manuellement
    return () => {
        clearTimeout(feedbackEl.hideTimeout);
        feedbackEl.classList.remove('show');
        feedbackEl.classList.add('hide');
        setTimeout(() => {
            if (feedbackEl.parentNode) {
                feedbackEl.parentNode.removeChild(feedbackEl);
            }
        }, 400);
    };
}

// Contexte audio global
let audioContext = null;

function getAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioContext;
}

// Générateur de sons avec Web Audio API
function playSound(soundName) {
    if (!gameState.soundEnabled) return;
    
    try {
        const ctx = getAudioContext();
        if (ctx.state === 'suspended') {
            ctx.resume();
        }
        
        switch (soundName) {
            case 'click':
                // Son de clic doux
                playTone(ctx, 600, 0.08, 'sine', 0.15);
                break;
                
            case 'success':
                // Mélodie de succès (arpège ascendant)
                playTone(ctx, 523, 0.1, 'sine', 0.2); // Do
                setTimeout(() => playTone(ctx, 659, 0.1, 'sine', 0.2), 80); // Mi
                setTimeout(() => playTone(ctx, 784, 0.15, 'sine', 0.25), 160); // Sol
                break;
                
            case 'error':
            case 'loseLife':
                // Son d'erreur (deux tons descendants)
                playTone(ctx, 300, 0.15, 'sawtooth', 0.12);
                setTimeout(() => playTone(ctx, 200, 0.2, 'sawtooth', 0.1), 150);
                break;
                
            case 'win':
                // Fanfare de victoire
                playTone(ctx, 523, 0.12, 'sine', 0.2);
                setTimeout(() => playTone(ctx, 659, 0.12, 'sine', 0.2), 100);
                setTimeout(() => playTone(ctx, 784, 0.12, 'sine', 0.2), 200);
                setTimeout(() => playTone(ctx, 1047, 0.3, 'sine', 0.25), 300);
                break;
                
            case 'gameOver':
                // Son de défaite (descente triste)
                playTone(ctx, 400, 0.2, 'triangle', 0.15);
                setTimeout(() => playTone(ctx, 350, 0.2, 'triangle', 0.12), 200);
                setTimeout(() => playTone(ctx, 300, 0.3, 'triangle', 0.1), 400);
                break;
                
            default:
                console.warn(`Son inconnu: ${soundName}`);
        }
    } catch (error) {
        console.error('Erreur audio:', error);
    }
}

// Fonction utilitaire pour jouer un ton
function playTone(ctx, frequency, duration, type = 'sine', volume = 0.2) {
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    
    gainNode.gain.setValueAtTime(volume, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + duration);
}

// Sauvegarde de la progression
function saveGame() {
    const saveData = {
        score: gameState.score,
        tickets: gameState.tickets,
        soundEnabled: gameState.soundEnabled,
        difficulty: gameState.difficulty
    };
    
    try {
        localStorage.setItem('scrabbleDesLicornesSave', JSON.stringify(saveData));
    } catch (e) {
        console.error('Erreur lors de la sauvegarde:', e);
    }
}

// Chargement de la progression
function loadGame() {
    try {
        const saveData = localStorage.getItem('scrabbleDesLicornesSave');
        if (saveData) {
            const { score, tickets, soundEnabled, difficulty } = JSON.parse(saveData);
            
            gameState.score = score || 0;
            gameState.tickets = tickets || 0;
            gameState.soundEnabled = soundEnabled !== undefined ? soundEnabled : true;
            gameState.difficulty = difficulty || 'medium';
            
            // Mettre à jour l'interface
            elements.soundToggle.checked = gameState.soundEnabled;
        }
    } catch (e) {
        console.error('Erreur lors du chargement de la sauvegarde:', e);
    }
}

// Fonctions utilitaires
function shuffleArray(array) {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

// Démarrer le jeu lorsque le DOM est chargé
document.addEventListener('DOMContentLoaded', init);

// Gestion du mode plein écran pour les appareils mobiles
function toggleFullScreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
            console.error(`Erreur lors du passage en mode plein écran: ${err.message}`);
        });
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        }
    }
}

// Ajouter un bouton plein écran sur mobile
function addFullscreenButton() {
    if ('standalone' in navigator || window.innerWidth <= 768) {
        const fullscreenBtn = document.createElement('button');
        fullscreenBtn.className = 'fullscreen-btn';
        fullscreenBtn.innerHTML = '⛶';
        fullscreenBtn.onclick = toggleFullScreen;
        document.body.appendChild(fullscreenBtn);
    }
}

// Détecter le type d'appareil
function detectDeviceType() {
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    const isTablet = /(ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk|(puffin(?!.*(IP|AP|WP))))/.test(navigator.userAgent.toLowerCase());
    
    if (isMobile) return 'mobile';
    if (isTablet) return 'tablet';
    return 'desktop';
}

// Ajouter des styles pour le mode plein écran
const fullscreenStyles = document.createElement('style');
fullscreenStyles.textContent = `
    .fullscreen-btn {
        position: fixed;
        bottom: 20px;
        right: 20px;
        width: 50px;
        height: 50px;
        border-radius: 50%;
        background: rgba(0, 0, 0, 0.5);
        color: white;
        border: none;
        font-size: 24px;
        cursor: pointer;
        z-index: 1000;
        display: flex;
        justify-content: center;
        align-items: center;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
    }
    
    .fullscreen-btn:active {
        transform: scale(0.95);
    }
`;
document.head.appendChild(fullscreenStyles);

// Ajouter le bouton plein écran si nécessaire
addFullscreenButton();

// Détecter les changements d'orientation
window.addEventListener('orientationchange', () => {
    // Forcer le redimensionnement pour les appareils mobiles
    if (window.innerHeight > window.innerWidth) {
        // Mode portrait
        document.body.classList.add('portrait');
        document.body.classList.remove('landscape');
    } else {
        // Mode paysage
        document.body.classList.add('landscape');
        document.body.classList.remove('portrait');
    }
});

// Initialiser l'orientation au chargement
if (window.innerHeight > window.innerWidth) {
    document.body.classList.add('portrait');
} else {
    document.body.classList.add('landscape');
}
