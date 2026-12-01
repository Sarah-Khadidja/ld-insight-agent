---
name: orange-frontend-design
description: "Direction de design pour toute interface web de ce projet (frontend React du L&D Insight Agent) : charte Orange (OUDS Web 1.6) et règles anti « AI slop ». À charger AVANT d'écrire, modifier ou relire du HTML/CSS/JSX, un composant, une page, un graphique ou un style, et pour tout audit visuel du frontend. Travaille avec le skill using-ouds-web-version-1-6 (référence des classes et tokens)."
---

# Design frontend Orange, sans AI slop

Ce skill fixe **la direction** ; le skill `using-ouds-web-version-1-6` fournit **le vocabulaire** (classes, tokens, markup des composants). Charge les deux. En cas de conflit sur une classe ou un token, OUDS gagne. En cas de conflit sur un goût, ce skill gagne.

Une interface « AI slop » se reconnaît à ses choix par défaut : rien n'y a été décidé pour ce produit. Le but ici n'est pas d'être original à tout prix, c'est que chaque choix visible vienne soit de la charte Orange, soit du sujet (l'adoption des formations dans un groupe télécom), jamais d'une habitude.

## 1. Les fondations Orange (non négociables)

Source : OUDS Web 1.6 (`@ouds/web-orange`, installé dans `frontend/`) et la charte Boosted.

**Orange est une marque noir, blanc et orange.** Le noir et le blanc dominent ; l'orange est un signal (action principale, sélection, focus, donnée à remarquer), pas un fond d'ambiance.

| Rôle | Light | Dark | Token CSS |
|---|---|---|---|
| Fond principal | `#fff` | `#141414` | `--bs-color-bg-primary` |
| Fond secondaire | `#f4f4f4` | `#1f1f1f` | `--bs-color-bg-secondary` |
| Fond tertiaire (chaud) | `#f9f5f0` | `#23211a` | `--bs-color-bg-tertiary` |
| Texte / action | `#000` | `#eee` | `--bs-color-action-enabled` |
| Orange de marque (texte, bordure, sélection) | `#f15e00` | `#ff7900` | `--bs-color-content-brand-primary` |
| Focus | `#000` + anneau inverse | — | `--bs-color-border-focus` |

- **Orange accessible vs orange de marque** : sur fond blanc, l'orange en texte ou en trait fin est `#f15e00` (token light), jamais `#ff7900`. `#ff7900` en aplat ou sur fond sombre. Ne jamais saisir l'hex : utiliser le token.
- **Couleurs de statut** : uniquement les tokens `--bs-color-content-status-{positive|negative|warning|info}` (ex. négatif `#db0002` light / `#ff8081` dark). Jamais un rouge ou un vert inventé. Toujours doublé d'un texte ou d'une icône.
- **Typographie** : `HelvNeueOrange` (Helvetica Neue Orange), chargée par le thème, repli `"Helvetica Neue", Helvetica, Arial`. **Aucune autre police.** Titres en gras, corps en regular, interlignage serré et letter-spacing légèrement négatif sur les titres (déjà réglés par OUDS : utiliser `h1`–`h6`, `.display-*`, `.fs-*`, ne pas réécrire tailles et interlignes).
- **Modes de couleur** : `data-bs-theme="light" | "dark" | "root" | "root-inverted"`. Le dark mode Orange est **gris neutre `#141414`**, pas bleu nuit, pas violet.
- **Espacements** : tokens nommés (`p-medium`, `gap-small`, `mb-large`…), pas de pixels arbitraires. Rythme : plus d'espace entre sections qu'à l'intérieur d'un bloc.
- **Formes** : rayons via `.rounded-{small|medium|large|circle}` ; boutons carrés par défaut (arrondis seulement si `.use-rounded-corner-buttons` est posé sur un parent, pour toute l'app). Un seul langage de forme dans toute l'interface.
- **Composants** : boutons `.btn-default | .btn-strong | .btn-brand | .btn-minimal | .btn-negative` ; une seule `.btn-brand` (orange) par vue, pour l'action principale. Pour une action déclenchée par l'IA, OUDS fournit `.btn-assistant` et `.icon-assistant` : les utiliser pour l'agent plutôt qu'un bouton maison.
- **Logo** : ne jamais redessiner ni animer le logo Orange, ne pas l'utiliser sans l'asset officiel. Le nom s'écrit « Orange ». Dans ce prototype interne, pas de logo : le nom du produit suffit.
- **Responsive** : 8 breakpoints, syntaxe préfixe `md:d-none`, `lg:col-6` (pas `d-md-none`).

Ordre de préférence pour styler : **composant OUDS > grille + utilitaires OUDS > CSS custom avec `var(--bs-…)` > valeur en dur (interdit sauf justification en commentaire).**

## 2. Les tells d'AI slop à bannir

Chaque ligne est un défaut qui trahit l'absence de choix. Si tu en produis un, c'est un bug.

**Couleur**
- Dégradés violet/indigo→bleu, texte en dégradé, halos et `box-shadow` colorés, orbes/blobs flous décoratifs.
- Fond « dark SaaS » bleu nuit / ardoise (`#0b0f1a`, `slate-900`, `zinc-950`) : le sombre Orange est `#141414`.
- Palette timide où tout a la même importance, ou palette d'une seule teinte. Ici : neutres + orange qui a un rôle + couleurs de statut.
- Accent émeraude, violet ou cyan « parce que c'est joli » : l'accent, c'est l'orange.
- Texte secondaire gris sous le contraste AA (4,5:1 pour le corps).

**Typographie**
- Inter, Roboto, Segoe UI, system-ui, Space Grotesk, Geist, Sora, Fraunces… : la police est `HelvNeueOrange`, point.
- Surtitres en capitales espacées au-dessus de chaque titre, chaînes « A · B · C », libellés « MOT — fragment », monospace pour des petits libellés qui ne sont pas du code.
- Un mot du titre mis en italique, en couleur ou en dégradé.
- Échelle plate (tout en 14–16 px, une seule graisse).

**Mise en page et composants**
- Héro centré : badge pilule + H1 centré + deux CTA. Trois cartes identiques à icône. Bandeau de stats génériques.
- `rounded-2xl shadow-lg` + bordure grise partout, cartes dans des cartes, cartes à bordure gauche colorée.
- Glassmorphism (`backdrop-filter: blur`) par réflexe : seulement si une vraie superposition l'exige.
- Pastilles de statut qui pulsent, puces de statut partout, coches dans des cercles teintés.
- Icône dans un carré arrondi teinté ; Lucide/Sparkles/Rocket/Zap par défaut ; **emoji comme icônes** (🔊, ✨, 🚀). Utiliser le sprite d'icônes OUDS.
- `max-w-7xl mx-auto` identique sur chaque section.

**Mouvement**
- Le même fade-up sur chaque bloc, hover qui soulève des cartes non cliquables, easing élastique, compteurs qui défilent, titre machine à écrire.
- Pas de `prefers-reduced-motion` : obligatoire.
- Règle : **un seul moment de mouvement orchestré par vue** (ici : l'avatar de l'agent). Le reste est calme.

**Texte (UI copy)**
- « Boostez », « Libérez le potentiel », « Seamless », slogans en trois adjectifs, « Pas X. Y. ».
- Boutons génériques (« Envoyer », « En savoir plus », « Commencer ») quand l'action a un nom précis (« Poser la question », « Voir le détail Coursera »).
- Flèches → sur les boutons et liens, Title Case. Utiliser la casse de phrase.
- Messages d'erreur qui s'excusent sans dire quoi faire. Une erreur dit ce qui s'est passé et comment corriger.
- Chiffres ou preuves sociales inventés. Ici, rappeler que les données sont fictives, sobrement, une fois.

**Empreintes**
- Commentaires qui nomment juste le bloc suivant (`/* Header */`), mentions d'outil de génération, code mort.

## 3. Ancrer les choix dans le sujet

Le produit : un outil d'analyse pour la Direction L&D d'un groupe télécom, qui lit des taux d'activation et de complétion par entité et plateforme. Les utilisateurs sont des responsables formation qui doivent **décider où agir**. Conséquences :

- La donnée est le héros : tableaux et graphiques lisibles d'abord, décor ensuite.
- L'orange sert à **désigner ce qui demande une action** (entité sous le seuil, action recommandée), pas à décorer.
- L'agent est un assistant de travail, pas une mascotte : son avatar peut être immersif, mais en noir/blanc/gris avec l'orange comme signal d'état (écoute, réponse), pas un arc-en-ciel d'états.
- Les recommandations de l'agent doivent être scannables : titres courts, listes, chiffres en gras, mention « à valider par un humain ».
- Pour les graphiques, suivre aussi le skill `dataviz` (validation de palette, survol, vue tableau) en prenant les tokens OUDS comme surfaces et l'orange comme couleur de mise en avant.

## 4. Méthode (à suivre dans l'ordre)

1. **Lire** l'existant et lister ce qui est déjà OUDS et ce qui est maison.
2. **Plan court** avant de coder : quels composants OUDS, quels tokens, une esquisse ASCII de la mise en page, et le seul endroit où l'interface « ose » quelque chose.
3. **Relire le plan contre la section 2** : remplacer tout choix qui serait le même pour n'importe quel autre produit.
4. **Coder** avec les classes OUDS (chercher dans `using-ouds-web-version-1-6/references/` avant d'écrire une classe). Si un composant est listé « Not yet documented » par OUDS, le dire au lieu d'inventer.
5. **Vérifier** : lancer l'app, capturer l'écran (light **et** dark), regarder vraiment. Passer la checklist ci-dessous.

## 5. Checklist de sortie

- [ ] Police `HelvNeueOrange` partout ; aucune autre famille déclarée.
- [ ] Aucune couleur en hex dans le JSX/CSS hors tokens `var(--bs-…)` (justifier toute exception).
- [ ] Une seule action principale orange par vue ; l'orange a un rôle identifiable partout où il apparaît.
- [ ] Dark mode = gris neutre OUDS, testé ; light mode testé.
- [ ] Focus visible sur tout élément interactif ; états hover / disabled / chargement / erreur / vide présents.
- [ ] Contraste AA ; information jamais portée par la couleur seule.
- [ ] `prefers-reduced-motion` respecté ; un seul moment de mouvement fort.
- [ ] Aucun emoji servant d'icône ; icônes du sprite OUDS avec `aria-hidden` ou libellé.
- [ ] Textes en casse de phrase, verbes précis, erreurs utiles, pas de slogan.
- [ ] Test de la silhouette : réduite à des blocs noirs, la page ressemble à un outil d'analyse Orange, pas à un template SaaS.

Voir [references/audit-frontend-actuel.md](references/audit-frontend-actuel.md) pour l'état du frontend au moment de l'installation de ce skill.
