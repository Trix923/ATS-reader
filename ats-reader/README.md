# ATS Reader

Simulateur de logiciel de tri de CV (ATS). Dépose ton CV et vois ce qu'un robot recruteur en tire : le texte brut, la fiche candidat, un score sur 100, la correspondance avec les mots-clés d'une offre et la cohérence avec ton profil LinkedIn.

Tout est analysé dans le navigateur : aucun fichier n'est envoyé à un serveur.

## Fonctionnalités

- **Lecture du CV** en PDF (pdf.js) ou en Word `.docx` (mammoth), ou par simple copier-coller du texte.
- **Aperçu surligné** de la première page : compétences et mots-clés, coordonnées, titres de section reconnus.
- **Score sur 100** réparti en quatre critères : texte lisible, coordonnées, sections clés, mots-clés de l'offre.
- **Fiche candidat** : nom, e-mail, téléphone, ville, LinkedIn, GitHub, permis, diplômes, années, sections, compétences, langues.
- **Mots-clés d'une offre** : modèles prêts à l'emploi (développement, esport / jeu vidéo, data) ou liste personnalisée.
- **Texte brut** tel qu'un ATS le reçoit, ligne par ligne ou dans l'ordre du fichier, avec repérage des sauts entre colonnes.
- **Comparaison avec LinkedIn** à partir de l'export PDF du profil : URL personnalisée, titre, section « Infos », compétences communes ou manquantes, titre et liste de compétences proposés.

## Lancer le projet

Aucune installation ni étape de build : ce sont des fichiers statiques.

```bash
git clone https://github.com/<ton-pseudo>/ats-reader.git
cd ats-reader
python -m http.server 8000
```

Puis ouvre <http://localhost:8000>. Ouvrir `index.html` directement dans le navigateur fonctionne aussi.

## Mettre en ligne avec GitHub Pages

1. Pousse le dépôt sur GitHub.
2. Dans **Settings → Pages**, choisis la branche `main` et le dossier `/ (root)`.
3. Le site sera disponible à l'adresse `https://<ton-pseudo>.github.io/ats-reader/`.

## Structure

```
ats-reader/
├── index.html          structure de la page
└── assets/
    ├── app.js          lecture des fichiers, analyse, score, comparaison LinkedIn
    ├── style.css       mise en page (thèmes clair et sombre)
    └── favicon.svg
```

## Technologies

- HTML, CSS et JavaScript sans framework
- [pdf.js](https://mozilla.github.io/pdf.js/) 3.11.174 pour extraire le texte et les positions des PDF
- [mammoth](https://github.com/mwilliamson/mammoth.js) 1.6.0 pour lire les fichiers `.docx` (chargé à la demande)
- Polices [Archivo](https://fonts.google.com/specimen/Archivo) (titres) et [Inter](https://fonts.google.com/specimen/Inter) (texte)

## Limites

C'est une simulation simplifiée. Les vrais ATS (Workday, Taleo, Greenhouse…) ont chacun leurs règles d'extraction et de classement. La détection repose sur des expressions régulières et des dictionnaires (titres de section, compétences, langues) pensés pour des CV en français. Le score sert à repérer ce qu'un robot peut rater, pas à prédire une réponse.

Le bouton « Rédiger mon profil avec Claude » n'apparaît que lorsque la page est ouverte comme artifact dans Claude : il est masqué dans cette version autonome.
