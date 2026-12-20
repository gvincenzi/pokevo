document.addEventListener('DOMContentLoaded', () => {
    const searchBtn = document.getElementById('search-btn');
    const pokemonInput = document.getElementById('pokemon-input');
    const autocompleteList = document.getElementById('autocomplete-list');

    const resultsDiv = document.getElementById('results');
    const homeTitle = document.getElementById('home-title');
    const initialResultsHtml = resultsDiv.innerHTML;

    function resetToHome() {
        pokemonInput.value = '';
        closeAutocomplete();
        resultsDiv.innerHTML = initialResultsHtml;
        pokemonInput.focus();
    }

    if (homeTitle) {
        homeTitle.addEventListener('click', resetToHome);
    }

    const lightbox = document.getElementById('image-lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxCaption = document.getElementById('lightbox-caption');
    const lightboxClose = document.getElementById('lightbox-close');

    function openLightbox(src, title) {
        lightboxImg.src = src;
        lightboxImg.alt = title;
        lightboxCaption.textContent = title;
        lightbox.hidden = false;
    }

    function closeLightbox() {
        lightbox.hidden = true;
        lightboxImg.src = '';
    }

    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
    });


    let frenchPokemonList = null;
    let frenchPokemonIndex = null;
    let activeSuggestionIndex = -1;
    let currentSuggestions = [];
    const resourceCache = new Map();

    const statLabelsFr = {
        "hp": "PV",
        "attack": "Attaque",
        "defense": "Défense",
        "special-attack": "Atq. Spé",
        "special-defense": "Déf. Spé",
        "speed": "Vitesse"
    };

    // Précharge l'index français en arrière-plan pour un autocomplete instantané
    loadFrenchData();

    searchBtn.addEventListener('click', () => {
        const query = pokemonInput.value.trim();
        closeAutocomplete();
        if (query) searchPokemon(query);
    });

    pokemonInput.addEventListener('input', async () => {
        const cleanVal = normalizeText(pokemonInput.value);
        if (cleanVal.length < 2 || /^\d+$/.test(cleanVal)) {
            closeAutocomplete();
            return;
        }

        const { list } = await loadFrenchData();
        const matches = list
            .filter(item => item.norm.includes(cleanVal))
            .sort((a, b) => {
                const aStarts = a.norm.startsWith(cleanVal);
                const bStarts = b.norm.startsWith(cleanVal);
                if (aStarts !== bStarts) return aStarts ? -1 : 1;
                return a.name.localeCompare(b.name, 'fr');
            })
            .slice(0, 6);

        renderAutocomplete(matches);
    });

    pokemonInput.addEventListener('keydown', (e) => {
        if (autocompleteList.hidden || currentSuggestions.length === 0) {
            if (e.key === 'Enter') {
                const query = pokemonInput.value.trim();
                closeAutocomplete();
                if (query) searchPokemon(query);
            }
            return;
        }

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            activeSuggestionIndex = (activeSuggestionIndex + 1) % currentSuggestions.length;
            updateActiveSuggestion();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            activeSuggestionIndex = (activeSuggestionIndex - 1 + currentSuggestions.length) % currentSuggestions.length;
            updateActiveSuggestion();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (activeSuggestionIndex >= 0 && currentSuggestions[activeSuggestionIndex]) {
                selectSuggestion(currentSuggestions[activeSuggestionIndex]);
            } else {
                const query = pokemonInput.value.trim();
                closeAutocomplete();
                if (query) searchPokemon(query);
            }
        } else if (e.key === 'Escape') {
            closeAutocomplete();
        }
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.input-wrapper')) {
            closeAutocomplete();
        }
    });

    function renderAutocomplete(matches) {
        currentSuggestions = matches;
        activeSuggestionIndex = -1;

        if (matches.length === 0) {
            closeAutocomplete();
            return;
        }

        autocompleteList.innerHTML = matches.map((item, idx) => `
            <li class="autocomplete-item" data-index="${idx}">
                <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${item.id}.png" alt="${item.name}">
                <span class="autocomplete-name">${item.name}</span>
                <span class="autocomplete-id">#${item.id}</span>
            </li>
        `).join('');

        autocompleteList.querySelectorAll('.autocomplete-item').forEach(li => {
            li.addEventListener('click', () => {
                const item = currentSuggestions[Number(li.dataset.index)];
                if (item) selectSuggestion(item);
            });
        });

        autocompleteList.hidden = false;
    }

    function updateActiveSuggestion() {
        const items = autocompleteList.querySelectorAll('.autocomplete-item');
        items.forEach((el, idx) => {
            el.classList.toggle('active', idx === activeSuggestionIndex);
        });
    }

    function selectSuggestion(item) {
        pokemonInput.value = item.name;
        closeAutocomplete();
        searchPokemon(item.id);
    }

    function closeAutocomplete() {
        autocompleteList.hidden = true;
        autocompleteList.innerHTML = '';
        currentSuggestions = [];
        activeSuggestionIndex = -1;
    }

    function normalizeText(text) {
        return text
            .trim()
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    async function fetchJsonCached(url) {
        if (resourceCache.has(url)) return resourceCache.get(url);
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Erreur HTTP ${res.status}`);
        const data = await res.json();
        resourceCache.set(url, data);
        return data;
    }

    async function loadFrenchData() {
        if (frenchPokemonList && frenchPokemonIndex) {
            return { list: frenchPokemonList, index: frenchPokemonIndex };
        }

        try {
            const cached = localStorage.getItem('pokevo_fr_list_v1');
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > 100) {
                    frenchPokemonList = parsed;
                    frenchPokemonIndex = {};
                    for (const item of parsed) {
                        frenchPokemonIndex[item.norm] = item.id;
                    }
                    return { list: frenchPokemonList, index: frenchPokemonIndex };
                }
            }
        } catch {
            // Ignore les erreurs localStorage
        }

        try {
            const response = await fetch('https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species_names.csv');
            if (!response.ok) throw new Error("Impossible de charger l'index français");

            const csvText = await response.text();
            const lines = csvText.split('\n');
            const list = [];
            const index = {};

            for (const line of lines) {
                const match = line.match(/^(\d+),5,([^,]+)/);
                if (match) {
                    const id = match[1];
                    const name = match[2].replace(/^"|"$/g, '').trim();
                    const norm = normalizeText(name);
                    list.push({ id, name, norm });
                    index[norm] = id;
                }
            }

            if (list.length > 0) {
                frenchPokemonList = list;
                frenchPokemonIndex = index;
                try {
                    localStorage.setItem('pokevo_fr_list_v1', JSON.stringify(list));
                } catch {
                    // Ignore si localStorage est plein ou bloqué
                }
            }
            return { list, index };
        } catch (err) {
            console.error("Erreur index français :", err);
            return { list: [], index: {} };
        }
    }

    async function searchPokemon(rawInput) {
        const resultsDiv = document.getElementById('results');
        resultsDiv.innerHTML = `
            <div class="scanner-box">
                <div class="scanner-line"></div>
                <p class="scanner-text">Bzzzt ! Analyse en cours...</p>
            </div>
        `;

        const cleanInput = normalizeText(String(rawInput));
        const minScanTime = new Promise(resolve => setTimeout(resolve, 600));

        try {
            let speciesIdOrName = cleanInput;

            if (!/^\d+$/.test(cleanInput)) {
                const { index } = await loadFrenchData();
                if (index[cleanInput]) {
                    speciesIdOrName = index[cleanInput];
                }
            }

            const speciesResponse = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${speciesIdOrName}`);
            if (!speciesResponse.ok) throw new Error("Pokémon introuvable");
            const species = await speciesResponse.json();

            const evolutionResponse = await fetch(species.evolution_chain.url);
            const evolutionData = await evolutionResponse.json();

            await displayEvolutionChain(evolutionData.chain, minScanTime);
        } catch (error) {
            resultsDiv.innerHTML = `
                <p class="error">
                    Bzzzt ?! Erreur : ${error.message}.<br><br>
                    Essayez avec un nom français (ex : bulbizarre, évoli, dracaufeu), anglais ou un numéro Pokédex (ex : 25).
                </p>
                <div class="quiz-actions">
                    <button type="button" id="error-home-btn" class="back-link">← Accueil</button>
                </div>
            `;
            document.getElementById('error-home-btn').addEventListener('click', resetToHome);
        }
    }

    async function displayEvolutionChain(chain, minScanTime) {
        const chainDiv = document.createElement('div');
        chainDiv.className = 'evolution-chain';
        const treeData = { root: null };

        await Promise.all([
            processEvolutionStep(chain, chainDiv, treeData),
            minScanTime
        ]);

        const resultsDiv = document.getElementById('results');
        resultsDiv.innerHTML = `
            <div class="results-header">
                <h2>Chaîne d'évolution</h2>
                <button type="button" id="reset-home-btn" class="back-link">← Accueil</button>
            </div>
        `;
        document.getElementById('reset-home-btn').addEventListener('click', resetToHome);
        if (treeData.root) {
            resultsDiv.appendChild(renderEvolutionTree(treeData.root));
        }
        resultsDiv.appendChild(chainDiv);
    }

    function renderEvolutionTree(rootNode) {
        const wrapper = document.createElement('div');
        wrapper.className = 'evo-tree-box';
        wrapper.innerHTML = '<p class="evo-tree-title">Arbre d\'évolution (cliquez sur un Pokémon)</p>';

        const treeContainer = document.createElement('div');
        treeContainer.className = 'evo-tree';

        function createNodeButton(node) {
            const nodeBtn = document.createElement('button');
            nodeBtn.type = 'button';
            nodeBtn.className = `tree-node${node.isMega ? ' is-mega' : ''}${node.isGmax ? ' is-gmax' : ''}`;
            nodeBtn.innerHTML = `
                <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${node.artworkId}.png"
                     alt="${node.name}"
                     onerror="this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${node.artworkId}.png'">
                <span class="tree-node-name">${node.name}</span>
            `;

            nodeBtn.addEventListener('click', () => {
                const targetCard = document.getElementById(node.cardId);
                if (targetCard) {
                    targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    targetCard.classList.remove('highlight-flash');
                    void targetCard.offsetWidth;
                    targetCard.classList.add('highlight-flash');
                }
            });

            return nodeBtn;
        }

        function buildBranch(node) {
            const branch = document.createElement('div');
            branch.className = 'tree-branch';

            const stageCol = document.createElement('div');
            stageCol.className = 'tree-stage-col';
            stageCol.appendChild(createNodeButton(node));

            // Mega e Gigamax posizionati sotto al Pokémon
            if (node.specials && node.specials.length > 0) {
                const specialsDiv = document.createElement('div');
                specialsDiv.className = 'tree-specials';

                for (const spec of node.specials) {
                    const specItem = document.createElement('div');
                    specItem.className = 'tree-special-item';

                    const condClass = spec.isMega ? ' is-mega' : (spec.isGmax ? ' is-gmax' : '');
                    const vConn = document.createElement('div');
                    vConn.className = 'tree-connector-vertical';
                    vConn.innerHTML = `
                        <span class="tree-arrow">↓</span>
                        <span class="tree-cond${condClass}">${spec.condition}</span>
                    `;

                    specItem.appendChild(vConn);
                    specItem.appendChild(createNodeButton(spec.node));
                    specialsDiv.appendChild(specItem);
                }

                stageCol.appendChild(specialsDiv);
            }

            branch.appendChild(stageCol);

            // Evoluzioni successive verso destra
            if (node.children && node.children.length > 0) {
                const childrenCol = document.createElement('div');
                childrenCol.className = 'tree-children';

                for (const edge of node.children) {
                    const row = document.createElement('div');
                    row.className = 'tree-child-row';

                    const connector = document.createElement('div');
                    connector.className = 'tree-connector';
                    connector.innerHTML = `
                        <span class="tree-arrow">→</span>
                        ${edge.condition ? `<span class="tree-cond">${edge.condition}</span>` : ''}
                    `;

                    row.appendChild(connector);
                    row.appendChild(buildBranch(edge.node));
                    childrenCol.appendChild(row);
                }

                branch.appendChild(childrenCol);
            }

            return branch;
        }

        treeContainer.appendChild(buildBranch(rootNode));
        wrapper.appendChild(treeContainer);
        return wrapper;
    }

    async function processEvolutionStep(evolutionStep, container, treeTarget = null) {
        const speciesId = getIdFromUrl(evolutionStep.species.url);

        const [speciesInfo, pokemonDetails] = await Promise.all([
            getSpeciesDetails(evolutionStep.species.url, evolutionStep.species.name),
            getPokemonDetails(`https://pokeapi.co/api/v2/pokemon/${speciesId}`)
        ]);

        let formsList = [];
        if (speciesInfo.styleVarieties.length > 1) {
            const rawForms = await Promise.all(
                speciesInfo.styleVarieties.map(async v => {
                    const details = await getPokemonDetails(v.pokemon.url);
                    return {
                        url: v.pokemon.url,
                        isDefault: v.is_default,
                        label: details.formName || (v.is_default ? "Forme normale" : capitalizeFirstLetter(v.pokemon.name))
                    };
                })
            );

            const uniqueMap = new Map();
            for (const form of rawForms) {
                const existing = uniqueMap.get(form.label);
                if (!existing || form.isDefault) {
                    uniqueMap.set(form.label, form);
                }
            }

            formsList = Array.from(uniqueMap.values()).sort((a, b) =>
                a.label.localeCompare(b.label, 'fr', { numeric: true, sensitivity: 'base' })
            );
        }

        const baseArtworkId = pokemonDetails.id || speciesId;
        const baseCardId = `card-${speciesId}-${container.children.length}`;

        const stepCard = createPokemonCard({
            cardId: baseCardId,
            displayId: speciesId,
            artworkId: baseArtworkId,
            frenchName: speciesInfo.frenchName,
            category: speciesInfo.category,
            region: speciesInfo.region,
            description: speciesInfo.description,
            details: pokemonDetails,
            forms: formsList,
            isMega: false,
            isGmax: false
        });

        container.appendChild(stepCard);

        const currentTreeNode = {
            cardId: baseCardId,
            artworkId: baseArtworkId,
            name: speciesInfo.frenchName,
            isMega: false,
            isGmax: false,
            specials: [],
            children: []
        };

        if (treeTarget) {
            if ('root' in treeTarget) treeTarget.root = currentTreeNode;
            else treeTarget.node = currentTreeNode;
        }

        // Méga-Évolutions éventuelles
        if (speciesInfo.megaVarieties.length > 0) {
            for (const megaVariety of speciesInfo.megaVarieties) {
                const arrowDiv = document.createElement('div');
                arrowDiv.className = 'evolution-arrow';
                arrowDiv.innerHTML = '↓<span class="evolution-condition mega-condition">Méga-Évolution</span>';
                container.appendChild(arrowDiv);

                const megaDetails = await getPokemonDetails(megaVariety.pokemon.url);
                const megaName = formatMegaName(speciesInfo.frenchName, megaVariety.pokemon.name);
                const megaCardId = `card-mega-${megaDetails.id}-${container.children.length}`;

                const megaCard = createPokemonCard({
                    cardId: megaCardId,
                    displayId: speciesId,
                    artworkId: megaDetails.id,
                    frenchName: megaName,
                    category: speciesInfo.category,
                    region: speciesInfo.region,
                    description: "",
                    details: megaDetails,
                    forms: [],
                    isMega: true,
                    isGmax: false
                });

                container.appendChild(megaCard);

                currentTreeNode.specials.push({
                    condition: "Méga",
                    isMega: true,
                    isGmax: false,
                    node: {
                        cardId: megaCardId,
                        artworkId: megaDetails.id,
                        name: megaName,
                        isMega: true,
                        isGmax: false,
                        children: []
                    }
                });
            }
        }

        // Formes Gigamax éventuelles
        if (speciesInfo.gmaxVarieties.length > 0) {
            for (const gmaxVariety of speciesInfo.gmaxVarieties) {
                const arrowDiv = document.createElement('div');
                arrowDiv.className = 'evolution-arrow';
                arrowDiv.innerHTML = '↓<span class="evolution-condition gmax-condition">Gigamax</span>';
                container.appendChild(arrowDiv);

                const gmaxDetails = await getPokemonDetails(gmaxVariety.pokemon.url);
                const gmaxName = `${speciesInfo.frenchName} Gigamax`;
                const gmaxCardId = `card-gmax-${gmaxDetails.id}-${container.children.length}`;

                const gmaxCard = createPokemonCard({
                    cardId: gmaxCardId,
                    displayId: speciesId,
                    artworkId: gmaxDetails.id,
                    frenchName: gmaxName,
                    category: speciesInfo.category,
                    region: speciesInfo.region,
                    description: "",
                    details: gmaxDetails,
                    forms: [],
                    isMega: false,
                    isGmax: true
                });

                container.appendChild(gmaxCard);

                currentTreeNode.specials.push({
                    condition: "Gigamax",
                    isMega: false,
                    isGmax: true,
                    node: {
                        cardId: gmaxCardId,
                        artworkId: gmaxDetails.id,
                        name: gmaxName,
                        isMega: false,
                        isGmax: true,
                        children: []
                    }
                });
            }
        }

        // Évolutions suivantes
        if (evolutionStep.evolves_to.length > 0) {
            for (const evolution of evolutionStep.evolves_to) {
                const arrowDiv = document.createElement('div');
                arrowDiv.className = 'evolution-arrow';
                arrowDiv.innerHTML = '↓';

                let conditionText = "";
                if (evolution.evolution_details.length > 0) {
                    conditionText = await getEvolutionCondition(evolution.evolution_details[0]);
                    const conditionSpan = document.createElement('span');
                    conditionSpan.className = 'evolution-condition';
                    conditionSpan.textContent = conditionText;
                    arrowDiv.appendChild(conditionSpan);
                }

                container.appendChild(arrowDiv);

                const childEdge = {
                    condition: conditionText,
                    isMega: false,
                    isGmax: false,
                    node: null
                };
                currentTreeNode.children.push(childEdge);
                await processEvolutionStep(evolution, container, childEdge);
            }
        }
    }

    function renderTypesHtml(types) {
        return types.map(t =>
            `<span class="type-badge type-${t.key}">${t.label}</span>`
        ).join('');
    }

    function renderSpecsHtml({ height, weight, abilities }) {
        const abilitiesHtml = abilities.length > 0
            ? abilities.map(a =>
                `<span class="ability-badge${a.isHidden ? ' hidden-ability' : ''}">${a.name}${a.isHidden ? ' (caché)' : ''}</span>`
              ).join('')
            : '<span class="ability-badge">—</span>';

        return `
            <div class="spec-item">
                <span class="spec-label">Taille</span>
                <span class="spec-value">${height}</span>
            </div>
            <div class="spec-item">
                <span class="spec-label">Poids</span>
                <span class="spec-value">${weight}</span>
            </div>
            <div class="spec-item spec-full">
                <span class="spec-label">Talents</span>
                <div class="abilities-list">${abilitiesHtml}</div>
            </div>
        `;
    }

    function renderStatsHtml(stats) {
        return stats.map(s => {
            const pct = Math.min(100, Math.round((s.value / 200) * 100));
            const barClass = s.value >= 130 ? 'ultra' : (s.value >= 95 ? 'high' : '');
            return `
                <div class="stat-row">
                    <span class="stat-label">${s.label}</span>
                    <span class="stat-value">${s.value}</span>
                    <div class="stat-bar-bg">
                        <div class="stat-bar-fill ${barClass}" style="width: ${pct}%;"></div>
                    </div>
                </div>
            `;
        }).join('');
    }

    function renderMovesHtml(moves) {
        if (!moves || moves.length === 0) return '';
        return `
            <details class="moves-accordion">
                <summary>Attaques de base (${moves.length})</summary>
                <div class="moves-list">
                    ${moves.map(m => `<span class="move-badge">${m}</span>`).join('')}
                </div>
            </details>
        `;
    }

    function createPokemonCard({ cardId, displayId, artworkId, frenchName, category, region, description, details, forms, isMega, isGmax = false }) {
        const pokepediaSlug = encodeURIComponent(frenchName.replace(/ /g, '_'));
        const pokepediaUrl = `https://www.pokepedia.fr/${pokepediaSlug}`;

        const regionHtml = region ? `<span class="region-badge">Région : ${region}</span>` : '';
        const categoryHtml = category ? `<span class="category-text">• ${category}</span>` : '';
        const descHtml = description ? `<p class="pokemon-desc">${description}</p>` : '';

        const formsHtml = forms && forms.length > 1
            ? `<div class="pokemon-forms">
                ${forms.map(f => `
                    <button type="button" class="form-btn${f.isDefault ? ' active' : ''}" data-url="${f.url}">
                        ${f.label}
                    </button>
                `).join('')}
               </div>`
            : '';

        const stepDiv = document.createElement('div');
        stepDiv.id = cardId;
        stepDiv.className = `evolution-step${isMega ? ' mega-step' : ''}${isGmax ? ' gmax-step' : ''}`;

        stepDiv.innerHTML = `
            <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${artworkId}.png"
                 alt="${frenchName}"
                 onerror="this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${artworkId}.png'">

            <div class="evolution-info">
                <h3>
                    <a href="${pokepediaUrl}" target="_blank" rel="noopener noreferrer" title="Voir sur Poképédia">
                        ${frenchName} ↗
                    </a>
                </h3>
                <div class="pokemon-meta">
                    <p>#${displayId}</p>
                    ${regionHtml}
                    ${categoryHtml}
                </div>
                ${formsHtml}
                <div class="pokemon-types">${renderTypesHtml(details.types)}</div>
                ${descHtml}
                <div class="pokemon-moves-container">${renderMovesHtml(details.baseMoves)}</div>
                <div class="pokemon-specs">${renderSpecsHtml(details)}</div>
                <div class="pokemon-stats">${renderStatsHtml(details.stats)}</div>
            </div>
        `;

        if (forms && forms.length > 1) {
            const buttons = stepDiv.querySelectorAll('.form-btn');
            const imgEl = stepDiv.querySelector('img');
            const typesEl = stepDiv.querySelector('.pokemon-types');
            const specsEl = stepDiv.querySelector('.pokemon-specs');
            const statsEl = stepDiv.querySelector('.pokemon-stats');
            const movesEl = stepDiv.querySelector('.pokemon-moves-container');

            buttons.forEach(btn => {
                btn.addEventListener('click', async () => {
                    if (btn.classList.contains('active')) return;
                    buttons.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');

                    const newDetails = await getPokemonDetails(btn.dataset.url);
                    if (newDetails.id) {
                        imgEl.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${newDetails.id}.png`;
                        imgEl.onerror = () => {
                            imgEl.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${newDetails.id}.png`;
                        };
                    }
                    typesEl.innerHTML = renderTypesHtml(newDetails.types);
                    specsEl.innerHTML = renderSpecsHtml(newDetails);
                    statsEl.innerHTML = renderStatsHtml(newDetails.stats);
                    movesEl.innerHTML = renderMovesHtml(newDetails.baseMoves);
                });
            });
        }

        const cardImgEl = stepDiv.querySelector('img');
        cardImgEl.title = "Agrandir l'image";
        cardImgEl.addEventListener('click', () => {
            openLightbox(cardImgEl.src, frenchName);
        });

        return stepDiv;
    }

    function formatMegaName(baseFrenchName, apiVarietyName) {
        if (apiVarietyName.endsWith('-mega-x')) return `Méga-${baseFrenchName} X`;
        if (apiVarietyName.endsWith('-mega-y')) return `Méga-${baseFrenchName} Y`;
        return `Méga-${baseFrenchName}`;
    }

    async function getSpeciesDetails(speciesUrl, fallbackName) {
        try {
            const data = await fetchJsonCached(speciesUrl);

            const frEntry = data.names.find(n => n.language.name === 'fr');
            const frenchName = frEntry ? frEntry.name : capitalizeFirstLetter(fallbackName);

            const frGenus = (data.genera || []).find(g => g.language.name === 'fr');
            const category = frGenus ? frGenus.genus : "";

            const frDescriptions = data.flavor_text_entries.filter(e => e.language.name === 'fr');
            const rawDesc = frDescriptions.length > 0 ? frDescriptions[frDescriptions.length - 1].flavor_text : "";
            const description = rawDesc.replace(/[\f\n\r]+/g, ' ').replace(/\s+/g, ' ').trim();

            let region = "";
            if (data.generation && data.generation.url) {
                region = await getFrenchRegionFromGeneration(data.generation.url);
            }

            const varieties = data.varieties || [];
            const megaVarieties = varieties.filter(v =>
                v.pokemon && v.pokemon.name.includes('-mega')
            );
            const gmaxVarieties = varieties.filter(v =>
                v.pokemon && v.pokemon.name.endsWith('-gmax')
            );

            const cosmeticPattern = /-mega|-gmax$|-totem|-cap$|-starter|-cosplay|-rock-star|-belle|-pop-star|-phd|-libre/;
            const styleVarieties = varieties.filter(v =>
                v.pokemon && (v.is_default || !cosmeticPattern.test(v.pokemon.name))
            );

            return { frenchName, category, description, region, megaVarieties, gmaxVarieties, styleVarieties };
        } catch {
            return {
                frenchName: capitalizeFirstLetter(fallbackName),
                category: "",
                description: "",
                region: "",
                megaVarieties: [],
                gmaxVarieties: [],
                styleVarieties: []
            };
        }
    }

    async function getFrenchRegionFromGeneration(generationUrl) {
        try {
            const genData = await fetchJsonCached(generationUrl);
            if (!genData.main_region) return "";
            return await getFrenchResourceName(genData.main_region.url, genData.main_region.name);
        } catch {
            return "";
        }
    }

    async function getPokemonDetails(pokemonUrl) {
        try {
            const data = await fetchJsonCached(pokemonUrl);

            const height = data.height ? `${(data.height / 10).toFixed(1).replace('.', ',')} m` : "—";
            const weight = data.weight ? `${(data.weight / 10).toFixed(1).replace('.', ',')} kg` : "—";

            const sortedTypes = data.types.sort((a, b) => a.slot - b.slot);
            const sortedAbilities = (data.abilities || []).sort((a, b) => a.slot - b.slot);

            const rawBaseMoves = [];
            for (const m of (data.moves || [])) {
                const details = m.version_group_details || [];
                const latestDetail = details[details.length - 1];
                if (latestDetail && latestDetail.move_learn_method.name === 'level-up' && latestDetail.level_learned_at <= 1) {
                    rawBaseMoves.push(m.move);
                }
            }
            const limitedBaseMoves = rawBaseMoves.slice(0, 10);

            const [types, abilities, baseMoves, formName] = await Promise.all([
                Promise.all(sortedTypes.map(async t => ({
                    key: t.type.name,
                    label: await getFrenchResourceName(t.type.url, t.type.name)
                }))),
                Promise.all(sortedAbilities.map(async a => ({
                    name: await getFrenchResourceName(a.ability.url, a.ability.name),
                    isHidden: a.is_hidden
                }))),
                Promise.all(limitedBaseMoves.map(m => getFrenchResourceName(m.url, m.name))),
                data.forms && data.forms[0] ? getFrenchFormName(data.forms[0].url) : Promise.resolve("")
            ]);

            const stats = data.stats.map(s => ({
                key: s.stat.name,
                label: statLabelsFr[s.stat.name] || s.stat.name,
                value: s.base_stat
            }));

            return { id: data.id, height, weight, types, abilities, baseMoves, stats, formName };
        } catch {
            return { id: null, height: "—", weight: "—", types: [], abilities: [], baseMoves: [], stats: [], formName: "" };
        }
    }

    async function getFrenchFormName(formUrl) {
        try {
            const data = await fetchJsonCached(formUrl);
            const frForm = (data.form_names || []).find(n => n.language.name === 'fr');
            if (frForm && frForm.name) return frForm.name;
            return data.form_name ? capitalizeFirstLetter(data.form_name.replace(/-/g, ' ')) : "";
        } catch {
            return "";
        }
    }

    async function getFrenchResourceName(url, fallbackName) {
        try {
            const data = await fetchJsonCached(url);
            const frEntry = data.names.find(n => n.language.name === 'fr');
            return frEntry ? frEntry.name : capitalizeFirstLetter(fallbackName.replace(/-/g, ' '));
        } catch {
            return capitalizeFirstLetter(fallbackName.replace(/-/g, ' '));
        }
    }

    function getIdFromUrl(url) {
        const parts = url.split('/');
        return parts[parts.length - 2];
    }

    async function getEvolutionCondition(detail) {
        if (detail.min_level) return `Niveau ${detail.min_level}`;

        if (detail.item) {
            const itemNameFr = await getFrenchResourceName(detail.item.url, detail.item.name);
            return `Utiliser ${itemNameFr}`;
        }

        if (detail.trigger.name === "trade") return "Échange";
        if (detail.trigger.name === "friendship" || detail.min_happiness) return "Bonheur élevé";

        if (detail.known_move) {
            const moveNameFr = await getFrenchResourceName(detail.known_move.url, detail.known_move.name);
            return `Connaît ${moveNameFr}`;
        }

        if (detail.location) return "Lieu spécial";
        if (detail.time_of_day) return detail.time_of_day === 'day' ? 'De jour' : 'De nuit';

        return "Condition spéciale";
    }

    function capitalizeFirstLetter(string) {
        return string.charAt(0).toUpperCase() + string.slice(1);
    }
});
