# Le Fil (ocemeo-ecriture)

Le Fil, l'outil d'écriture d'Ocemeo : une PWA qui lit des fiches scénario en Markdown, sur téléphone, hors connexion.

**Ce dépôt ne contient que l'appli, vide de tout contenu.** Les fiches viennent d'un dépôt privé séparé (dossier `fiches/`), lu avec une clé en lecture seule gardée sur le téléphone, ou d'un import manuel. L'appli ne parle qu'à `api.github.com` : aucun suivi, aucun rapport d'erreurs.

## Pile

React + TypeScript + Vite, vite-plugin-pwa, idb-keyval, parseur maison, Vitest. Déploiement par GitHub Actions vers GitHub Pages.

## Commandes

```
npm install
npm run dev      # développement
npm test         # tests
npm run build    # construction
```

## Conventions de la fiche

- Statuts : `[validé]`, `[à confirmer]`, `[ouvert]`, `[idée]`, `[obsolète]`.
- Identifiant d'un point : `{#id}` en fin de ligne. Lien : `[[id]]`. Pilier : `[pilier]`.
- L'arc et le personnage se déduisent des titres parents.
- Un point sans `{#id}` est listé et compté, mais ne peut pas être cité.
