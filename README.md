# 🎮 Corridor - Jeu de Plateau Numérique

Une implémentation web du jeu de plateau **Corridor** (aussi connu sous le nom de **Quoridor**).

## 🎯 Règles du Jeu

- **Objectif** : Être le premier joueur à atteindre le côté opposé du plateau
- **Plateau** : Grille de 9x9 cases
- **Joueurs** : 2 joueurs
- **Murs** : Chaque joueur commence avec 10 murs

### Comment jouer

1. **Déplacer votre pion** :
   - Cliquez sur "Déplacer" dans les contrôles
   - Cliquez sur une case adjacente valide (en vert) pour déplacer votre pion
   - Vous pouvez sauter par-dessus l'adversaire s'il est directement devant vous

2. **Placer un mur** :
   - Cliquez sur "Placer un mur" dans les contrôles
   - Choisissez l'orientation (Horizontal ou Vertical)
   - Cliquez sur une case pour placer le mur
   - Les murs bloquent les déplacements des adversaires
   - ⚠️ Vous ne pouvez pas placer un mur qui bloque complètement un joueur

3. **Gagner** :
   - Le premier joueur à atteindre la ligne opposée gagne !

## 🚀 Utilisation

Ouvrez simplement le fichier `index.html` dans votre navigateur web.

Aucune installation ou dépendance n'est requise - c'est du HTML/CSS/JavaScript pur !

## 🎨 Fonctionnalités

- ✅ Interface moderne et intuitive
- ✅ Détection des mouvements valides
- ✅ Système de murs avec vérification des chemins
- ✅ Gestion des tours de jeu
- ✅ Détection automatique de la victoire
- ✅ Bouton de réinitialisation

## 📝 Notes

- Les murs sont placés entre les cases et bloquent les déplacements
- Le jeu empêche de placer des murs qui bloqueraient complètement un joueur
- Les cases valides pour le déplacement sont surlignées en vert au survol

Bon jeu ! 🎲
