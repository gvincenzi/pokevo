# POKEVO ⚡ — Pokédex & Trilogie de Quiz

**Pokevo** est une application web légère, rapide et responsive au design **Pokédex** qui permet d'explorer en un clic la chaîne d'évolution complète d'un Pokémon, ses formes alternatives, et de tester ses connaissances grâce à **trois mini-jeux** : **PokéQuiz**, **EvoQuiz** et **PokédentiQuiz**.

🌐 **Démo en ligne** : [https://gvincenzi.github.io/pokevo/](https://gvincenzi.github.io/pokevo/)

---

## ✨ Fonctionnalités

### 🔍 Pokédex & Recherche intelligente
* **Recherche flexible** : cherchez un Pokémon par son **nom en français** (avec ou sans accents, ex. *bulbizarre*, *évoli*, *evoli*), son nom anglais ou son numéro Pokédex (ex. *25*).
* **Autocomplétion instantanée** : suggestions dès 2 caractères avec mini-sprites, numéros Pokédex et navigation au clavier (`↑`, `↓`, `Entrée`, `Échap`).
* **Interface Pokédex** : design adaptatif plein écran sur smartphone, scanner animé pendant le chargement et retour rapide à l'accueil (`← Accueil` ou clic sur `POKEVO`).

### 🌳 Arbre d'évolution & Fiches détaillées
* **Arbre d'évolution interactif** : vue d'ensemble compacte en haut des résultats (horizontale sur ordinateur, verticale sur mobile) avec nœuds cliquables pour faire défiler jusqu'à la fiche correspondante.
* **Toutes les évolutions et transformations** : conditions d'évolution en français (niveau, pierre, échange, bonheur, etc.), **Méga-Évolutions** et formes **Gigamax**.
* **Formes et styles interactifs** : sélecteur intégré dans la fiche pour les Pokémon multi-formes (ex. *Plumeline*, *Zygarde*, formes régionales).
* **Fiches complètes** : types, région d'origine, catégorie, description Pokédex, taille, poids, talents (dont talent caché), attaques de base et statistiques avec barres colorées.
* **Visionneuse plein écran (Lightbox)** : cliquez sur n'importe quelle illustration pour l'afficher en grand format.
* **Liens vers Poképédia** : cliquez sur le nom d'un Pokémon pour ouvrir directement sa fiche sur [Poképédia](https://www.pokepedia.fr/).

### 🎮 Mini-jeu 1 : PokéQuiz (Trouver les évolutions)
Accessible depuis l'accueil, avec **3 niveaux de difficulté** (5 questions par partie, **+1 point** par Pokémon trouvé, compteur de sélections et sauvegarde du record personnel) :
* **Jeune Dresseur** *(Facile)* : 1 Pokémon et 3 choix pour trouver son évolution directe.
* **Champion Pokevo** *(Intermédiaire)* : 1 Pokémon et 6 choix pour retrouver toute sa lignée (Base / Niv. 1 / Niv. 2).
* **Maître Pokevo** *(Difficile)* : 1 Pokémon et 12 choix incluant toutes les évolutions, **Méga-Évolutions** et **Gigamax**.

### ⚡ Mini-jeu 2 : EvoQuiz (Trouver la condition d'évolution)
Accessible depuis l'accueil (`[Pokémon A] ➔ (?) ➔ [Pokémon B]`), avec **3 niveaux de difficulté** (5 questions par partie, 4 propositions et sauvegarde du record personnel) :
* **Jeune Dresseur** *(Facile)* : évolutions classiques par niveau simple ou pierres évolutives.
* **Champion Pokevo** *(Intermédiaire)* : échanges avec objet, bonheur élevé ou moment de la journée.
* **Maître Pokevo** *(Difficile)* : évolutions atypiques, formes régionales (ex. *Canarticho de Galar ➔ Palarticho*) et conditions secrètes (ex. *Sepiatop ➔ Sepiatroce*).

### 🔎 Mini-jeu 3 : PokédentiQuiz (Reconnaître un Pokémon)
Accessible depuis le troisième widget orange sur l'accueil, avec **3 niveaux de difficulté** (5 questions par partie et sauvegarde du record personnel) :
* **Jeune Dresseur** *(Facile)* : image en couleur ➔ devinez le **nom** parmi 4 propositions (QCM).
* **Champion Pokevo** *(Intermédiaire)* : image en couleur ➔ devinez le **nom** et les **types** parmi la grille des 18 types (+2 pts max par manche).
* **Maître Pokevo** *(Difficile)* : **silhouette grise unie** ➔ devinez le **nom** et les **types** sans les couleurs, avec révélation en couleur lors de la correction.

---

## 🛠️ Technologies utilisées

* **HTML5**
* **CSS3** (architecture modulaire, thème Pokédex responsive, sans frameworks)
* **JavaScript Vanilla** (ES6+, `fetch`, `localStorage`)
* **PokéAPI** (API REST + fichier CSV officiel des noms multilingues)

---

## 🚀 Installation et utilisation

Aucune installation, aucun framework ni outil de build n'est nécessaire :

1. Clonez ou téléchargez ce dépôt :
   ```bash
   git clone https://github.com/gvincenzi/pokevo.git
   ```
2. Ouvrez simplement le fichier `index.html` dans votre navigateur web (ou via un serveur local).

---

## 📂 Structure du projet

```text
pokevo/
├── index.html               # Page principale (Pokédex)
├── quiz.html                # Page dédiée au PokéQuiz
├── evoquiz.html             # Page dédiée à EvoQuiz
├── pokedentiquiz.html       # Page dédiée à PokédentiQuiz
├── css/
│   ├── style.css            # Styles principaux, thème Pokédex et fiches
│   ├── pokequiz.css         # Styles partagés des quiz et PokéQuiz
│   ├── evoquiz.css          # Styles spécifiques d'EvoQuiz
│   ├── pokedentiquiz.css    # Styles spécifiques de PokédentiQuiz (silhouette, types)
│   └── mobile.css           # Règles responsives smartphone
├── js/
│   ├── script.js            # Logique du Pokédex, arbre d'évolution et fiches
│   ├── quiz.js              # Logique du PokéQuiz
│   ├── evoquiz.js           # Logique d'EvoQuiz
│   └── pokedentiquiz.js     # Logique de PokédentiQuiz
├── icon.svg                 # Icône vectorielle Pokevo (favicon)
├── icon-180.png             # Icône pour l'écran d'accueil iOS / mobile
├── LICENSE                  # Licence MIT
└── README.md                # Documentation
```

---

## 🙏 Crédits et données

* Données et illustrations fournies par [PokéAPI](https://pokeapi.co/).
* Liens encyclopédiques vers [Poképédia](https://www.pokepedia.fr/).

---

## 👥 Auteurs et Licence

Créé par **Giuseppe Vincenzi** et **Liam Vincenzi**.

Le code source de ce projet est **libre et open source**, distribué sous licence **MIT** (voir le fichier `LICENSE` pour plus de détails).

> **Note légale :** Pokévo est un projet de fan non officiel, gratuit et à but non lucratif. La licence MIT s'applique uniquement au code source de l'application. Pokémon ainsi que les noms, données et visuels associés sont des marques déposées de **Nintendo**, **Creatures Inc.**, **Game Freak** et **The Pokémon Company**.
