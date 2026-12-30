# Règles de couleur de l’interface

Le thème est généré par `apps/mobile/src/theme/palette.ts`. Toute couleur choisie est une
source pour le thème, pas une couleur à appliquer directement aux composants. Les règles sont
vérifiées par `apps/mobile/src/theme/palette.test.ts` sur les 24 accents proposés et dans les
modes clair et sombre.

## Les cinq rôles

| Rôle | Usage | Règle |
|---|---|---|
| **Neutres** | Fonds, cartes, champs, séparateurs et textes | Les surfaces restent neutres, légèrement teintées par l’accent. Les textes principal et secondaire gardent un contraste d’au moins **4,5:1** ; le contour des champs, au moins **3:1**. Pas de couleur d’action sur un élément purement décoratif. |
| **Action** | Boutons, liens, icônes actives, sélection, focus et onglet actif | Dérivée de l’accent choisi et ajustée automatiquement si nécessaire. Le remplissage d’un bouton contraste à **3:1** minimum avec le fond, les cartes et la carte héros ; son texte, à **4,5:1**. Les liens et icônes d’action contrastent à **4,5:1** minimum avec le fond et les cartes. |
| **Mise en avant** | Carte héros des chiffres clés | La carte n’est pas cliquable dans son ensemble. Le bouton qui s’y trouve est un vrai bouton, lisible et contrasté à **3:1** minimum avec la carte. |
| **Statuts** | Danger, avertissement, succès et information | Couleurs fixes, indépendantes de l’accent choisi. Le texte sur la couleur ou son fond doux conserve un contraste d’au moins **4,5:1**. Chaque statut est accompagné d’une icône et d’un libellé explicite : la couleur n’est jamais le seul signal. |
| **Marque** | Logo LINK | Caramel fixe, réservé à la marque (logo et mot-symbole). Ne pas l’utiliser comme seconde couleur d’action. |

Les rapports de contraste sont calculés selon la formule WCAG 2.x.

## Hiérarchie et formes

- Utiliser au plus un bouton plein principal par zone d’écran. Des actions de même importance
  côte à côte utilisent le même style tonal ; une action tertiaire peut être un lien.
- Un bouton est une pilule et réagit à l’appui. Les puces de filtre sont des pilules à contour ;
  une puce sélectionnée ajoute le fond doux, le contour et le texte d’action.
- Un badge est une information non cliquable : petit rectangle arrondi (6 px), sans ombre.
- Une carte cliquable indique l’interaction par une flèche ou un chevron et un retour visuel à
  l’appui. Une carte non cliquable n’a pas ces indices d’action.
- Une bulle d’icône prend la couleur douce d’action uniquement dans un élément interactif ;
  ailleurs, elle reste neutre ou utilise le rôle de statut.
- L’onglet actif associe couleur d’action et pastille de fond pour ne pas dépendre de la couleur
  seule.

## Statuts et accessibilité

- **Avertissement** (ambre) : stock bas ou seuil à surveiller.
- **Danger** (rouge) : erreur, rupture ou stock négatif.
- **Succès** (vert) et **information** (bleu) : états correspondants.
- Associer toujours l’icône appropriée à un libellé compréhensible. Un compteur peut compléter
  un titre explicite (par exemple « Alertes »), mais ne le remplace pas.
- Ne pas utiliser rouge, ambre ou vert seuls pour communiquer un état. Les icônes et les textes
  maintiennent le sens pour les personnes qui distinguent moins bien les couleurs.

## Vérification

`pnpm --filter @link/mobile exec vitest run src/theme/palette.test.ts` vérifie les contrastes
des accents proposés en clair et en sombre, l’indépendance des statuts vis-à-vis de l’accent et
la séparation de leurs teintes. Le typage empêche aussi d’utiliser un badge de statut sans
icône ou une rangée de statut sans icône et libellé.
