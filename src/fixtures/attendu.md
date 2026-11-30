# Ce que l'appli doit trouver dans les fiches de test

Ce fichier sert de référence aux tests. Tout est fictif.

## Règles de lecture

- **Un point** = un élément de liste (puce ou numéro), ou un paragraphe qui porte un statut ou un `{#id}`.
- **Un sous-élément** sans statut ni `{#id}` est un détail du point au-dessus, pas un point à part.
- **Le statut** est le premier trouvé sur la ligne : `[validé]`, `[validé le 30/11]` et `[validé comme base]` valent tous [validé].
- **Tout ce qui précède le premier titre `##`** (titre de la fiche, légende) est ignoré.
- **Sans statut propre**, un point prend celui du titre le plus proche qui en a un. Sinon : « sans statut ».
- **Une ligne en gras seule** (`**Les pistes** [idée]`) sert de sous-titre jusqu'au prochain paragraphe ou titre.
- **L'arc** vient du titre `## ... Arc X` ou de `Prologue`, `Ellipse`. **Le personnage** vient de `## Truby — Nom`.
- **Héros et antagonistes** : `(héros)` ou `(antagoniste)` à la fin du titre Truby.

## Impact en cascade

**On marque `tempete` comme modifié.** L'appli doit faire remonter :
- niveau 1 : `naufrage`, `peur-eau`, `combat-elio` ;
- niveau 2 : `phare-eteint`, `rumeurs` (dans la fiche 2) ;
- niveau 3 : `fin-arc-port`, `vue-phare`, `journal`.

Rien d'autre : `ferry` parle de la tempête sans la citer.

**Boucle** : marquer `boucle-a` fait remonter `boucle-b`, puis s'arrête (pas de boucle infinie).

## Erreurs à signaler

- `lien-casse` cite un point qui n'existe pas.
- `{#ton}` est utilisé deux fois.

## Obsolète

- `temoin` et `revelation-orso` citent `naufrage-ancien`, qui est [obsolète] : incohérences probables.

## Alertes Truby

- **Elio** : il manque le nouvel équilibre ; le plan est [ouvert] ; le besoin n'a qu'une face (pas de morale).
- **Vera** : aucune alerte.
- **Orso** : il manque besoin, adversaire, plan, combat, nouvel équilibre ; la faiblesse n'a qu'une face ; son attaque ne cite pas `faiblesse-elio` ; sa révélation cite un point [obsolète] ; même fonction que Vera.
- **Nina** : la fonction est [ouverte] ; il manque toutes les autres étapes.
