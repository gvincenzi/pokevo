document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('identiquiz-container');
    const TOTAL_QUESTIONS = 5;

    const allTypesFr = [
        { key: "normal",   label: "Normal" },
        { key: "fire",     label: "Feu" },
        { key: "water",    label: "Eau" },
        { key: "electric", label: "Électrik" },
        { key: "grass",    label: "Plante" },
        { key: "ice",      label: "Glace" },
        { key: "fighting", label: "Combat" },
        { key: "poison",   label: "Poison" },
        { key: "ground",   label: "Sol" },
        { key: "flying",   label: "Vol" },
        { key: "psychic",  label: "Psy" },
        { key: "bug",      label: "Insecte" },
        { key: "rock",     label: "Roche" },
        { key: "ghost",    label: "Spectre" },
        { key: "dragon",   label: "Dragon" },
        { key: "dark",     label: "Ténèbres" },
        { key: "steel",    label: "Acier" },
        { key: "fairy",    label: "Fée" }
    ];

    const levelsConfig = {
        easy: {
            id: 'easy',
            title: 'Jeune Dresseur',
            badge: 'Facile',
            cssClass: 'level-easy',
            askTypes: false,
            silhouette: false,
            maxPoints: 5,
            desc: 'Image en couleur : devinez le nom du Pokémon parmi 4 choix.'
        },
        medium: {
            id: 'medium',
            title: 'Champion Pokevo',
            badge: 'Intermédiaire',
            cssClass: 'level-medium',
            askTypes: true,
            silhouette: false,
            maxPoints: 10,
            desc: 'Image en couleur : devinez le nom et les types (+2 pts max par manche).'
        },
        hard: {
            id: 'hard',
            title: 'Maître Pokevo',
            badge: 'Difficile',
            cssClass: 'level-hard',
            askTypes: true,
            silhouette: true,
            maxPoints: 10,
            desc: 'Silhouette grise unie : devinez le nom et les types sans les couleurs !'
        }
    };

    let frenchDataCache = null;
    let currentLevel = null;
    let questions = [];
    let currentQuestionIndex = 0;
    let score = 0;

    showLevelSelection();

    function getRecord(levelId) {
        return Number(localStorage.getItem(`pokevo_identiquiz_best_${levelId}`) || 0);
    }

    function saveRecord(levelId, newScore) {
        const best = getRecord(levelId);
        if (newScore > best) {
            localStorage.setItem(`pokevo_identiquiz_best_${levelId}`, String(newScore));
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
                        <span class="level-record">Record : ${getRecord(lvl.id)} / ${lvl.maxPoints} pts</span>
                    </button>
                `).join('')}
            </div>
        `;

        container.querySelectorAll('.level-card').forEach(btn => {
            btn.addEventListener('click', () => startQuiz(btn.dataset.level));
        });
    }

    async function loadFrenchData() {
        if (frenchDataCache) return frenchDataCache;

        try {
            const cached = localStorage.getItem('pokevo_fr_list_v1');
            if (cached) {
                const list = JSON.parse(cached);
                if (Array.isArray(list) && list.length > 100) {
                    const byId = {};
                    for (const item of list) byId[item.id] = item.name;
                    frenchDataCache = { list, byId };
                    return frenchDataCache;
                }
            }
        } catch {
            // Ignore localStorage errors
        }

        const response = await fetch('https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species_names.csv');
        const csvText = await response.text();
        const lines = csvText.split('\n');
        const list = [];
        const byId = {};

        for (const line of lines) {
            const match = line.match(/^(\d+),5,([^,]+)/);
            if (match) {
                const id = match[1];
                const name = match[2].replace(/^"|"$/g, '').trim();
                list.push({ id, name });
                byId[id] = name;
            }
        }

        frenchDataCache = { list, byId };
        return frenchDataCache;
    }

    async function fetchRandomPokemonQuestion(frData, usedIds) {
        const pool = shuffleArray(frData.list);
        for (const candidate of pool) {
            if (usedIds.has(candidate.id)) continue;

            try {
                const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${candidate.id}`);
                if (!res.ok) continue;
                const data = await res.json();

                usedIds.add(candidate.id);
                const types = data.types
                    .sort((a, b) => a.slot - b.slot)
                    .map(t => t.type.name);

                const distractors = shuffleArray(
                    frData.list.filter(item => item.id !== candidate.id)
                ).slice(0, 3).map(item => item.name);

                return {
                    id: candidate.id,
                    name: candidate.name,
                    types: new Set(types),
                    nameChoices: shuffleArray([candidate.name, ...distractors])
                };
            } catch {
                // Essaie le prochain Pokémon
            }
        }
        throw new Error("Impossible de charger les Pokémon.");
    }

    async function startQuiz(levelId) {
        currentLevel = levelsConfig[levelId];
        score = 0;
        currentQuestionIndex = 0;
        questions = [];

        container.innerHTML = `
            <div class="scanner-box">
                <div class="scanner-line"></div>
                <p class="scanner-text">Bzzzt ! Préparation de PokédentiQuiz ${currentLevel.title}...</p>
            </div>
        `;

        try {
            const frData = await loadFrenchData();
            const usedIds = new Set();

            const generated = await Promise.all(
                Array.from({ length: TOTAL_QUESTIONS }, () => fetchRandomPokemonQuestion(frData, usedIds))
            );
            questions = generated;
            renderQuestion();
        } catch (err) {
            container.innerHTML = `
                <p class="error">Bzzzt ?! Erreur : ${err.message}</p>
                <div class="quiz-actions">
                    <button type="button" class="quiz-btn-secondary" id="identi-retry-btn">Retour aux niveaux</button>
                </div>
            `;
            document.getElementById('identi-retry-btn').addEventListener('click', showLevelSelection);
        }
    }

        function renderQuestion() {
        const q = questions[currentQuestionIndex];
        const maxTypes = q.types.size;
        let selectedName = null;
        const selectedTypes = new Set();
        let answered = false;

        const typesSectionHtml = currentLevel.askTypes
            ? `
                <div class="identi-section">
                    <p class="identi-section-title">
                        <span>2. Sélectionnez ${maxTypes > 1 ? 'ses types' : 'son type'}</span>
                        <span id="type-counter" class="quiz-selection-counter">Types : 0 / ${maxTypes}</span>
                    </p>
                    <div class="identi-types-grid">
                        ${allTypesFr.map(t => `
                            <button type="button" class="identi-type-btn type-${t.key}" data-type="${t.key}">
                                ${t.label}
                            </button>
                        `).join('')}
                    </div>
                </div>
              `
            : '';

        container.innerHTML = `
            <div class="quiz-hud">
                <span class="quiz-hud-level">${currentLevel.title}</span>
                <span class="quiz-hud-progress">Question ${currentQuestionIndex + 1} / ${TOTAL_QUESTIONS}</span>
                <span class="quiz-hud-score">Score : ${score} pts</span>
            </div>

            <div class="identi-stage">
                <img id="identi-img"
                     class="${currentLevel.silhouette ? 'silhouette' : ''}"
                     src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${q.id}.png"
                     alt="Pokémon mystère"
                     onerror="this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${q.id}.png'">
                <p class="identi-stage-hint" id="identi-hint">
                    ${currentLevel.silhouette ? 'Quel est ce Pokémon ?' : 'Observez bien ce Pokémon !'}
                </p>
            </div>

            <div class="identi-section">
                <p class="identi-section-title">
                    <span>${currentLevel.askTypes ? '1. Quel est son nom ?' : 'Quel est son nom ?'}</span>
                </p>
                <div class="identi-names-grid">
                    ${q.nameChoices.map(name => `
                        <button type="button" class="identi-name-btn" data-name="${name}">
                            ${name}
                        </button>
                    `).join('')}
                </div>
            </div>

            ${typesSectionHtml}

            <div class="quiz-actions" id="identi-actions">
                ${currentLevel.askTypes ? '<button type="button" id="identi-validate-btn" class="quiz-btn-primary" disabled>Valider</button>' : ''}
            </div>
        `;

        const nameButtons = container.querySelectorAll('.identi-name-btn');
        const typeButtons = container.querySelectorAll('.identi-type-btn');
        const typeCounterEl = document.getElementById('type-counter');
        const validateBtn = document.getElementById('identi-validate-btn');
        const actionsDiv = document.getElementById('identi-actions');
        const imgEl = document.getElementById('identi-img');
        const hintEl = document.getElementById('identi-hint');

        function updateValidateState() {
            if (!validateBtn) return;
            validateBtn.disabled = !(selectedName && selectedTypes.size === maxTypes);
        }

        function evaluateAnswer() {
            if (answered) return;
            answered = true;

            imgEl.classList.remove('silhouette');
            if (hintEl) hintEl.textContent = `C'était ${q.name} !`;

            let pointsEarned = 0;
            const nameCorrect = selectedName === q.name;
            if (nameCorrect) pointsEarned++;

            nameButtons.forEach(btn => {
                btn.disabled = true;
                btn.classList.remove('selected');
                const n = btn.dataset.name;
                if (n === q.name) {
                    btn.classList.add(nameCorrect ? 'correct' : 'missed');
                } else if (n === selectedName) {
                    btn.classList.add('wrong');
                }
            });

            let typesCorrect = true;
            if (currentLevel.askTypes) {
                const typesGrid = container.querySelector('.identi-types-grid');
                if (typesGrid) typesGrid.classList.add('evaluated');

                typesCorrect = selectedTypes.size === q.types.size;
                if (typesCorrect) {
                    for (const t of selectedTypes) {
                        if (!q.types.has(t)) {
                            typesCorrect = false;
                            break;
                        }
                    }
                }
                if (typesCorrect) pointsEarned++;

                typeButtons.forEach(btn => {
                    btn.disabled = true;
                    btn.classList.remove('selected');
                    const t = btn.dataset.type;
                    const wasSelected = selectedTypes.has(t);
                    const isExpected = q.types.has(t);

                    if (wasSelected && isExpected) btn.classList.add('correct');
                    else if (wasSelected && !isExpected) btn.classList.add('wrong');
                    else if (!wasSelected && isExpected) btn.classList.add('missed');
                    else btn.classList.add('irrelevant');
                });
            }

            score += pointsEarned;
            const scoreEl = container.querySelector('.quiz-hud-score');
            if (scoreEl) scoreEl.textContent = `Score : ${score} pts`;

            const maxForTurn = currentLevel.askTypes ? 2 : 1;
            const nextLabel = currentQuestionIndex + 1 < TOTAL_QUESTIONS
                ? 'Question suivante →'
                : 'Voir les résultats';

            let feedbackMsg = 'Bzzzt... 0 point !';
            if (pointsEarned === maxForTurn) {
                feedbackMsg = `Bzzzt ! Parfait ! (+${pointsEarned} pt${pointsEarned > 1 ? 's' : ''})`;
            } else if (pointsEarned > 0) {
                feedbackMsg = `Bzzzt ! +1 point (${nameCorrect ? 'Nom correct' : 'Types corrects'})`;
            }

            actionsDiv.innerHTML = `
                <div class="quiz-feedback ${pointsEarned > 0 ? 'ok' : 'ko'}">
                    ${feedbackMsg}
                </div>
                <button type="button" id="identi-next-btn" class="quiz-btn-primary">${nextLabel}</button>
            `;

            document.getElementById('identi-next-btn').addEventListener('click', () => {
                currentQuestionIndex++;
                if (currentQuestionIndex < TOTAL_QUESTIONS) {
                    renderQuestion();
                } else {
                    renderSummary();
                }
            });
        }

        nameButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                if (answered) return;
                selectedName = btn.dataset.name;

                if (!currentLevel.askTypes) {
                    evaluateAnswer();
                } else {
                    nameButtons.forEach(b => b.classList.remove('selected'));
                    btn.classList.add('selected');
                    updateValidateState();
                }
            });
        });

        if (currentLevel.askTypes) {
            typeButtons.forEach(btn => {
                btn.addEventListener('click', () => {
                    if (answered) return;
                    const t = btn.dataset.type;

                    if (selectedTypes.has(t)) {
                        selectedTypes.delete(t);
                        btn.classList.remove('selected');
                    } else if (selectedTypes.size < maxTypes) {
                        selectedTypes.add(t);
                        btn.classList.add('selected');
                    } else if (typeCounterEl) {
                        typeCounterEl.classList.remove('shake');
                        void typeCounterEl.offsetWidth;
                        typeCounterEl.classList.add('shake');
                    }

                    if (typeCounterEl) {
                        typeCounterEl.textContent = `Types : ${selectedTypes.size} / ${maxTypes}`;
                        typeCounterEl.classList.toggle('full', selectedTypes.size >= maxTypes);
                    }
                    updateValidateState();
                });
            });

            validateBtn.addEventListener('click', evaluateAnswer);
        }
    }

    function renderSummary() {
        const isNewRecord = saveRecord(currentLevel.id, score);
        const best = getRecord(currentLevel.id);

        const ratio = score / currentLevel.maxPoints;
        let message = "Continuez à observer le Pokédex !";
        if (ratio === 1) message = "Incroyable ! Vous reconnaissez chaque Pokémon au premier coup d'œil !";
        else if (ratio >= 0.6) message = "Bien joué ! Votre œil de Dresseur est affûté.";

        container.innerHTML = `
            <div class="quiz-summary">
                <h2>Résultat — ${currentLevel.title}</h2>
                <p class="quiz-summary-score">${score} / ${currentLevel.maxPoints} pts</p>
                <p>${message}</p>
                <p><strong>${isNewRecord ? '🏆 Nouveau record personnel !' : `Record personnel : ${best} / ${currentLevel.maxPoints} pts`}</strong></p>

                <div class="quiz-summary-actions">
                    <button type="button" id="identi-replay-btn" class="quiz-btn-primary">Rejouer</button>
                    <button type="button" id="identi-change-level-btn" class="quiz-btn-secondary">Changer de niveau</button>
                </div>
            </div>
        `;

        document.getElementById('identi-replay-btn').addEventListener('click', () => startQuiz(currentLevel.id));
        document.getElementById('identi-change-level-btn').addEventListener('click', showLevelSelection);
    }
});
