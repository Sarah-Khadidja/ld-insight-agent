# Audit du frontend actuel (28/11/2026)

> **Statut (28/11/2026)** : écarts traités lors de la refonte OUDS. Restent ouverts : sprite d'icônes provisoire (`frontend/public/icones.svg`) à remplacer par Solaris ; seuil d'alerte de 50 % (`Dashboard.jsx`) à valider par la Direction L&D.

État de `frontend/` au moment où ce skill a été installé. Le frontend a été écrit **avant** l'adoption de la charte Orange : il n'utilise pas encore OUDS Web (les paquets `@ouds/web-common` et `@ouds/web-orange` 1.6.0 sont installés mais pas importés). À traiter lors de la refonte.

| Fichier | Écart | Règle du skill | Correction attendue |
|---|---|---|---|
| `src/styles.css` | Police `Inter, Segoe UI, system-ui` | Typographie | Importer `@ouds/web-orange/dist/css/ouds-web.min.css`, supprimer `font-family` maison |
| `src/styles.css` | Fond bleu nuit `#070a12`, surfaces `#131826` | Dark = `#141414` | `data-bs-theme="dark"` + tokens `--bs-color-bg-*` |
| `src/styles.css` | Accent bleu `#4f8cff`, bouton « Envoyer » bleu | L'accent est l'orange | `.btn-brand` pour l'action principale |
| `src/styles.css` | `backdrop-filter: blur` sur l'en-tête et le panneau de conversation | Glassmorphism par réflexe | Surfaces pleines `bg-secondary` |
| `src/styles.css`, `AgentView.jsx` | Pastille d'état qui pulse, halo coloré `box-shadow` | Pulsing dot, glow | Libellé d'état + couleur de statut, sans halo |
| `AgentScene.jsx` | 4 couleurs d'état : bleu, vert d'eau, **violet**, orange | Palette sans rôle, violet IA | Avatar neutre (blanc/gris), orange réservé à « l'agent parle / écoute » |
| `AgentScene.jsx` | Particules + sparkles + anneaux + coque + halo | Un seul moment de mouvement, pas de déco | Garder l'avatar comme unique moment fort, alléger les couches |
| `AgentView.jsx` | Emoji 🔊 / 🔇 / ▶ comme icônes | Pas d'emoji-icône | Sprite d'icônes OUDS |
| `AgentView.jsx` | Micro maison | Composant IA OUDS | `.btn-assistant` / `.icon-assistant` |
| `AgentView.jsx` | Bouton « Envoyer » | Verbe précis | « Poser la question » |
| `Dashboard.jsx` | Carte de chaleur en bleu, séries hors palette OUDS | Couleurs via tokens | Rampe neutre + orange pour signaler les entités sous le seuil ; tableau OUDS `.table` |
| `Dashboard.jsx`, `styles.css` | Boutons segmentés maison, cartes arrondies 14 px | Composants OUDS | Chips de filtre OUDS, `.rounded-*` |
| `App.jsx` | Onglets maison | Composants OUDS | Header OUDS (la nav-tab n'est pas encore documentée par OUDS : le signaler) |
