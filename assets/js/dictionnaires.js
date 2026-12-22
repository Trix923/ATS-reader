/* Ce que le robot connaît : titres de section, métiers, compétences, langues, fautes.
 * Pour ajouter un métier, copie un bloc de METIERS et remplis-le.
 *
 * Une compétence s'écrit :
 *   'Python'                        le mot tel quel (accents, majuscules et pluriel ignorés)
 *   ['PostgreSQL', 'postgres(ql)?'] avec une expression pour ses variantes
 *   ['React', null, true]           ambiguë : aussi un mot courant, donc acceptée seulement
 *                                   avec sa majuscule et dans un contexte de compétence
 */
(root => {
  const ATS = root.ATS = root.ATS || {};

  ATS.SECTIONS = {
    'Profil': ['profil', 'a propos', 'resume', 'summary', 'objectif', 'presentation', 'infos', 'about', 'profil professionnel', 'accroche'],
    'Contact': ['contact', 'contacts', 'coordonnees', 'infos personnelles', 'informations personnelles', 'informations', 'me contacter'],
    'Formation': ['formation', 'formations', 'education', 'etudes', 'diplomes', 'cursus', 'parcours scolaire', 'parcours academique', 'formation et diplomes', 'formations et diplomes', 'diplomes et formations', 'diplomes et formation', 'formation academique', 'scolarite'],
    'Expérience': ['experience', 'experiences', 'experience professionnelle', 'experiences professionnelles', 'experiences professionnelles et associatives', 'experiences et engagements', 'parcours professionnel', 'stages', 'stages et emplois', 'emplois', 'engagements', 'experiences associatives', 'work experience', 'benevolat'],
    'Projets': ['projets', 'projet', 'projets personnels', 'projets academiques', 'projets scolaires', 'projets universitaires', 'realisations', 'portfolio'],
    'Compétences': ['competences', 'competence', 'competences techniques', 'competences professionnelles', 'competences cles', 'principales competences', 'skills', 'top skills', 'savoir faire', 'outils', 'logiciels', 'informatique et logiciels'],
    'Langues': ['langues', 'langue', 'languages', 'langues etrangeres'],
    'Certifications': ['certifications', 'certification', 'certificats', 'habilitations', 'permis et certifications', 'licences et certifications'],
    'Soft skills': ['softskills', 'soft skills', 'atouts', 'qualites', 'savoir etre', 'qualites personnelles'],
    "Centres d'intérêt": ['centres d interet', 'centres d interets', 'centre d interet', 'loisirs', 'interets', 'hobbies', 'activites', 'passions', 'loisirs et interets']
  };

  const COMMUN = [
    ['Excel', null, true], ['Word', null, true], 'PowerPoint', ['Pack Office', 'pack office|microsoft office|suite office'], ['Google Workspace', 'google workspace|google docs|google sheets'],
    'Canva', 'Notion', 'Trello', ['Teams', null, true], ['Gestion de projet', '(gestion|conduite|pilotage) de projets?'], ['Travail en équipe', "travail (en |d')equipe"]
  ];

  ATS.METIERS = {
    informatique: {
      nom: 'Informatique et développement', indices: 'informatique|developpeu(r|se)|logiciel|programmation|ingenieur logiciel|cybersecurite',
      offre: 'Python, Java, C++, SQL, Git, Linux, JavaScript, API, UML, tests, anglais, travail en équipe',
      competences: ['Python', ['Java', 'java(?!\\s?script)'], ['JavaScript', 'java\\s?script|js'], 'TypeScript', ['C', null, true], ['C++', 'c\\+\\+'], ['C#', 'c#'], 'SQL', ['PostgreSQL', 'postgres(ql)?'], 'MySQL', 'SQLite', 'MongoDB', 'PHP', ['HTML', 'html5?'], ['CSS', 'css3?'], 'Bootstrap', ['React', null, true], ['Angular', null, true], ['Vue.js', 'vue\\.?js'], ['Node.js', 'node\\.?js'], 'Git', 'GitHub', 'GitLab', 'Linux', 'Windows', 'UML', 'Tkinter', 'Pygame', 'Django', 'Flask', ['Spring', null, true], 'OpenGL', ['Unity', null, true], ['Unreal Engine', 'unreal( engine)?'], 'Docker', 'Kubernetes', ['API', 'apis?( rest)?'], ['Kotlin'], ['Scala', null, true], ['Rust', null, true], ['Go', 'golang'], 'Matlab', 'Arduino', ['VS Code', 'vs ?code|visual studio code'], 'pandas', 'NumPy', ['Power BI', 'power ?bi'], 'Figma', ['Algorithmique', 'algorithmique|algorithmie'], ['Développement web', 'developpement web'], ['Bases de données', 'bases? de donnees'], ['Agile', 'scrum|methodes? agiles?']]
    },
    vente: {
      nom: 'Vente et commerce', indices: 'vendeu(r|se)|vente|commerc(e|ial|iale)|magasin|boutique|caissi(er|ere)|conseill(er|ere) de vente',
      offre: "relation client, encaissement, conseil client, mise en rayon, gestion de stock, merchandising, travail en équipe, anglais, dynamisme",
      competences: [['Relation client', '(relation|service)s? clients?|relation clientele'], ['Conseil client', '(conseil|accueil)( et (conseil|accueil))? (aux |des |de la )?client(s|ele)?'], ['Encaissement', 'encaissements?|tenue de (la )?caisse'], ['Mise en rayon', 'mise en rayons?|mises en rayon|reassort'], ['Gestion de stock', 'gestion (de|des|du) stocks?|inventaires?'], 'Merchandising', ['Prospection', 'prospection( commerciale)?'], ['Négociation', 'negociations?( commerciales?)?'], ['Vente', null, true], ['Vente en ligne', 'vente en ligne|e-?commerce'], ['CRM', 'crm|salesforce|hubspot'], ['Techniques de vente', 'techniques? de ventes?'], ['Fidélisation', 'fidelisation'], ['Ouverture et fermeture', '(ouverture|fermeture) (et (ouverture|fermeture) )?(du|de la) (magasin|caisse|boutique)'], ['Objectifs de vente', "objectifs? (de vente|commerciaux)|chiffre d'affaires"]]
    },
    communication: {
      nom: 'Marketing et communication', indices: 'marketing|communication|community manager|evenementiel|redact(eur|rice)|publicite',
      offre: 'réseaux sociaux, création de contenu, Canva, Photoshop, SEO, rédaction, événementiel, WordPress, anglais, gestion de projet',
      competences: [['Réseaux sociaux', 'reseaux sociaux|social media|community management'], ['Création de contenu', 'creations? de contenus?'], ['Rédaction', 'redaction( web)?|copywriting'], ['SEO', 'seo|referencement( naturel)?'], ['SEA', 'sea|google ads'], ['Google Analytics', 'google analytics|ga4'], 'WordPress', 'Photoshop', ['Illustrator', null, true], 'InDesign', ['Premiere Pro', 'premiere ?pro'], 'Figma', ['Emailing', 'e-?mailings?|newsletters?|mailchimp'], ['Événementiel', 'evenementiel|organisation d.evenements?'], ['Relations presse', 'relations? (presse|publiques)'], ['Stratégie de marque', 'strategie (de marque|de communication|marketing)|branding'], ['Étude de marché', 'etudes? de marche'], ['Montage vidéo', 'montages? videos?|capcut']]
    },
    sante: {
      nom: 'Santé et soins', indices: 'infirmi(er|ere)|aide-?soignante?|soins|patients?|hopital|ehpad|medical',
      offre: "soins d'hygiène, accompagnement des patients, transmissions, travail en équipe, écoute, AFGSU, respect des protocoles, aide à la toilette",
      competences: [["Soins d'hygiène", "soins? (d'hygiene|de confort|de nursing|infirmiers?)"], ['Aide à la toilette', 'aide (a la toilette|aux repas|au lever)'], ['Accompagnement des patients', "accompagnement (des |du |de )?(patients?|residents?|personnes agees|malades?|personnes)"], ['Transmissions', 'transmissions?( ciblees| ecrites)?'], ['AFGSU', 'afgsu'], ['Premiers secours', 'premiers secours|psc ?1|sst'], ['Protocoles', "(respect|application) des (protocoles|regles d'hygiene)|bionettoyage"], ['Prise de constantes', 'prises? (de|des) constantes|constantes vitales'], ['Administration des traitements', 'administration des? (traitements|medicaments)|pilulier'], ['Pansements', 'pansements?'], ['Prélèvements', 'prelevements?|prises? de sang'], ['Dossier de soins', 'dossiers? (de soins|patients?|medical|medicaux)'], ['Manutention', 'manutention( des patients)?|leve-malade'], ['Soins palliatifs', 'soins palliatifs']]
    },
    restauration: {
      nom: 'Restauration et hôtellerie', indices: 'restaurant|restauration|serveu(r|se)|cuisini(er|ere)|commis|hotel|hotellerie|barista|plonge',
      offre: 'service en salle, prise de commande, HACCP, encaissement, accueil client, travail en équipe, anglais, mise en place',
      competences: [['Service en salle', 'services? (en salle|a table|au plateau)'], ['Prise de commande', 'prises? (de|des) commandes?'], ['HACCP', "haccp|normes? d'hygiene"], ['Mise en place', 'mises? en place'], ['Encaissement', 'encaissements?|tenue de (la )?caisse'], ['Accueil client', 'accueil( et (service|conseil))?( des| de la)? client(s|ele)?'], ['Préparation culinaire', 'preparations? (culinaires?|des plats|froides?|chaudes?)|cuisson'], ['Dressage', 'dressage( des (assiettes|tables))?'], ['Plonge', 'plonge'], ['Réception', "reception(niste)? d'hotel|check-?in"], ['Gestion de stock', 'gestion (de|des|du) stocks?|inventaires?'], ['Bar', 'service au bar|cocktails?|latte art'], ['Room service', 'room service']]
    },
    gestion: {
      nom: 'Comptabilité, finance et gestion', indices: 'comptab(le|ilite)|financ(e|ier|iere)|audit|controle de gestion|banque',
      offre: 'comptabilité générale, Excel, saisie comptable, facturation, rapprochement bancaire, TVA, Sage, rigueur, bilan, anglais',
      competences: [['Comptabilité', 'comptabilite( generale| analytique| fournisseurs| clients)?'], ['Saisie comptable', 'saisies? comptables?|saisie (des|de) (factures|ecritures)'], ['Facturation', 'facturation'], ['Rapprochement bancaire', 'rapprochements? bancaires?'], ['TVA', 'tva|declarations? fiscales?'], ['Sage', null, true], ['Ciel', null, true], ['SAP', 'sap'], ['Bilan', 'bilans?( comptables?)?|liasse fiscale|cloture (mensuelle|annuelle)'], ['Contrôle de gestion', 'controle de gestion'], ['Analyse financière', 'analyses? financieres?'], ['Audit', 'audits?'], ['Trésorerie', 'tresorerie'], ['Tableaux de bord', 'tableaux? de bord|reporting'], ['Tableaux croisés dynamiques', 'tableaux? croises? dynamiques?|tcd|vba'], ['Paie', 'paies?|bulletins? de (paie|salaire)'], ['Budget', 'budgets?|suivi budgetaire']]
    },
    administratif: {
      nom: 'RH, secrétariat et administratif', indices: 'secretaire|secretariat|assistante? (administrati(f|ve)|de direction|rh)|ressources humaines|recrutement',
      offre: "accueil physique et téléphonique, gestion administrative, Pack Office, classement, gestion d'agenda, rédaction de courriers, rigueur, confidentialité",
      competences: [['Accueil', 'accueil (physique|telephonique|du public)|standard telephonique'], ['Gestion administrative', 'gestion administrative|administration du personnel'], ["Gestion d'agenda", "gestion (d'|de l'|des |de )?(agendas?|plannings?)|prises? de rendez-vous"], ['Rédaction de courriers', 'redaction (de|des) (courriers?|comptes? rendus?|rapports?)'], ['Classement et archivage', 'classement|archivage'], ['Saisie de données', 'saisies? (de|des) (donnees|dossiers)'], ['Recrutement', 'recrutements?|sourcing|entretiens? de recrutement'], ['Paie', 'paies?|bulletins? de (paie|salaire)'], ['Droit du travail', 'droit (du travail|social)'], ['Formation du personnel', 'plan de formation|onboarding'], ['Dactylographie', 'dactylographie|frappe rapide'], ['SIRH', 'sirh']]
    },
    logistique: {
      nom: 'Logistique, industrie et BTP', indices: 'logistique|magasini(er|ere)|cariste|preparat(eur|rice) de commandes?|manutentionnaire|chantier|electrici(en|enne)|maintenance|production|entrepot',
      offre: 'préparation de commandes, CACES, manutention, gestion de stock, respect des consignes de sécurité, réception, expédition, travail en équipe',
      competences: [['Préparation de commandes', 'preparations? (de|des) commandes?|picking'], ['CACES', 'caces( ?r?\\d{3})?( ?[1-5])?'], ['Manutention', 'manutention'], ['Gestion de stock', 'gestion (de|des|du) stocks?|inventaires?'], ['Réception et expédition', '(reception|expedition)( et (reception|expedition))?( de| des)? (marchandises?|colis|commandes?)'], ['Sécurité', 'consignes? de securite|regles? de securite|epi'], ['Habilitation électrique', 'habilitations? electriques?'], ['Lecture de plans', 'lectures? de plans?'], ['Maintenance', 'maintenance( (preventive|curative|industrielle))?'], ['Soudure', 'soudures?|soudage'], ['AutoCAD', 'autocad'], ['SolidWorks', 'solidworks|catia'], ['WMS', 'wms'], ['Conduite de ligne', 'conduite de (ligne|machines?)'], ['Lean', 'lean( management)?|5s'], ['Permis C', 'permis (c|ce)']]
    },
    education: {
      nom: 'Enseignement et animation', indices: 'animat(eur|rice)|enseignante?|professeure?|educat(eur|rice)|soutien scolaire|centre de loisirs|baby-?sitt(ing|er)|enfants',
      offre: "animation de groupe, BAFA, encadrement d'enfants, soutien scolaire, pédagogie, sécurité des enfants, travail en équipe, patience",
      competences: [['BAFA', 'bafa|bafd'], ["Encadrement d'enfants", "(encadrement|garde|surveillance) (d'|des |de )?(enfants?|groupes?|jeunes?|eleves?)"], ['Animation', "animations? (de|d'|en) ?(groupes?|ateliers?|activites?|centre)"], ['Soutien scolaire', 'soutien scolaire|tutorat|aide aux devoirs|cours particuliers'], ['Pédagogie', 'pedagogi(e|que)'], ['Préparation de cours', 'preparations? (de|des) (cours|seances?|activites?)'], ['Gestion de classe', 'gestion de (classe|groupe)'], ['Premiers secours', 'premiers secours|psc ?1'], ['Suivi des élèves', 'suivi (des |d.)?(eleves?|enfants?)'], ['Handicap', 'aesh|handicap']]
    }
  };

  // Un métier « général » reconnaît tout, sauf les mots ambigus propres à un domaine
  ATS.GENERAL = 'general';

  const forme = c => {
    const [nom, motif, ambigu] = Array.isArray(c) ? c : [c];
    const src = motif || ATS.echapperRegex(ATS.normaliser(nom));
    return { nom, ambigu: !!ambigu, re: new RegExp(ATS.AVANT + '(?:' + src + ')' + ATS.APRES, 'g') };
  };
  for (const m of Object.values(ATS.METIERS)) m.liste = [...COMMUN, ...m.competences].map(forme);
  const vues = new Set();
  ATS.TOUTES = [...COMMUN, ...Object.values(ATS.METIERS).flatMap(m => m.competences)].map(forme)
    .filter(c => !vues.has(c.nom) && vues.add(c.nom));
  const communs = new Set(COMMUN.map(c => forme(c).nom));
  ATS.listeCompetences = metier => ATS.METIERS[metier]?.liste || ATS.TOUTES.filter(c => !c.ambigu || communs.has(c.nom));

  /** Le métier dont le CV contient le plus de termes, ou « general ». */
  ATS.devinerMetier = texte => {
    const n = ATS.normaliser(texte);
    let gagnant = ATS.GENERAL, max = 2;
    for (const [id, m] of Object.entries(ATS.METIERS)) {
      const termes = m.competences.map(forme).filter(c => !c.ambigu && n.search(c.re) >= 0).length;
      const indices = new Set((n.match(new RegExp('\\b(?:' + m.indices + ')\\b', 'g')) || [])).size;
      const score = termes + Math.min(3, indices) * 1.5;
      if (score > max) { max = score; gagnant = id; }
    }
    return gagnant;
  };

  ATS.LANGUES = { francais: 'Français', anglais: 'Anglais', espagnol: 'Espagnol', allemand: 'Allemand', italien: 'Italien', japonais: 'Japonais', chinois: 'Chinois', mandarin: 'Mandarin', coreen: 'Coréen', arabe: 'Arabe', portugais: 'Portugais', russe: 'Russe', neerlandais: 'Néerlandais', turc: 'Turc', polonais: 'Polonais', roumain: 'Roumain', ukrainien: 'Ukrainien', vietnamien: 'Vietnamien', hindi: 'Hindi', 'langue des signes': 'Langue des signes' };
  ATS.NIVEAU = /\b([abc][12]|natif|native or bilingual|native|(?:langue )?maternelle|langue natale|courant|couramment|bilingue|toeic\s*:?\s*\d{3}|notions|scolaire|intermediaire|avance|debutant|full professional|professional working|limited working|elementary|capacite professionnelle(?: complete| limitee)?)\b/;

  ATS.DIPLOMES = [
    // [nom, expression, sur le texte d'origine (sensible à la casse) ?]
    ['Baccalauréat', /\bbaccalaureat\b|\bbac (pro|general|techno|s|es|l|st[a-z0-9]+)\b|\bbac\b(?! ?\+)/],
    ['CAP / BEP', /\b(CAP|BEP)\b/, true],
    ['BUT / DUT', /\b(BUT|DUT|B\.U\.T)\b(?! D[EU])/, true],
    ['BTS', /\bBTS\b/, true],
    ['Bachelor', /\bbachelor\b/],
    ['Licence', /\blicence (pro|professionnelle|\d|l\d|en|de|d'|mention)|\bl[123]\b(?= )/],
    ['Master', /\bmaster (\d|en|de|of|m\d|recherche|pro|mention)|\bmasters? (1|2)\b|\bm[12]\b(?= [a-z])/],
    ['Cycle ingénieur', /(ecole|cycle|diplome|titre|eleve|etudiante?)( d'| )ingenieure?|\bpolytech\b/],
    ['Classe préparatoire', /\b(prepa|peip|cpge)\b|classes? preparatoires?|cycle preparatoire/],
    ["Diplôme d'État", /diplome d'etat|\b(deas|dei|deaes)\b/],
    ['BAFA', /\bbafa\b/],
    ['Doctorat', /\bdoctorat\b|\bphd\b/]
  ];

  // Autres façons d'écrire un mot-clé d'offre. Un ATS strict peut ne pas les accepter.
  ATS.VARIANTES = {
    'travail en equipe': "travail d'equipe|esprit d'equipe|en equipe|en binome|travail collaboratif",
    'javascript': 'js', 'postgresql': 'postgres', 'anglais': 'english|toeic', 'permis b': 'permis de conduire', 'esport': 'e-sport',
    'relation client': 'service client|relation clientele', 'conseil client': 'accueil et conseil|conseil a la clientele', 'accueil client': 'accueil des clients|accueil de la clientele',
    'gestion de stock': 'inventaires?|reassort', 'encaissement': 'tenue de (?:la )?caisse', 'pack office': 'microsoft office|suite office',
    'reseaux sociaux': 'social media|community management|instagram', 'soutien scolaire': 'tutorat|aide aux devoirs', 'gestion de projet': 'conduite de projet|pilotage de projet',
    'data': 'donnees', 'jeu video': 'gaming', 'haccp': "normes? d'hygiene", 'redaction': 'copywriting', 'tests': 'tests? unitaires?'
  };

  // Mots dont une faute coûte cher : le robot ne fait plus le lien avec l'offre
  ATS.MOTS_SURVEILLES = ['Python', 'JavaScript', 'TypeScript', 'HTML', 'PostgreSQL', 'MySQL', 'GitHub', 'GitLab', 'Linux', 'Docker', 'Bootstrap', 'Tkinter', 'Photoshop', 'Illustrator', 'InDesign', 'PowerPoint', 'Excel', 'WordPress', 'Windows', 'Figma', 'Algorithmique', 'Salesforce', 'Merchandising', 'Encaissement', 'Comptabilité', 'Facturation', 'Restauration', 'Logistique', 'Manutention', 'Maintenance', 'Communication', 'Marketing', 'Animation', 'Pédagogie', 'Développement', 'Informatique', 'Programmation', 'Création', 'Compétences', 'Expériences', 'Formation', 'Certifications', 'Baccalauréat', 'Licence', 'Anglais', 'Espagnol', 'Allemand', 'Français', 'Équipe', 'Gestion', 'Réalisation', 'Présentation', 'Professionnelle', 'Ingénieur', 'Étudiant'];
  ATS.MOTS_JUSTES = new Set(['exces', 'canvas', 'relation', 'creations', 'gestions', 'recreation', 'equipee', 'equipes', 'presentation', 'representation', 'professionnel', 'realisations', 'realisateur', 'creatif', 'creatrice', 'createur', 'licencie', 'francaise', 'informations', 'information', 'formations', 'programmations', 'question', 'digestion', 'animations', 'reanimation', 'location', 'fraction', 'traction', 'reaction', 'reactions', 'relations', 'equiper', 'equipier', 'experience', 'competence', 'etudiante', 'etudiants', 'ingenierie', 'illustration', 'mathematiques', 'mathematique',
    // Vrais mots français à une lettre d'un mot surveillé (vérifié sur un dictionnaire de 336 000 mots)
    'anglaisa', 'lieux', 'comptabilise', 'competentes', 'cremation', 'developperent', 'encaisserent', 'fiancais', 'figea', 'filma', 'franchis', 'froncais', 'ingenier', 'processionnelle', 'pedagogue', 'rencaissement', 'sanglais', 'teinter', 'tinter', 'equide', 'equine', 'equipez', 'equite', 'etudiait', 'etudient', 'etudiat']);
  // Fautes fréquentes qu'une comparaison sans accents ne voit pas
  ATS.FAUTES = [[/\bacceuil\b/gi, 'accueil'], [/\bprofessionel(le)?s?\b/gi, 'professionnel'], [/\bdévelopement\b/gi, 'développement'], [/[ÉÈéè]xp[ée]riences?/g, 'expérience (sans accent sur le premier e)'], [/[Éé]sprit\b/g, 'esprit'], [/\blanguages? de programmation\b/gi, 'langage de programmation'], [/\bconnaissances? informatique\b/gi, 'connaissances informatiques'], [/\bmotosport\b/gi, 'motorsport'], [/\bingénierie général\b/gi, 'ingénierie générale'], [/\binternationnale?\b/gi, 'internationale'], [/\bpossibilté\b/gi, 'possibilité'], [/\bpremierpro\b/gi, 'Premiere Pro']];
})(globalThis);
