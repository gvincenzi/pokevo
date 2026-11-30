# POKEVO ⚡

**Pokevo** est une application web légère et rapide qui permet de découvrir en un clic la chaîne d'évolution complète d'un Pokémon, ses conditions d'évolution (niveau, pierre, échange, bonheur, etc.) ainsi qu'un accès direct à sa fiche sur **Poképédia**.

🌐 **Démo en ligne** : [https://gvincenzi.github.io/pokevo/](https://gvincenzi.github.io/pokevo/)

---

## ✨ Fonctionnalités

- 🔍 **Recherche flexible** : cherchez un Pokémon par son **nom en français** (avec ou sans accents, ex. *bulbizarre*, *évoli*, *evoli*), son nom anglais ou son numéro Pokédex (ex. *25*).
- 🔄 **Chaîne d'évolution complète** : affichage étape par étape avec les illustrations officielles.
- 📋 **Conditions détaillées** : niveau requis, objet évolutif (en français), échange, bonheur, capacité connue, moment de la journée, etc.
- 🔗 **Liens vers Poképédia** : cliquez sur le nom de n'importe quel Pokémon pour ouvrir sa page sur [Poképédia](https://www.pokepedia.fr/).
- ⚡ **Rapide et sans serveur** : l'index des noms français est mis en cache localement dans le navigateur (`localStorage`).

---

## 🛠️ Technologies utilisées

- **HTML5**
- **CSS3** (design rétro inspiré des jeux Pokémon, sans images externes)
- **JavaScript Vanilla** (ES6+, `fetch`, `localStorage`)
- **PokéAPI** (API REST + fichier CSV officiel des noms multilingues)

---

## 🚀 Installation et utilisation

Aucune installation, aucun framework ni outil de build n'est nécessaire :

1. Clonez ou téléchargez ce dépôt :
   ```bash
   git clone https://github.com/gvincenzi/pokevo.git
   ```
2. Ouvrez simplement le fichier `index.html` dans votre navigateur web.

---

## 📂 Structure du projet

```text
pokevo/
├── index.html   # Structure de l'application
├── style.css    # Styles et thème rétro
├── script.js    # Logique de recherche et appels à PokéAPI
├── LICENSE      # Licence MIT
└── README.md    # Documentation
```

---

## 🙏 Crédits et données

- Données et illustrations fournies par [PokéAPI](https://pokeapi.co/).
- Liens encyclopédiques vers [Poképédia](https://www.pokepedia.fr/).

---

## 👤 Auteurs et Licence

Créé par **Giuseppe Vincenzi** et **Liam Vincenzi**.

Ce projet est **libre et open source**, distribué sous licence **MIT**.  
Tout le monde est libre d'utiliser cette application web ainsi que son code source librement (voir le fichier `LICENSE` pour plus de détails).
