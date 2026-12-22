const { test } = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['texte', 'dictionnaires', 'lecture', 'analyse', 'linkedin']) require('../assets/js/' + f + '.js');
const { ATS } = globalThis;
const lire = (t, o = {}) => ATS.analyser(ATS.depuisTexte(t), { ...o, motsCles: ATS.motsCles(o.cles ?? '') });
const noms = f => f.competences.map(c => c.nom);

const BON = `Alex Durand
Étudiant ingénieur en informatique
alex.durand@exemple.fr
06 00 00 00 00
Lyon (69)
linkedin.com/in/alex-durand
FORMATION
2026 - 2029 Cycle ingénieur informatique, école Polytech, algorithmique et bases de données
2024 - 2026 Classe préparatoire intégrée, mathématiques et physique
EXPÉRIENCES
2025 Stage de développement web chez un éditeur de logiciels à Lyon
Création d'une API en Python et SQL, tests automatiques, travail en équipe avec Git sous Linux
2023 Tutorat scolaire en mathématiques pour des élèves de seconde
PROJETS
2023 Jeu de plateforme en Python, équipe de quatre, présentation orale devant un jury
COMPÉTENCES
Python, Java, SQL, Git, Linux, UML
LANGUES
Français : langue maternelle
Anglais : B2`;
const CLES = 'Python, Java, SQL, Git, Linux, API, UML, tests, anglais, travail en équipe';

test('un CV complet obtient une bonne note', () => {
  const f = lire(BON, { cles: CLES });
  assert.ok(f.note >= 85, 'note ' + f.note);
  assert.equal(f.metier, 'informatique');
  assert.equal(f.nom, 'Alex Durand');
  assert.equal(f.ville, 'Lyon (69)');
});
test('une liste de mots-clés sans contenu reste sous 40', () => {
  const f = lire(CLES.replaceAll(',', '') + '\nformation\nexpérience\ncompétences\na@b.fr 0600000000 Lyon (69) linkedin.com/in/x\n' + 'mot '.repeat(60), { cles: CLES });
  assert.ok(f.note <= 40, 'note ' + f.note);
});
test('des titres vides ne rapportent presque rien', () => {
  const f = lire('Léo Roy\nFORMATION\nEXPÉRIENCES\nCOMPÉTENCES');
  assert.ok(f.parts.find(p => p.nom === 'Contenu des sections').pts <= 3);
});
test('les mots courants ne sont pas pris pour des compétences', () => {
  const f = lire('Zoé Petit\nJe travaille dans le but de progresser. Vitamine C.\nMaster class de danse, en contact avec un ingénieur\nExcellent accueil, react vite, bon esprit', { metier: 'informatique' });
  assert.deepEqual(noms(f), []);
  assert.deepEqual(f.diplomes, []);
});
test('les mots ambigus sont acceptés dans leur contexte', () => {
  const f = lire('Léo Roy\nCOMPÉTENCES\nC, C++, React, Excel\nEXPÉRIENCES\n2024 Développement sous Unity', { metier: 'informatique' });
  for (const c of ['C', 'C++', 'React', 'Excel', 'Unity']) assert.ok(noms(f).includes(c), c);
});
test('Java et JavaScript ne se confondent pas', () => {
  assert.deepEqual(noms(lire('X Y\nCOMPÉTENCES\nJavaScript', { metier: 'informatique' })), ['JavaScript']);
});
test('les fautes sur les mots importants sont signalées', () => {
  const f = Object.fromEntries(ATS.trouverFautes('Pyhton, HTLM, Javascipt, Céation d’un jeu, Éxpériences').map(x => [x.ecrit, x.juste]));
  assert.equal(f.Pyhton, 'Python'); assert.equal(f.HTLM, 'HTML'); assert.equal(f.Javascipt, 'JavaScript'); assert.equal(f['Céation'], 'Création'); assert.ok(f['Éxpériences']);
});
test('un texte juste ne contient aucune fausse faute', () => {
  assert.deepEqual(ATS.trouverFautes(BON + "\nLes relations, un excès, des unités, gestionnaire, présentations, formateur, équipements, animatrice, licenciée, compétent, expérimenté, créations, informaticien, communications, développements, marketing digital, comptable, logisticien, réalisé, présenté, français, françaises, espagnole, allemande, windsurf, formatrice, professionnels, pédagogique, restaurant"), []);
});
test('un titre aux lettres espacées est reconnu et signalé', () => {
  const f = lire('Léo Roy\nF O R M A T I O N\n2024 Licence de droit, université de Lille');
  assert.equal(f.sections[0].nom, 'Formation'); assert.ok(f.sections[0].espace);
});
test('titres décorés, titres longs, titre et contenu sur la même ligne', () => {
  assert.equal(ATS.lireTitre('------ CONTACT ------').nom, 'Contact');
  assert.equal(ATS.lireTitre('EXPÉRIENCES EN ENTREPRISE').nom, 'Expérience');
  assert.deepEqual(ATS.lireTitre('Langues : anglais, espagnol'), { nom: 'Langues', reste: 'anglais, espagnol' });
  assert.equal(ATS.lireTitre('Mon parcours'), null);
  assert.equal(ATS.lireTitre('Projet de fin de semestre avec mon école'), null);
});
test('mots-clés : pluriel, variante et preuve', () => {
  const f = lire("Léo Roy\nEXPÉRIENCES\n2024 Vendeur en boutique, inventaires et test unitaire, jeux vidéo, esprit d'équipe\nCOMPÉTENCES\nVente", { cles: 'tests, jeu vidéo, travail en équipe, vente' });
  const par = Object.fromEntries(f.trouves.map(t => [t.mot, t]));
  assert.ok(par.tests.exact); assert.ok(par['jeu vidéo'].exact);
  assert.equal(par['travail en équipe'].exact, false);
  assert.equal(par.vente.lieu, 'liste');
});
test('chaque niveau de langue va avec sa langue', () => {
  const l = lire('X Y\nLANGUES\nAnglais : B2 · Espagnol : A2\nItalien').langues;
  assert.deepEqual(l, [{ nom: 'Anglais', niveau: 'B2' }, { nom: 'Espagnol', niveau: 'A2' }, { nom: 'Italien', niveau: '' }]);
});
test('le métier est deviné', () => {
  const cas = {
    vente: 'Vendeuse en boutique, encaissement, relation client, mise en rayon',
    sante: "Aide-soignante en EHPAD, soins d'hygiène, transmissions, patients",
    restauration: 'Serveur en restaurant, service en salle, HACCP, prise de commande',
    gestion: 'Assistant comptable, saisie comptable, TVA, rapprochement bancaire',
    logistique: 'Cariste, CACES 3, préparation de commandes, manutention',
    education: 'Animatrice BAFA, centre de loisirs, soutien scolaire, enfants',
    administratif: "Secrétaire, gestion administrative, classement, accueil téléphonique",
    communication: 'Chargée de communication, réseaux sociaux, SEO, création de contenu',
    informatique: 'Développeur Python, SQL, Git, Linux'
  };
  for (const [m, t] of Object.entries(cas)) assert.equal(ATS.devinerMetier(t), m, t);
  assert.equal(ATS.devinerMetier('Bonjour, je cherche un travail.'), 'general');
});
test("chaque offre modèle est reconnue par son propre métier", () => {
  for (const [id, m] of Object.entries(ATS.METIERS)) assert.ok(ATS.motsCles(m.offre).length >= 8, id);
});

