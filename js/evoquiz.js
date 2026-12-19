document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('evoquiz-container');
    const TOTAL_QUESTIONS = 5;

    const levelsConfig = {
        easy: {
            id: 'easy',
            title: 'Jeune Dresseur',
            badge: 'Facile',
            cssClass: 'level-easy',
            desc: 'Évolutions classiques par niveau simple ou par pierre évolutive.'
        },
        medium: {
            id: 'medium',
            title: 'Champion Pokevo',
            badge: 'Intermédiaire',
            cssClass: 'level-medium',
            desc: 'Échanges avec objet, bonheur élevé ou moment de la journée.'
        },
        hard: {
            id: 'hard',
            title: 'Maître Pokevo',
            badge: 'Difficile',
            cssClass: 'level-hard',
            desc: 'Évolutions atypiques, conditions secrètes et hauts niveaux !'
        }
    };

    const stonePool = [
        "Pierre Feu", "Pierre Eau", "Pierre Foudre", "Pierre Plante",
        "Pierre Lune", "Pierre Soleil", "Pierre Glace", "Pierre Aube"
    ];

    const mediumPool = [
        "Échange",
        "Échange avec Peau Métal",
        "Échange avec Roche Royale",
        "Échange avec Écaille Draco",
        "Échange avec Améliorator",
        "Échange avec CD Douteux",
        "Échange avec Protecteur",
        "Échange avec Électiriseur",
        "Échange avec Magmariseur",
        "Bonheur élevé",
        "Bonheur élevé (de jour)",
        "Bonheur élevé (de nuit)",
        "Niveau avec Pierre Ovale (de jour)",
        "Niveau avec Griffe Rasoir (de nuit)",
        "Niveau avec Croc Rasoir (de nuit)"
    ];

    const hardPool = [
        "Retourner la console (à partir du niv. 30)",
        "3 coups critiques dans un même combat",
        "Niveau 50 sous la pluie",
        "Subir au moins 49 PV de dégâts et passer sous l'arche",
        "Niveau 32 avec un Pokémon Ténèbres dans l'équipe",
        "Monter de niveau avec un Rémoraid dans l'équipe",
        "Échange contre Carabing",
        "Échange contre Escargaume",
        "Pierre Aube (mâle uniquement)",
        "Pierre Aube (femelle uniquement)",
        "Niveau 21 (femelle uniquement)",
        "Niveau 33 (femelle uniquement)",
        "Niveau 20 avec une place libre et une Poké Ball",
        "Niveau 50",
        "Niveau 59",
        "Niveau 64",
        "Niveau 52",
        "Niveau 54"
    ];

    const questionsBank = {
        easy: [
            { fromId: 1,   fromName: "Bulbizarre", toId: 2,   toName: "Herbizarre", category: "level", answer: "Niveau 16" },
            { fromId: 4,   fromName: "Salamèche",  toId: 5,   toName: "Reptincel",  category: "level", answer: "Niveau 16" },
            { fromId: 7,   fromName: "Carapuce",   toId: 8,   toName: "Carabaffe",  category: "level", answer: "Niveau 16" },
            { fromId: 10,  fromName: "Chenipan",   toId: 11,  toName: "Chrysacier", category: "level", answer: "Niveau 7" },
            { fromId: 129, fromName: "Magicarpe",  toId: 130, toName: "Léviator",   category: "level", answer: "Niveau 20" },
            { fromId: 92,  fromName: "Fantominus", toId: 93,  toName: "Spectrum",   category: "level", answer: "Niveau 25" },
            { fromId: 63,  fromName: "Abra",       toId: 64,  toName: "Kadabra",    category: "level", answer: "Niveau 16" },
            { fromId: 66,  fromName: "Machoc",     toId: 67,  toName: "Machopeur",  category: "level", answer: "Niveau 28" },
            { fromId: 25,  fromName: "Pikachu",    toId: 26,  toName: "Raichu",     category: "stone", answer: "Pierre Foudre" },
            { fromId: 133, fromName: "Évoli",      toId: 134, toName: "Aquali",     category: "stone", answer: "Pierre Eau" },
            { fromId: 133, fromName: "Évoli",      toId: 135, toName: "Voltali",    category: "stone", answer: "Pierre Foudre" },
            { fromId: 133, fromName: "Évoli",      toId: 136, toName: "Pyroli",     category: "stone", answer: "Pierre Feu" },
            { fromId: 37,  fromName: "Goupix",     toId: 38,  toName: "Feunard",    category: "stone", answer: "Pierre Feu" },
            { fromId: 58,  fromName: "Caninos",    toId: 59,  toName: "Arcanin",    category: "stone", answer: "Pierre Feu" },
            { fromId: 61,  fromName: "Têtarte",    toId: 62,  toName: "Tartard",    category: "stone", answer: "Pierre Eau" },
            { fromId: 44,  fromName: "Ortide",     toId: 45,  toName: "Rafflesia",  category: "stone", answer: "Pierre Plante" },
            { fromId: 70,  fromName: "Boustiflor", toId: 71,  toName: "Empiflor",   category: "stone", answer: "Pierre Plante" },
            { fromId: 120, fromName: "Stari",      toId: 121, toName: "Staross",    category: "stone", answer: "Pierre Eau" },
            { fromId: 35,  fromName: "Mélofée",    toId: 36,  toName: "Mélodelfe",  category: "stone", answer: "Pierre Lune" },
            { fromId: 39,  fromName: "Rondoudou",  toId: 40,  toName: "Grodoudou",  category: "stone", answer: "Pierre Lune" }
        ],
        medium: [
            { fromId: 95,  fromName: "Onix",       toId: 208, toName: "Steelix",    answer: "Échange avec Peau Métal" },
            { fromId: 123, fromName: "Insécateur", toId: 212, toName: "Cizayox",    answer: "Échange avec Peau Métal" },
            { fromId: 117, fromName: "Hypocéan",   toId: 230, toName: "Hyporoi",    answer: "Échange avec Écaille Draco" },
            { fromId: 61,  fromName: "Têtarte",    toId: 186, toName: "Tarpaud",    answer: "Échange avec Roche Royale" },
            { fromId: 79,  fromName: "Ramoloss",   toId: 199, toName: "Roigada",    answer: "Échange avec Roche Royale" },
            { fromId: 137, fromName: "Porygon",    toId: 233, toName: "Porygon2",   answer: "Échange avec Améliorator" },
            { fromId: 233, fromName: "Porygon2",   toId: 474, toName: "Porygon-Z",  answer: "Échange avec CD Douteux" },
            { fromId: 112, fromName: "Rhinoféros", toId: 464, toName: "Rhinastoc",  answer: "Échange avec Protecteur" },
            { fromId: 125, fromName: "Élektek",    toId: 466, toName: "Élekable",   answer: "Échange avec Électiriseur" },
            { fromId: 126, fromName: "Magmar",     toId: 467, toName: "Maganon",    answer: "Échange avec Magmariseur" },
            { fromId: 42,  fromName: "Nosferalto", toId: 169, toName: "Nostenfer",  answer: "Bonheur élevé" },
            { fromId: 172, fromName: "Pichu",      toId: 25,  toName: "Pikachu",    answer: "Bonheur élevé" },
            { fromId: 175, fromName: "Togepi",     toId: 176, toName: "Togetic",    answer: "Bonheur élevé" },
            { fromId: 133, fromName: "Évoli",      toId: 196, toName: "Mentali",    answer: "Bonheur élevé (de jour)" },
            { fromId: 133, fromName: "Évoli",      toId: 197, toName: "Noctali",    answer: "Bonheur élevé (de nuit)" },
            { fromId: 447, fromName: "Riolu",      toId: 448, toName: "Lucario",    answer: "Bonheur élevé (de jour)" },
            { fromId: 440, fromName: "Ptiravi",    toId: 113, toName: "Leveinard",  answer: "Niveau avec Pierre Ovale (de jour)" },
            { fromId: 215, fromName: "Farfuret",   toId: 461, toName: "Dimoret",    answer: "Niveau avec Griffe Rasoir (de nuit)" },
            { fromId: 207, fromName: "Scorplane",  toId: 472, toName: "Scorvol",    answer: "Niveau avec Croc Rasoir (de nuit)" },
            { fromId: 64,  fromName: "Kadabra",    toId: 65,  toName: "Alakazam",   answer: "Échange" },
            { fromId: 93,  fromName: "Spectrum",   toId: 94,  toName: "Ectoplasma", answer: "Échange" }
        ],
        hard: [
            { fromId: 686,   fromName: "Sepiatop",           toId: 687, toName: "Sepiatroce", answer: "Retourner la console (à partir du niv. 30)" },
            { fromId: 10166, fromName: "Canarticho de Galar",toId: 865, toName: "Palarticho", answer: "3 coups critiques dans un même combat" },
            { fromId: 705,   fromName: "Colimucus",          toId: 706, toName: "Muplodocus", answer: "Niveau 50 sous la pluie" },
            { fromId: 10179, fromName: "Tutafeh de Galar",   toId: 867, toName: "Tutétékri",  answer: "Subir au moins 49 PV de dégâts et passer sous l'arche" },
            { fromId: 674,   fromName: "Pandespiègle",       toId: 675, toName: "Pandarbare", answer: "Niveau 32 avec un Pokémon Ténèbres dans l'équipe" },
            { fromId: 458,   fromName: "Babimanta",          toId: 226, toName: "Démanta",    answer: "Monter de niveau avec un Rémoraid dans l'équipe" },
            { fromId: 616,   fromName: "Escargaume",         toId: 617, toName: "Limaspeed",  answer: "Échange contre Carabing" },
            { fromId: 588,   fromName: "Carabing",           toId: 589, toName: "Lançargot",  answer: "Échange contre Escargaume" },
            { fromId: 281,   fromName: "Kirlia",             toId: 475, toName: "Gallame",    answer: "Pierre Aube (mâle uniquement)" },
            { fromId: 361,   fromName: "Stalgamin",          toId: 478, toName: "Momartik",   answer: "Pierre Aube (femelle uniquement)" },
            { fromId: 415,   fromName: "Apitrini",           toId: 416, toName: "Apireine",   answer: "Niveau 21 (femelle uniquement)" },
            { fromId: 757,   fromName: "Tritox",             toId: 758, toName: "Malamandre", answer: "Niveau 33 (femelle uniquement)" },
            { fromId: 290,   fromName: "Ningale",            toId: 292, toName: "Munja",      answer: "Niveau 20 avec une place libre et une Poké Ball" },
            { fromId: 633,   fromName: "Solochi",            toId: 634, toName: "Diamat",     answer: "Niveau 50" },
            { fromId: 634,   fromName: "Diamat",             toId: 635, toName: "Trioxhydre", answer: "Niveau 64" },
            { fromId: 636,   fromName: "Pyronille",          toId: 637, toName: "Pyrax",      answer: "Niveau 59" },
            { fromId: 624,   fromName: "Scalpion",           toId: 625, toName: "Scalproie",  answer: "Niveau 52" },
            { fromId: 627,   fromName: "Furaiglon",          toId: 628, toName: "Gueriaigle", answer: "Niveau 54" }
        ]
    };

    let currentLevel = null;
    let questions = [];
    let currentQuestionIndex = 0;
    let score = 0;

    showLevelSelection();

    function getRecord(levelId) {
        return Number(localStorage.getItem(`pokevo_evoquiz_best_${levelId}`) || 0);
    }

    function saveRecord(levelId, newScore) {
        const best = getRecord(levelId);
        if (newScore > best) {
            localStorage.setItem(`pokevo_evoquiz_best_${levelId}`, String(newScore));
            return true;
        }
        return false;
    }

    function shuffleArray(arr) {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function showLevelSelection() {
        container.innerHTML = `
            <h2>Choisissez votre niveau</h2>
            <div class="quiz-levels">
                ${Object.values(levelsConfig).map(lvl => `
                    <button type="button" class="level-card ${lvl.cssClass}" data-level="${lvl.id}">
                        <span class="level-badge">${lvl.badge}</span>
                        <span class="level-title">${lvl.title}</span>
                        <p class="level-desc">${lvl.desc}</p>
                        <span class="level-record">Record : ${getRecord(lvl.id)} / ${TOTAL_QUESTIONS}</span>
                    </button>
                `).join('')}
            </div>
        `;

        container.querySelectorAll('.level-card').forEach(btn => {
            btn.addEventListener('click', () => startQuiz(btn.dataset.level));
        });
    }

    function buildChoicesForQuestion(levelId, item) {
        let distractors = [];

        if (levelId === 'easy') {
            if (item.category === 'stone') {
                // Pierre contre d'autres pierres
                distractors = shuffleArray(stonePool.filter(s => s !== item.answer)).slice(0, 3);
            } else {
                // Niveau simple contre d'autres mécanismes (pas d'autres niveaux pièges)
                const otherMechanisms = [
                    ...shuffleArray(stonePool).slice(0, 2),
                    "Échange",
                    "Bonheur élevé"
                ];
                distractors = shuffleArray(otherMechanisms).slice(0, 3);
            }
        } else if (levelId === 'medium') {
            distractors = shuffleArray(mediumPool.filter(c => c !== item.answer)).slice(0, 3);
        } else {
            // Difficile : évite deux "Niveau XX" ensemble si la réponse est déjà un haut niveau
            const isHighLevel = item.answer.startsWith('Niveau ') && !item.answer.includes('(') && !item.answer.includes('pluie');
            const pool = hardPool.filter(c => {
                if (c === item.answer) return false;
                if (isHighLevel && /^Niveau \d+$/.test(c)) return false;
                return true;
            });
            distractors = shuffleArray(pool).slice(0, 3);
        }

        return shuffleArray([item.answer, ...distractors]);
    }

    async function startQuiz(levelId) {
        currentLevel = levelsConfig[levelId];
        score = 0;
        currentQuestionIndex = 0;

        container.innerHTML = `
            <div class="scanner-box">
                <div class="scanner-line"></div>
                <p class="scanner-text">Bzzzt ! Préparation d'EvoQuiz ${currentLevel.title}...</p>
            </div>
        `;

        await new Promise(resolve => setTimeout(resolve, 550));

        const picked = shuffleArray(questionsBank[levelId]).slice(0, TOTAL_QUESTIONS);
        questions = picked.map(item => ({
            ...item,
            choices: buildChoicesForQuestion(levelId, item)
        }));

        renderQuestion();
    }

    function renderQuestion() {
        const q = questions[currentQuestionIndex];
        let answered = false;

        container.innerHTML = `
            <div class="quiz-hud">
                <span class="quiz-hud-level">${currentLevel.title}</span>
                <span class="quiz-hud-progress">Question ${currentQuestionIndex + 1} / ${TOTAL_QUESTIONS}</span>
                <span class="quiz-hud-score">Score : ${score}</span>
            </div>

            <div class="evoquiz-duel">
                <div class="evoquiz-poke">
                    <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${q.fromId}.png"
                         alt="${q.fromName}"
                         onerror="this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${q.fromId}.png'">
                    <span>${q.fromName}</span>
                </div>

                <div class="evoquiz-mystery">
                    <span class="evoquiz-arrow">➔</span>
                    <span class="evoquiz-qmark" id="evo-qmark">?</span>
                    <span class="evoquiz-arrow">➔</span>
                </div>

                <div class="evoquiz-poke">
                    <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${q.toId}.png"
                         alt="${q.toName}"
                         onerror="this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${q.toId}.png'">
                    <span>${q.toName}</span>
                </div>
            </div>

            <p class="evoquiz-instruction">Quelle est la bonne condition d'évolution ?</p>

            <div class="evoquiz-choices">
                ${q.choices.map(choice => `
                    <button type="button" class="evoquiz-choice-btn" data-choice="${choice}">
                        ${choice}
                    </button>
                `).join('')}
            </div>

            <div class="quiz-actions" id="evoquiz-actions"></div>
        `;

        const buttons = container.querySelectorAll('.evoquiz-choice-btn');
        const actionsDiv = document.getElementById('evoquiz-actions');
        const qmarkEl = document.getElementById('evo-qmark');

        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                if (answered) return;
                answered = true;

                const selected = btn.dataset.choice;
                const isCorrect = selected === q.answer;
                if (isCorrect) score++;

                const scoreEl = container.querySelector('.quiz-hud-score');
                if (scoreEl) scoreEl.textContent = `Score : ${score}`;
                if (qmarkEl) qmarkEl.textContent = isCorrect ? '✓' : '✕';

                buttons.forEach(b => {
                    b.disabled = true;
                    if (b.dataset.choice === q.answer) {
                        b.classList.add('correct');
                    } else if (b === btn && !isCorrect) {
                        b.classList.add('wrong');
                    }
                });

                const nextLabel = currentQuestionIndex + 1 < TOTAL_QUESTIONS
                    ? 'Question suivante →'
                    : 'Voir les résultats';

                actionsDiv.innerHTML = `
                    <div class="quiz-feedback ${isCorrect ? 'ok' : 'ko'}">
                        ${isCorrect ? 'Bzzzt ! Exact !' : `Bzzzt... La réponse était : ${q.answer}`}
                    </div>
                    <button type="button" id="evo-next-btn" class="quiz-btn-primary">${nextLabel}</button>
                `;

                document.getElementById('evo-next-btn').addEventListener('click', () => {
                    currentQuestionIndex++;
                    if (currentQuestionIndex < TOTAL_QUESTIONS) {
                        renderQuestion();
                    } else {
                        renderSummary();
                    }
                });
            });
        });
    }

    function renderSummary() {
        const isNewRecord = saveRecord(currentLevel.id, score);
        const best = getRecord(currentLevel.id);

        let message = "Continuez à étudier les mystères de l'évolution !";
        if (score === TOTAL_QUESTIONS) message = "Incroyable ! Un sans-faute digne d'un Professeur Pokémon !";
        else if (score >= 3) message = "Bien joué ! Vous maîtrisez bien les conditions d'évolution.";

        container.innerHTML = `
            <div class="quiz-summary">
                <h2>Résultat — ${currentLevel.title}</h2>
                <p class="quiz-summary-score">${score} / ${TOTAL_QUESTIONS}</p>
                <p>${message}</p>
                <p><strong>${isNewRecord ? '🏆 Nouveau record personnel !' : `Record personnel : ${best} / ${TOTAL_QUESTIONS}`}</strong></p>

                <div class="quiz-summary-actions">
                    <button type="button" id="evo-replay-btn" class="quiz-btn-primary">Rejouer</button>
                    <button type="button" id="evo-change-level-btn" class="quiz-btn-secondary">Changer de niveau</button>
                </div>
            </div>
        `;

        document.getElementById('evo-replay-btn').addEventListener('click', () => startQuiz(currentLevel.id));
        document.getElementById('evo-change-level-btn').addEventListener('click', showLevelSelection);
    }
});
