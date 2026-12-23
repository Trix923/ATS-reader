# ATS Reader

Simulateur de logiciel de tri de CV (ATS). Dépose ton CV et vois ce qu'un robot recruteur en tire : le texte brut, la fiche candidat, une note sur 100 avec le détail du calcul, la correspondance avec les mots-clés d'une offre et la cohérence avec ton profil LinkedIn.

Tout est analysé dans le navigateur : aucun fichier n'est envoyé à un serveur.

**Version bêta (v0.1.0-beta)** : [essayer ATS Reader](https://trix923.github.io/ATS-reader/) · [signaler un bug](https://github.com/Trix923/ATS-reader/issues/new) (sans joindre ton CV : les issues sont publiques)

## Fonctionnalités

- **Lecture du CV** en PDF (pdf.js) ou en Word `.docx` (mammoth), ou par simple copier-coller du texte.
- **Aperçu surligné** de la première page : compétences et mots-clés, coordonnées, titres de section reconnus.
- **Note sur 100** en cinq critères, avec le détail du calcul et les corrections classées par gravité, points à gagner compris.
- **Neuf domaines** détectés automatiquement ou choisis à la main : informatique, vente, communication, santé, restauration, gestion, administratif, logistique, enseignement et animation.
- **Fautes repérées** sur les mots importants (« Pyhton », « HTLM », « Céation »).
- **Fiche candidat** : nom, e-mail, téléphone, ville, LinkedIn, GitHub, permis, diplômes, années, sections, compétences, langues.
- **Mots-clés d'une offre** : liste type par domaine ou mots de ton annonce, en séparant ceux qu'une expérience appuie et ceux qui sont seulement cités.
- **Texte brut** tel qu'un ATS le reçoit, ligne par ligne ou dans l'ordre du fichier, avec repérage des sauts entre colonnes.
- **Comparaison avec LinkedIn** à partir de l'export PDF du profil : URL personnalisée, titre, section « Infos », compétences communes ou manquantes, titre et liste de compétences proposés.

## Lancer le projet

Aucune installation ni étape de build : ce sont des fichiers statiques.

```bash
git clone https://github.com/Trix923/ATS-reader.git
cd ATS-reader
python -m http.server 8000
```

Puis ouvre <http://localhost:8000>. Ouvrir `index.html` directement dans le navigateur fonctionne aussi.

## Mettre en ligne avec GitHub Pages

1. Pousse le dépôt sur GitHub.
2. Dans **Settings → Pages**, choisis la branche `main` et le dossier `/ (root)`.
3. Le site sera disponible à l'adresse `https://trix923.github.io/ATS-reader/`.

## Structure

```
ATS-reader/
├── index.html          structure de la page
├── assets/
│   ├── style.css           mise en page (thèmes clair et sombre)
│   ├── favicon.svg
│   └── js/
│       ├── texte.js         outils : accents, limites de mots, distance entre deux mots
│       ├── dictionnaires.js titres de section, métiers, compétences, langues, fautes
│       ├── lecture.js       PDF, Word et texte ; colonnes et ordre de lecture
│       ├── moteur.js        champs, mots-clés, note et conseils
│       ├── linkedin.js      comparaison avec le profil LinkedIn
│       ├── exemples.js      CV fictifs
│       └── interface.js     affichage et boutons
└── tests/
    └── moteur.test.js
```

Le fichier d'analyse s'appelle `moteur.js` et pas `analyse.js` : la liste anti-pistage EasyPrivacy bloque tout fichier nommé `analyse.js`.

Les fichiers partagent un objet global `ATS` au lieu de modules ES : la page fonctionne ainsi même ouverte directement depuis le disque.

## Tests

Avec Node 18 ou plus récent, sans rien installer :

```bash
npm test
```

## Barème

| Critère | Points | Ce qui est mesuré |
| --- | --- | --- |
| Lecture | 20 | quantité de texte, ordre des colonnes, taille des caractères, nombre de pages |
| Coordonnées | 15 | e-mail, téléphone, ville, LinkedIn |
| Contenu des sections | 25 | formation, expérience ou projets, compétences ; un titre seul ne rapporte presque rien |
| Mots-clés de l'offre | 30 | un mot appuyé par une expérience, un projet ou une formation compte plus qu'un mot dans une liste |
| Orthographe | 10 | 3 points perdus par faute repérée |

Sans formation, expérience ni projet lisible, la note est limitée à 40. Ces poids sont un choix du projet, pas ceux d'un ATS réel ; ils se changent dans `ATS.noter` (`assets/js/moteur.js`).

## Ajouter un métier

Dans `assets/js/dictionnaires.js`, ajoute une entrée à `METIERS` avec son nom, ses mots indices, une liste type de mots-clés et ses compétences. Il apparaît tout seul dans la liste des domaines.

## Changer de version

Le numéro est écrit à trois endroits : le bas de page de `index.html`, `package.json` et la ligne « Version bêta » de ce README.

## Technologies

- HTML, CSS et JavaScript sans framework
- [pdf.js](https://mozilla.github.io/pdf.js/) 3.11.174 pour extraire le texte et les positions des PDF
- [mammoth](https://github.com/mwilliamson/mammoth.js) 1.6.0 pour lire les fichiers `.docx` (chargé à la demande)
- Polices [Archivo](https://fonts.google.com/specimen/Archivo) (titres) et [Inter](https://fonts.google.com/specimen/Inter) (texte)

## Limites

C'est une simulation simplifiée. Les vrais ATS (Workday, Taleo, Greenhouse…) ont chacun leurs règles d'extraction et de classement. La détection repose sur des expressions régulières et des dictionnaires (titres de section, compétences, langues) pensés pour des CV en français. Le score sert à repérer ce qu'un robot peut rater, pas à prédire une réponse.

Le bouton « Rédiger mon profil avec Claude » n'apparaît que lorsque la page est ouverte comme artifact dans Claude : il est masqué dans cette version autonome.

## Crédits

Développé avec l'aide de [Claude](https://claude.com).

## Licence

Projet sous [licence MIT](LICENSE) : tu peux le réutiliser et le modifier en gardant la mention de l'auteur.