// ---------- Mise en page ----------
const bloc = (x, y0, pas, ls, h = 10) => ls.map((s, i) => ({ s, x, y: y0 - i * pas, w: s.length * h * 0.5, h, p: 1, eol: true }));
const GAUCHE = ['CONTACT', 'alex@exemple.fr', '06 00 00 00 00', 'Lyon (69)', 'COMPÉTENCES', 'Python, Java, SQL', 'Git, Linux, UML', 'LANGUES', 'Anglais : B2'];
const DROITE = ['FORMATION', '2026 - 2029 Cycle ingénieur informatique à Polytech', 'EXPÉRIENCES', '2025 Stage de développement web en entreprise à Lyon, création de pages', 'PROJETS', "Jeu de plateforme en Python avec une équipe de quatre personnes"];
test('deux colonnes : chaque section retrouve son contenu', () => {
  const doc = ATS.depuisMorceaux([...bloc(30, 700, 22, GAUCHE), ...bloc(230, 690, 31, DROITE)], 595);
  assert.ok(doc.colonnes); assert.ok(doc.sauts.lignes > 4); assert.ok(doc.sauts.fichier <= 1);
  const f = ATS.analyser(doc);
  for (const s of ['Formation', 'Expérience', 'Compétences']) assert.equal(f.sections.find(x => x.nom === s).etat, 'ok', s);
  assert.equal(f.parts[0].detail[1][1], 5);
});
test('des dates alignées à droite ne font pas une deuxième colonne', () => {
  const doc = ATS.depuisMorceaux([...bloc(40, 700, 20, [...DROITE, ...GAUCHE]), ...bloc(500, 700, 20, Array(12).fill('2024 - 2026'))], 595);
  assert.equal(doc.colonnes, false);
});
test('un CV image vaut 0', () => assert.equal(ATS.analyser(ATS.depuisMorceaux([], 595)).note, 0));

// ---------- LinkedIn ----------
test('comparaison avec LinkedIn', () => {
  const opts = { metier: 'auto', motsCles: ATS.motsCles(CLES) };
  const doc = ATS.depuisTexte(BON), f = ATS.analyser(doc, opts);
  const li = ATS.depuisTexte('Alex Durand\nÉtudiant ingénieur | Python\nLyon, France\nCoordonnées\nwww.linkedin.com/in/alex-durand-4b2a19c7 (LinkedIn)\nPrincipales compétences\nPython\nJava\nFormation\nPolytech\nCycle ingénieur · (2026 - 2029)');
  const r = ATS.comparerLinkedin(f, li, opts);
  assert.deepEqual(r.communes.sort(), ['Java', 'Python']);
  assert.ok(r.cvSeul.includes('SQL'));
  assert.equal(r.titre, 'Étudiant ingénieur | Python');
  assert.ok(r.conseils.some(c => /URL non personnalisée/.test(c.titre)));
  assert.ok(ATS.proposerTitre(doc, f).startsWith('Étudiant ingénieur en informatique | '));
});
