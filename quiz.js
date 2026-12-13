document.addEventListener('DOMContentLoaded', () => {
    const quizContainer = document.getElementById('quiz-container');
    const TOTAL_QUESTIONS = 5;
    const MAX_CHAIN_ID = 540;

    let frenchDataCache = null;
    const jsonCache = new Map();

    const levelsConfig = {
        easy: {
            id: 'easy',
            title: 'Jeune Dresseur',
            badge: 'Facile',
            cssClass: 'level-easy',
            choicesCount: 3,
            colsClass: 'cols-3',
            multiSelect: false,
            desc: '1 Pokémon et 3 choix : trouvez son évolution directe.'
        },
        medium: {
            id: 'medium',
            title: 'Champion Pokevo',
            badge: 'Intermédiaire',
            cssClass: 'level-medium',
            choicesCount: 6,
            colsClass: 'cols-3',
            multiSelect: true,
            desc: '1 Pokémon et 6 choix : retrouvez toute sa lignée (Base / Niv. 1 / Niv. 2).'
        },
        hard: {
            id: 'hard',
            title: 'Maître Pokevo',
            badge: 'Difficile',
            cssClass: 'level-hard',
            choicesCount: 12,
            colsClass: 'cols-4',
            multiSelect: true,
            desc: '1 Pokémon et 12 choix : toutes les évolutions, Méga et Gigamax inclus !'
        }
    };

    let currentLevel = null;
    let questions = [];
    let currentQuestionIndex = 0;
    let score = 0;

    showLevelSelection();

    function getRecord(levelId) {
        return Number(localStorage.getItem(`pokevo_quiz_best_pts_${levelId}`) || 0);
    }

    function saveRecord(levelId, newScore) {
        const best = getRecord(levelId);
        if (newScore > best) {
            localStorage.setItem(`pokevo_quiz_best_pts_${levelId}`, String(newScore));
            return true;
        }
        return false;
    }

    function showLevelSelection() {
        quizContainer.innerHTML = `
            <h2>Choisissez votre niveau</h2>
            <div class="quiz-levels">
                ${Object.values(levelsConfig).map(lvl => `
                    <button type="button" class="level-card ${lvl.cssClass}" data-level="${lvl.id}">
                        <span class="level-badge">${lvl.badge}</span>
                        <span class="level-title">${lvl.title}</span>
                        <p class="level-desc">${lvl.desc}</p>
                        <span class="level-record">Record : ${getRecord(lvl.id)} pts</span>
                    </button>
                `).join('')}
            </div>
        `;

        quizContainer.querySelectorAll('.level-card').forEach(btn => {
            btn.addEventListener('click', () => startQuiz(btn.dataset.level));
        });
    }

    async function fetchJsonCached(url) {
        if (jsonCache.has(url)) return jsonCache.get(url);
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        jsonCache.set(url, data);
        return data;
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

    function getIdFromUrl(url) {
        const parts = url.split('/');
        return parts[parts.length - 2];
    }

    function shuffleArray(arr) {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function flattenChainNodes(chainNode) {
        const nodes = [];
        function walk(node) {
            const id = getIdFromUrl(node.species.url);
            const directEvoIds = (node.evolves_to || []).map(e => getIdFromUrl(e.species.url));
            nodes.push({ id, directEvoIds, speciesUrl: node.species.url, fallbackName: node.species.name });
            for (const child of (node.evolves_to || [])) {
                walk(child);
            }
        }
        walk(chainNode);
        return nodes;
    }

    function pickDistractors(frList, excludedSpeciesIds, count) {
        const pool = shuffleArray(frList);
        const result = [];
        for (const item of pool) {
            if (result.length >= count) break;
            if (!excludedSpeciesIds.has(String(item.id))) {
                excludedSpeciesIds.add(String(item.id));
                result.push({
                    key: `sp-${item.id}`,
                    artworkId: item.id,
                    name: item.name
                });
            }
        }
        return result;
    }

    async function fetchRandomValidChain() {
        for (let attempt = 0; attempt < 20; attempt++) {
            const randomId = Math.floor(Math.random() * MAX_CHAIN_ID) + 1;
            try {
                const data = await fetchJsonCached(`https://pokeapi.co/api/v2/evolution-chain/${randomId}/`);
                if (data && data.chain) return data.chain;
            } catch {
                // Retry on 404 gaps
            }
        }
        throw new Error("Impossible de récupérer une chaîne d'évolution.");
    }

    function formatMegaName(baseName, apiName) {
        if (apiName.endsWith('-mega-x')) return `Méga-${baseName} X`;
        if (apiName.endsWith('-mega-y')) return `Méga-${baseName} Y`;
        return `Méga-${baseName}`;
    }

    async function buildQuestionForLevel(level, frData, usedChainRoots) {
        for (let attempt = 0; attempt < 15; attempt++) {
            const chain = await fetchRandomValidChain();
            const nodes = flattenChainNodes(chain);
            const rootId = nodes[0].id;

            if (usedChainRoots.has(rootId)) continue;

            // Niveau Facile : 1 Pokémon avec au moins 1 évolution directe + 3 choix
            if (level.id === 'easy') {
                const evolvable = nodes.filter(n => n.directEvoIds.length > 0);
                if (evolvable.length === 0) continue;

                usedChainRoots.add(rootId);
                const promptNode = evolvable[Math.floor(Math.random() * evolvable.length)];
                const targetId = promptNode.directEvoIds[Math.floor(Math.random() * promptNode.directEvoIds.length)];

                const excluded = new Set(nodes.map(n => String(n.id)));
                const targetItem = {
                    key: `sp-${targetId}`,
                    artworkId: targetId,
                    name: frData.byId[targetId] || `#${targetId}`
                };
                const distractors = pickDistractors(frData.list, excluded, level.choicesCount - 1);

                return {
                    prompt: {
                        artworkId: promptNode.id,
                        name: frData.byId[promptNode.id] || promptNode.fallbackName
                    },
                    instruction: "Quelle est l'évolution directe de ce Pokémon ?",
                    correctKeys: new Set([targetItem.key]),
                    choices: shuffleArray([targetItem, ...distractors])
                };
            }

            // Niveau Intermédiaire : lignée complète (Base/Niv.1/Niv.2, sans Méga/Gmax) + 6 choix
            if (level.id === 'medium') {
                if (nodes.length < 2 || nodes.length > 6) continue;

                usedChainRoots.add(rootId);
                const promptNode = nodes[Math.floor(Math.random() * nodes.length)];
                const otherNodes = nodes.filter(n => n.id !== promptNode.id);

                const excluded = new Set(nodes.map(n => String(n.id)));
                const targets = otherNodes.map(n => ({
                    key: `sp-${n.id}`,
                    artworkId: n.id,
                    name: frData.byId[n.id] || n.fallbackName
                }));
                const distractors = pickDistractors(frData.list, excluded, level.choicesCount - targets.length);

                return {
                    prompt: {
                        artworkId: promptNode.id,
                        name: frData.byId[promptNode.id] || promptNode.fallbackName
                    },
                    instruction: "Sélectionnez toute sa lignée évolutive (Base / Niv. 1 / Niv. 2) :",
                    correctKeys: new Set(targets.map(t => t.key)),
                    choices: shuffleArray([...targets, ...distractors])
                };
            }

            // Niveau Difficile : toutes les évolutions + Méga-Évolutions + Gigamax + 12 choix
            if (level.id === 'hard') {
                if (nodes.length < 2) continue;

                usedChainRoots.add(rootId);
                const promptNode = nodes[Math.floor(Math.random() * nodes.length)];
                const targets = [];

                // Ajoute les autres stades normaux
                for (const n of nodes) {
                    if (n.id !== promptNode.id) {
                        targets.push({
                            key: `sp-${n.id}`,
                            artworkId: n.id,
                            name: frData.byId[n.id] || n.fallbackName
                        });
                    }
                }

                // Vérifie les Méga-Évolutions et Gigamax de toute la lignée
                const speciesResponses = await Promise.all(
                    nodes.map(n => fetchJsonCached(`https://pokeapi.co/api/v2/pokemon-species/${n.id}/`).catch(() => null))
                );

                for (let i = 0; i < nodes.length; i++) {
                    const spData = speciesResponses[i];
                    if (!spData || !spData.varieties) continue;

                    const baseName = frData.byId[nodes[i].id] || nodes[i].fallbackName;
                    for (const v of spData.varieties) {
                        const vName = v.pokemon && v.pokemon.name;
                        if (!vName) continue;

                        if (vName.includes('-mega')) {
                            const vId = getIdFromUrl(v.pokemon.url);
                            targets.push({
                                key: `mega-${vId}`,
                                artworkId: vId,
                                name: formatMegaName(baseName, vName)
                            });
                        } else if (vName.endsWith('-gmax')) {
                            const vId = getIdFromUrl(v.pokemon.url);
                            targets.push({
                                key: `gmax-${vId}`,
                                artworkId: vId,
                                name: `${baseName} Gigamax`
                            });
                        }
                    }
                }

                const cappedTargets = targets.slice(0, level.choicesCount - 1);
                const excluded = new Set(nodes.map(n => String(n.id)));
                const distractors = pickDistractors(frData.list, excluded, level.choicesCount - cappedTargets.length);

                return {
                    prompt: {
                        artworkId: promptNode.id,
                        name: frData.byId[promptNode.id] || promptNode.fallbackName
                    },
                    instruction: "Sélectionnez TOUTES ses évolutions (Méga et Gigamax inclus !) :",
                    correctKeys: new Set(cappedTargets.map(t => t.key)),
                    choices: shuffleArray([...cappedTargets, ...distractors])
                };
            }
        }
        throw new Error("Impossible de générer la question.");
    }

    async function startQuiz(levelId) {
        currentLevel = levelsConfig[levelId];
        score = 0;
        currentQuestionIndex = 0;
        questions = [];

        quizContainer.innerHTML = `
            <div class="scanner-box">
                <div class="scanner-line"></div>
                <p class="scanner-text">Bzzzt ! Préparation du quiz ${currentLevel.title}...</p>
            </div>
        `;

        try {
            const frData = await loadFrenchData();
            const usedChainRoots = new Set();

            const generated = [];
            for (let i = 0; i < TOTAL_QUESTIONS; i++) {
                generated.push(await buildQuestionForLevel(currentLevel, frData, usedChainRoots));
            }
            questions = generated;
            renderQuestion();
        } catch (err) {
            quizContainer.innerHTML = `
                <p class="error">Bzzzt ?! Erreur lors du chargement du quiz : ${err.message}</p>
                <div class="quiz-actions">
                    <button type="button" class="quiz-btn-secondary" id="retry-menu-btn">Retour aux niveaux</button>
                </div>
            `;
            document.getElementById('retry-menu-btn').addEventListener('click', showLevelSelection);
        }
    }

        function renderQuestion() {
        const q = questions[currentQuestionIndex];
        const selectedKeys = new Set();
        const maxSelections = q.correctKeys.size;
        let answered = false;

        const counterHtml = currentLevel.multiSelect
            ? `<span id="selection-counter" class="quiz-selection-counter">Sélections : 0 / ${maxSelections}</span>`
            : '';

        quizContainer.innerHTML = `
            <div class="quiz-hud">
                <span class="quiz-hud-level">${currentLevel.title}</span>
                <span class="quiz-hud-progress">Question ${currentQuestionIndex + 1} / ${TOTAL_QUESTIONS}</span>
                <span class="quiz-hud-score">Score : ${score} pts</span>
            </div>

            <div class="quiz-prompt-box">
                <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${q.prompt.artworkId}.png"
                     alt="${q.prompt.name}"
                     onerror="this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${q.prompt.artworkId}.png'">
                <div class="quiz-prompt-text">
                    <h3>${q.prompt.name}</h3>
                    <p>${q.instruction}</p>
                    ${counterHtml}
                </div>
            </div>

            <div class="quiz-options-grid ${currentLevel.colsClass}">
                ${q.choices.map(choice => `
                    <button type="button" class="quiz-option" data-key="${choice.key}">
                        <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${choice.artworkId}.png"
                             alt="${choice.name}"
                             onerror="this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${choice.artworkId}.png'">
                        <span class="quiz-option-name">${choice.name}</span>
                    </button>
                `).join('')}
            </div>

            <div class="quiz-actions" id="quiz-actions">
                ${currentLevel.multiSelect ? '<button type="button" id="validate-btn" class="quiz-btn-primary">Valider</button>' : ''}
            </div>
        `;

        const optionButtons = quizContainer.querySelectorAll('.quiz-option');
        const actionsDiv = document.getElementById('quiz-actions');
        const counterEl = document.getElementById('selection-counter');

        function updateCounter() {
            if (!counterEl) return;
            counterEl.textContent = `Sélections : ${selectedKeys.size} / ${maxSelections}`;
            counterEl.classList.toggle('full', selectedKeys.size >= maxSelections);
        }

        function evaluateAnswer() {
            if (answered) return;
            answered = true;

            let pointsEarned = 0;
            for (const key of selectedKeys) {
                if (q.correctKeys.has(key)) {
                    pointsEarned++;
                }
            }

            const isExactMatch = (pointsEarned === maxSelections) && (selectedKeys.size === maxSelections);
            score += pointsEarned;

            const scoreEl = quizContainer.querySelector('.quiz-hud-score');
            if (scoreEl) scoreEl.textContent = `Score : ${score} pts`;

            optionButtons.forEach(btn => {
                btn.disabled = true;
                btn.classList.remove('selected');
                const key = btn.dataset.key;
                const wasSelected = selectedKeys.has(key);
                const isCorrect = q.correctKeys.has(key);

                if (wasSelected && isCorrect) btn.classList.add('correct');
                else if (wasSelected && !isCorrect) btn.classList.add('wrong');
                else if (!wasSelected && isCorrect) btn.classList.add('missed');
            });

            const nextLabel = currentQuestionIndex + 1 < TOTAL_QUESTIONS
                ? 'Question suivante →'
                : 'Voir les résultats';

            const ptsLabel = `${pointsEarned} point${pointsEarned > 1 ? 's' : ''}`;
            let feedbackText = `Bzzzt... 0 point !`;
            if (isExactMatch) {
                feedbackText = `Bzzzt ! Sans-faute ! (+${ptsLabel})`;
            } else if (pointsEarned > 0) {
                feedbackText = `Bzzzt ! +${ptsLabel} (${maxSelections} attendus)`;
            }

            actionsDiv.innerHTML = `
                <div class="quiz-feedback ${pointsEarned > 0 ? 'ok' : 'ko'}">
                    ${feedbackText}
                </div>
                <button type="button" id="next-btn" class="quiz-btn-primary">${nextLabel}</button>
            `;

            document.getElementById('next-btn').addEventListener('click', () => {
                currentQuestionIndex++;
                if (currentQuestionIndex < TOTAL_QUESTIONS) {
                    renderQuestion();
                } else {
                    renderSummary();
                }
            });
        }

        optionButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                if (answered) return;
                const key = btn.dataset.key;

                if (!currentLevel.multiSelect) {
                    selectedKeys.add(key);
                    evaluateAnswer();
                } else {
                    if (selectedKeys.has(key)) {
                        selectedKeys.delete(key);
                        btn.classList.remove('selected');
                        updateCounter();
                    } else if (selectedKeys.size < maxSelections) {
                        selectedKeys.add(key);
                        btn.classList.add('selected');
                        updateCounter();
                    } else if (counterEl) {
                        counterEl.classList.remove('shake');
                        void counterEl.offsetWidth;
                        counterEl.classList.add('shake');
                    }
                }
            });
        });

        if (currentLevel.multiSelect) {
            document.getElementById('validate-btn').addEventListener('click', () => {
                if (selectedKeys.size === 0) return;
                evaluateAnswer();
            });
        }
    }

    function renderSummary() {
        const maxScore = questions.reduce((sum, q) => sum + q.correctKeys.size, 0);
        const isNewRecord = saveRecord(currentLevel.id, score);
        const best = getRecord(currentLevel.id);

        const ratio = maxScore > 0 ? score / maxScore : 0;
        let message = "Continuez à explorer le Pokédex !";
        if (ratio === 1) message = "Incroyable ! Un sans-faute digne d'un vrai Maître !";
        else if (ratio >= 0.6) message = "Bien joué ! Vous connaissez déjà bien les évolutions.";

        quizContainer.innerHTML = `
            <div class="quiz-summary">
                <h2>Résultat — ${currentLevel.title}</h2>
                <p class="quiz-summary-score">${score} / ${maxScore} pts</p>
                <p>${message}</p>
                <p><strong>${isNewRecord ? '🏆 Nouveau record personnel !' : `Record personnel : ${best} pts`}</strong></p>

                <div class="quiz-summary-actions">
                    <button type="button" id="replay-btn" class="quiz-btn-primary">Rejouer</button>
                    <button type="button" id="change-level-btn" class="quiz-btn-secondary">Changer de niveau</button>
                </div>
            </div>
        `;

        document.getElementById('replay-btn').addEventListener('click', () => startQuiz(currentLevel.id));
        document.getElementById('change-level-btn').addEventListener('click', showLevelSelection);
    }
});
