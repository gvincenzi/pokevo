document.addEventListener('DOMContentLoaded', () => {
    const searchBtn = document.getElementById('search-btn');
    const pokemonInput = document.getElementById('pokemon-input');
    let frenchPokemonIndex = null;

    searchBtn.addEventListener('click', () => {
        const query = pokemonInput.value.trim();
        if (query) searchPokemon(query);
    });

    pokemonInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const query = pokemonInput.value.trim();
            if (query) searchPokemon(query);
        }
    });

    function normalizeText(text) {
        return text
            .trim()
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    async function loadFrenchIndex() {
        if (frenchPokemonIndex) return frenchPokemonIndex;

        const cached = localStorage.getItem('pokevo_fr_index_v2');
        if (cached) {
            frenchPokemonIndex = JSON.parse(cached);
            return frenchPokemonIndex;
        }

        try {
            const response = await fetch('https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species_names.csv');
            if (!response.ok) throw new Error("Impossible de charger l'index français");

            const csvText = await response.text();
            const lines = csvText.split('\n');
            const index = {};

            for (const line of lines) {
                const match = line.match(/^(\d+),5,([^,]+)/);
                if (match) {
                    const id = match[1];
                    const name = match[2].replace(/^"|"$/g, '').trim();
                    index[normalizeText(name)] = id;
                }
            }

            if (Object.keys(index).length > 0) {
                frenchPokemonIndex = index;
                localStorage.setItem('pokevo_fr_index_v2', JSON.stringify(index));
            }
            return index;
        } catch (err) {
            console.error("Erreur index français :", err);
            return {};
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

        const cleanInput = normalizeText(rawInput);
        const minScanTime = new Promise(resolve => setTimeout(resolve, 600));

        try {
            let speciesIdOrName = cleanInput;

            if (!/^\d+$/.test(cleanInput)) {
                const index = await loadFrenchIndex();
                if (index[cleanInput]) {
                    speciesIdOrName = index[cleanInput];
                }
            }

            const speciesResponse = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${speciesIdOrName}`);
            if (!speciesResponse.ok) throw new Error("Pokémon introuvable");
            const species = await speciesResponse.json();

            const evolutionResponse = await fetch(species.evolution_chain.url);
            const evolutionData = await evolutionResponse.json();

            await minScanTime;
            await displayEvolutionChain(evolutionData.chain);
        } catch (error) {
            resultsDiv.innerHTML = `
                <p class="error">
                    Erreur : ${error.message}.<br><br>
                    Essayez avec un nom français (ex : bulbizarre, évoli, dracaufeu), anglais ou un numéro Pokédex (ex : 25).
                </p>
            `;
        }
    }

    async function displayEvolutionChain(chain) {
        const resultsDiv = document.getElementById('results');
        resultsDiv.innerHTML = "<h2>Chaîne d'évolution</h2>";

        const chainDiv = document.createElement('div');
        chainDiv.className = 'evolution-chain';

        await processEvolutionStep(chain, chainDiv);
        resultsDiv.appendChild(chainDiv);
    }

    async function processEvolutionStep(evolutionStep, container) {
        const pokemonId = getPokemonIdFromUrl(evolutionStep.species.url);

        const [frenchName, types] = await Promise.all([
            getFrenchSpeciesName(evolutionStep.species.url, evolutionStep.species.name),
            getPokemonTypes(pokemonId)
        ]);

        const pokepediaSlug = encodeURIComponent(frenchName.replace(/ /g, '_'));
        const pokepediaUrl = `https://www.pokepedia.fr/${pokepediaSlug}`;

        const typesHtml = types.map(t =>
            `<span class="type-badge type-${t.key}">${t.label}</span>`
        ).join('');

        const stepDiv = document.createElement('div');
        stepDiv.className = 'evolution-step';

        stepDiv.innerHTML = `
            <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokemonId}.png"
                 alt="${frenchName}"
                 onerror="this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemonId}.png'">

            <div class="evolution-info">
                <h3>
                    <a href="${pokepediaUrl}" target="_blank" rel="noopener noreferrer" title="Voir sur Poképédia">
                        ${frenchName} ↗
                    </a>
                </h3>
                <p>#${pokemonId}</p>
                <div class="pokemon-types">${typesHtml}</div>
            </div>
        `;

        container.appendChild(stepDiv);

        if (evolutionStep.evolves_to.length > 0) {
            for (const evolution of evolutionStep.evolves_to) {
                const arrowDiv = document.createElement('div');
                arrowDiv.className = 'evolution-arrow';
                arrowDiv.innerHTML = '↓';

                if (evolution.evolution_details.length > 0) {
                    const condition = await getEvolutionCondition(evolution.evolution_details[0]);
                    const conditionSpan = document.createElement('span');
                    conditionSpan.className = 'evolution-condition';
                    conditionSpan.textContent = condition;
                    arrowDiv.appendChild(conditionSpan);
                }

                container.appendChild(arrowDiv);
                await processEvolutionStep(evolution, container);
            }
        }
    }

    async function getPokemonTypes(pokemonId) {
        try {
            const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokemonId}`);
            if (!res.ok) return [];
            const data = await res.json();

            const sortedTypes = data.types.sort((a, b) => a.slot - b.slot);
            return await Promise.all(
                sortedTypes.map(async t => ({
                    key: t.type.name,
                    label: await getFrenchResourceName(t.type.url, t.type.name)
                }))
            );
        } catch {
            return [];
        }
    }

    async function getFrenchSpeciesName(speciesUrl, fallbackName) {
        try {
            const res = await fetch(speciesUrl);
            const data = await res.json();
            const frEntry = data.names.find(n => n.language.name === 'fr');
            return frEntry ? frEntry.name : capitalizeFirstLetter(fallbackName);
        } catch {
            return capitalizeFirstLetter(fallbackName);
        }
    }

    async function getFrenchResourceName(url, fallbackName) {
        try {
            const res = await fetch(url);
            const data = await res.json();
            const frEntry = data.names.find(n => n.language.name === 'fr');
            return frEntry ? frEntry.name : capitalizeFirstLetter(fallbackName.replace(/-/g, ' '));
        } catch {
            return capitalizeFirstLetter(fallbackName.replace(/-/g, ' '));
        }
    }

    function getPokemonIdFromUrl(url) {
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
