/* Ce que le robot comprend d'un document lu : sections, champs, mots-clés, note.
 * Aucun accès à la page : testable avec Node. */
(root => {
  const ATS = root.ATS = root.ATS || {};
  const N = ATS.normaliser, pos = ATS.positions;

  const RX = ATS.RX = {
    email: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,
    tel: /(?:\+33\s?(?:\(0\)\s?)?|\b0)[1-9](?:[\s.\-]?\d{2}){4}\b/g,
    linkedin: /linkedin\.com\/in\/[\w\-%]+/gi,
    github: /github\.com\/[\w\-]+/gi
  };
  const DATE = /\b(19[89]\d|20[0-4]\d)\b|\b(0?[1-9]|1[0-2])\/\d{2,4}\b/;
  const VILLES = 'paris|marseille|lyon|toulouse|nice|nantes|montpellier|strasbourg|bordeaux|lille|rennes|reims|toulon|saint-etienne|le havre|grenoble|dijon|angers|nimes|villeurbanne|clermont-ferrand|le mans|aix-en-provence|brest|tours|amiens|limoges|annecy|perpignan|metz|besancon|orleans|rouen|mulhouse|caen|nancy|poitiers|versailles|pau|la rochelle|bruxelles|geneve|lausanne|montreal';

  // ---------- Titres de section ----------
  const TITRES = Object.entries(ATS.SECTIONS).flatMap(([nom, l]) => l.map(t => [t, nom]));
  const EXACT = new Map(TITRES), SERRE = new Map(TITRES.map(([t, n]) => [t.replace(/ /g, ''), n]));

  /** Reconnaît un titre de section. Rend {nom, reste, espace} ou null. */
  ATS.lireTitre = (s, { grand = false } = {}) => {
    const propre = s.replace(/[-–—_=*·•|]{2,}/g, ' ').trim();
    if (!propre || propre.length > 70) return null;
    const net = x => N(x).replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
    const n = net(propre);
    if (EXACT.has(n) && !/\d/.test(propre)) return { nom: EXACT.get(n), reste: '' };
    const serre = ATS.resserrer(propre);
    if (serre && SERRE.has(net(serre).replace(/ /g, ''))) return { nom: SERRE.get(net(serre).replace(/ /g, '')), reste: '', espace: true };
    // « Langues : anglais, espagnol » sur une seule ligne
    const deux = propre.match(/^([^:]{3,40})\s*:\s*(\S.*)$/);
    if (deux && EXACT.has(net(deux[1])) && !/^(outils|logiciels|informations|activites|projet)$/.test(net(deux[1]))) return { nom: EXACT.get(net(deux[1])), reste: deux[2] };
    // « EXPÉRIENCES EN ENTREPRISE » : titre visible qui commence par un mot connu
    const majuscules = propre === propre.toUpperCase() && /[A-Z]{4}/.test(N(propre).toUpperCase());
    const mots = n.split(' ');
    if ((grand || majuscules) && mots.length <= 5 && !/\d|@/.test(propre) && /^(experiences?|formations?|competences?|projets?|langues?|certifications?)$/.test(mots[0])) return { nom: EXACT.get(mots[0]), reste: '' };
    return null;
  };

  function decouper(doc, hMediane) {
    const sections = [], inconnus = [];
    const entete = { nom: 'En-tête', lignes: [] };
    for (const flux of doc.flux) {
      let cours = entete;
      flux.forEach((l, i) => {
        const t = ATS.lireTitre(l.t, { grand: hMediane && l.h > hMediane * 1.15 });
        if (t) {
          l.titre = t.nom; l.m.forEach(m => { m.titre = true; });
          cours = sections.find(s => s.nom === t.nom);
          if (!cours) sections.push(cours = { nom: t.nom, brut: l.t.replace(/[-–—_=*·•|]{2,}/g, '').trim(), lignes: [], espace: !!t.espace });
          if (t.reste) cours.lignes.push(t.reste);
          return;
        }
        // Ligne qui a l'air d'un titre, mais que le robot ne connaît pas
        const court = l.t.split(/\s+/).length <= 4 && l.t.length <= 34 && /[a-z]{4}/.test(N(l.t)) && !/[\d@,.:·|/]/.test(l.t);
        const visible = l.t === l.t.toUpperCase();
        const suivie = flux[i + 1] && !ATS.lireTitre(flux[i + 1].t);
        if (court && visible && suivie && i > 1 && !ATS.resserrer(l.t)) inconnus.push(l.t.replace(/[-–—_=*]{2,}/g, '').trim());
        cours.lignes.push(l.t);
      });
    }
    return { sections, entete, inconnus: [...new Set(inconnus)].slice(0, 3) };
  }

  /** 'ok', 'maigre' ou 'vide' : une section vaut par son contenu, pas par son titre. */
  function remplissage(s, nbCompetences) {
    const t = s.lignes.join(' ');
    const mots = new Set((N(t).match(/[a-z]{3,}/g) || [])).size;
    if (mots < (['Formation', 'Expérience', 'Projets'].includes(s.nom) ? 2 : 1)) return 'vide';
    if (s.nom === 'Formation') return mots >= 4 && DATE.test(t) ? 'ok' : 'maigre';
    if (s.nom === 'Expérience') return mots >= 6 && DATE.test(t) ? 'ok' : 'maigre';
    if (s.nom === 'Projets') return mots >= 6 ? 'ok' : 'maigre';
    if (s.nom === 'Compétences') return nbCompetences >= 3 || mots >= 6 ? 'ok' : 'maigre';
    return 'ok';
  }

  // ---------- Compétences ----------
  /** Un mot ambigu (C, React, Word…) doit avoir sa majuscule et un contexte de compétence. */
  function motAmbiguValable(ligne, [a, b], c, dansCompetences, autres) {
    if (ligne.slice(a, b) !== c.nom) return false;
    if (dansCompetences) return true;
    if (/permis|vitamine|groupe|categorie/.test(N(ligne.slice(Math.max(0, a - 14), a)))) return false;
    return autres || /(avec|sous|en|sur|d'|de|et|outils?|logiciels?|langages?|maitrise|[:(,/•·+])\s*$/.test(N(ligne.slice(0, a)));
  }
  function trouverCompetences(blocs, liste) {
    const r = new Map();
    for (const b of blocs) for (const ligne of b.lignes) {
      const n = N(ligne);
      const sures = liste.filter(c => !c.ambigu && n.search(c.re) >= 0);
      const ajoute = c => { const v = r.get(c.nom) || { nom: c.nom, sections: new Set() }; v.sections.add(b.nom); r.set(c.nom, v); };
      sures.forEach(ajoute);
      for (const c of liste) if (c.ambigu && pos(n, c.re).some(p => motAmbiguValable(ligne, p, c, b.nom === 'Compétences', sures.length > 0))) ajoute(c);
    }
    return [...r.values()];
  }

  // ---------- Mots-clés d'une offre ----------
  ATS.motsCles = texte => {
    const vus = new Set();
    return texte.split(/[,;\n]/).map(s => s.trim()).filter(s => s && !vus.has(N(s)) && vus.add(N(s)));
  };
  /** Accepte singulier et pluriel, espaces ou tirets. */
  ATS.reMotCle = k => {
    const mots = N(k).split(/[\s-]+/).filter(Boolean).map(m => {
      if (!/^[a-z']+$/.test(m) || m.length < 4 || k === k.toUpperCase()) return ATS.echapperRegex(m) + (/^[a-z]{3}$/.test(m) && k !== k.toUpperCase() ? '[sx]?' : '');
      return ATS.echapperRegex(m.length > 4 ? m.replace(/[sx]$/, '') : m) + '[sx]?';
    });
    return new RegExp(ATS.AVANT + mots.join('[\\s-]+') + ATS.APRES, 'g');
  };
  const PREUVES = new Set(['Expérience', 'Projets', 'Formation', 'Certifications', 'Profil', 'Langues']);
  function chercherMotCle(k, blocs) {
    const variante = ATS.VARIANTES[N(k)];
    for (const [re, exact] of [[ATS.reMotCle(k), true], [variante && new RegExp(ATS.AVANT + '(?:' + variante + ')' + ATS.APRES, 'g'), false]]) {
      if (!re) continue;
      let mieux = null;
      for (const b of blocs) {
        const texte = [b.brut || '', ...b.lignes].join(' ');
        const p = pos(N(texte), re)[0];
        if (!p) continue;
        const lieu = PREUVES.has(b.nom) ? 'preuve' : b.nom === 'En-tête' ? 'entete' : 'liste';
        const poids = (lieu === 'preuve' ? 1 : lieu === 'liste' ? 0.75 : 0.5) * (exact ? 1 : 0.8);
        if (!mieux || poids > mieux.poids) mieux = { mot: k, lieu, poids, exact, vu: texte.slice(...p), section: b.nom };
      }
      if (mieux) return mieux;
    }
    return null;
  }

  // ---------- Fautes ----------
  const SURVEILLES = ATS.MOTS_SURVEILLES.map(m => [m, N(m)]);
  ATS.trouverFautes = texte => {
    const r = new Map();
    for (const [re, juste] of ATS.FAUTES) for (const m of texte.matchAll(re)) r.set(m[0], juste);
    const sansLiens = texte.replace(RX.email, ' ').replace(/\S+\.(com|fr|org|net|io)\S*/gi, ' ');
    for (const mot of sansLiens.match(/[A-Za-zÀ-ÿ]{4,}/g) || []) {
      const n = N(mot);
      if (r.has(mot) || ATS.MOTS_JUSTES.has(n) || SURVEILLES.some(([, s]) => n === s || n === s + 's' || n === s + 'e' || n === s + 'es' || s === n + 's')) continue;
      for (const [juste, s] of SURVEILLES) {
        if (Math.abs(n.length - s.length) > 1 || n[0] !== s[0] && s.length < 7) continue;
        if (ATS.distance(n, s) === 1 && !(n.length > 5 && n.slice(0, -1) === s.slice(0, -1))) { r.set(mot, juste); break; }
      }
    }
    return [...r].map(([ecrit, juste]) => ({ ecrit, juste }));
  };

  // ---------- Champs ----------
  function trouverNom(doc) {
    const lignes = doc.flux.flat().filter(l => l.p === 1 && !l.titre);
    const possible = t => t.split(/\s+/).length <= 5 && /[a-zà-ÿ]{2}/i.test(t) && !/[@\d,:]/.test(t) && !/^(cv|curriculum vitae)$/i.test(t);
    if (doc.mode === 'pdf') {
      const l = lignes.filter(l => possible(l.t)).sort((a, b) => b.h - a.h)[0];
      return l || null;
    }
    return lignes.slice(0, 3).find(l => possible(l.t) && ATS.TOUTES.filter(c => N(l.t).search(c.re) >= 0).length < 2) || null;
  }
  function trouverVille(blocs) {
    const lignes = blocs.filter(b => b.nom === 'Contact' || b.nom === 'En-tête').flatMap(b => b.lignes);
    const NOM = "[A-ZÀ-Ý][A-Za-zÀ-ÿ'’\\-]+(?:[ \\-](?:[A-ZÀ-Ý][A-Za-zÀ-ÿ'’\\-]+|sur|sous|en|le|la|les|de|du))*";
    for (const re of [new RegExp(NOM + '\\s*\\((?:\\d{2,3}|2A|2B|\\d{5})\\)'), new RegExp('\\b\\d{5}\\s+' + NOM)]) for (const l of lignes) { const m = l.match(re); if (m) return m[0]; }
    for (const l of lignes) for (const part of l.split(/[·|,•]| - /)) {
      const m = N(part.trim()).match(new RegExp('^(' + VILLES + ')( \\d{1,2}e?)?(, france)?$'));
      if (m) return part.trim();
    }
    return '';
  }
  function trouverLangues(sections, blocs) {
    const propre = sections.find(s => s.nom === 'Langues' && s.lignes.length);
    const lignes = (propre ? [propre] : blocs).flatMap(b => b.lignes.map(l => [b.nom, l]));
    const r = new Map(), noms = Object.keys(ATS.LANGUES);
    const re = new RegExp('\\b(' + noms.join('|') + ')\\b', 'g');
    lignes.forEach(([bloc, l], i) => {
      const n = N(l), trouves = [...n.matchAll(re)];
      trouves.forEach((m, k) => {
        const fin = trouves[k + 1]?.index ?? n.length;
        let niv = n.slice(m.index + m[0].length, fin).match(ATS.NIVEAU);
        if (!niv && k === trouves.length - 1 && propre && lignes[i + 1] && !N(lignes[i + 1][1]).match(re)) niv = N(lignes[i + 1][1]).match(ATS.NIVEAU);
        if (!propre && !niv && !['Compétences', 'Profil'].includes(bloc)) return;
        const nom = ATS.LANGUES[m[1]];
        if (!r.get(nom)) r.set(nom, niv ? (/^[abc]\d$/.test(niv[1]) || /toeic/.test(niv[1]) ? niv[1].toUpperCase() : niv[1].replace(/^maternelle|natif|langue natale/, 'langue maternelle')) : '');
      });
    });
    return [...r].map(([nom, niveau]) => ({ nom, niveau }));
  }
  function trouverDiplomes(blocs) {
    const lignes = blocs.flatMap(b => b.lignes);
    return ATS.DIPLOMES.filter(([, re, casse]) => lignes.some(l => re.test(casse ? l : N(l)))).map(d => d[0]);
  }

  // ---------- Analyse complète ----------
  ATS.analyser = (doc, { metier = 'auto', motsCles = [] } = {}) => {
    const texte = doc.brut + '\n' + doc.flux.flat().map(l => l.t).join('\n');
    const n = N(texte), f = {};
    f.metier = metier === 'auto' ? ATS.devinerMetier(doc.brut) : metier;
    const hauteurs = doc.flux.flat().map(l => l.h).filter(Boolean).sort((a, b) => a - b);
    const d = decouper(doc, hauteurs[hauteurs.length >> 1]);
    const blocs = [d.entete, ...d.sections];
    Object.assign(f, { sections: d.sections, titresInconnus: d.inconnus });

    f.email = (texte.match(RX.email) || [''])[0];
    f.tel = (texte.match(RX.tel) || [''])[0];
    f.linkedin = (texte.match(RX.linkedin) || [''])[0];
    f.github = (texte.match(RX.github) || [''])[0];
    f.ville = trouverVille(blocs);
    f.permis = /permis\s*b\b/.test(n);
    f.ligneNom = trouverNom(doc);
    f.nom = f.ligneNom ? f.ligneNom.t.replace(/\s+/g, ' ') : '';
    f.titresInconnus = f.titresInconnus.filter(t => N(t) !== N(f.nom));
    f.langues = trouverLangues(d.sections, blocs);
    f.diplomes = trouverDiplomes(blocs);
    const annees = (texte.match(/\b(19[89]\d|20[0-3]\d)\b/g) || []).map(Number);
    f.annees = annees.length ? [Math.min(...annees), Math.max(...annees)] : null;

    f.competences = trouverCompetences(blocs, ATS.listeCompetences(f.metier));
    for (const s of d.sections) s.etat = remplissage(s, f.competences.filter(c => c.sections.has('Compétences')).length);

    f.caracteres = doc.brut.replace(/\s/g, '').length;
    f.mots = new Set(n.match(/[a-z]{3,}/g) || []).size;
    const poids = doc.morceaux.reduce((a, m) => { const k = m.s.replace(/\s/g, '').length; return [a[0] + k, a[1] + (m.h < 7.5 ? k : 0)]; }, [0, 0]);
    f.petit = poids[0] ? poids[1] / poids[0] : 0;
    f.fautes = ATS.trouverFautes(doc.brut);

    const resultats = motsCles.map(k => chercherMotCle(k, blocs) || { mot: k, poids: 0 });
    f.trouves = resultats.filter(r => r.poids); f.manquants = resultats.filter(r => !r.poids).map(r => r.mot);
    f.nbMotsCles = motsCles.length;
    ATS.noter(f, doc);
    return f;
  };

  // ---------- Note ----------
  /** Barème sur 100. Chaque ligne garde son explication, affichée dans la page. */
  ATS.noter = (f, doc) => {
    const parts = [], conseils = [];
    const arr = Math.round;
    const conseil = (niveau, titre, detail, gain = 0) => conseils.push({ niveau, titre, detail, gain });
    const sec = nom => f.sections.find(s => s.nom === nom);

    // Lecture, 20 points
    const texteP = arr(8 * Math.min(1, f.mots / 100));
    if (f.caracteres < 50) conseil('non', 'Aucun texte lisible', "Le fichier contient sans doute une image du CV. Exporte-le en PDF avec du texte que tu peux sélectionner.", 100);
    else if (texteP < 8) conseil('attention', 'Peu de texte', f.mots + ' mots différents seulement. Développe tes expériences et tes projets.', 8 - texteP);
    const tolere = 4 * doc.pages;
    let ordre = 8;
    if (f.caracteres < 50) ordre = 0;
    else if (doc.colonnes && doc.sauts.lignes > tolere) {
      ordre = doc.sauts.fichier <= tolere ? 5 : 1;
      conseil('attention', 'Colonnes mélangées', doc.sauts.lignes + " sauts d'une colonne à l'autre en lecture ligne par ligne. " + (ordre === 5 ? "L'ordre interne du fichier est bon, donc seuls certains robots se tromperont." : "L'ordre interne du fichier est lui aussi en désordre : une seule colonne serait plus sûre."), 8 - ordre);
    } else conseil('ok', 'Ordre de lecture correct', doc.mode === 'pdf' ? 'Le robot lit ton CV dans le bon ordre.' : "Texte sans mise en page : rien à vérifier de ce côté.");
    let forme = f.caracteres < 50 ? 0 : 4;
    if (f.petit > 0.15) { forme -= 2; conseil('attention', 'Texte très petit', arr(f.petit * 100) + ' % du texte fait moins de 7,5 points.', 2); }
    if (doc.pages > 2) { forme -= 2; conseil('attention', doc.pages + ' pages', "Une page suffit pour un premier emploi ou un stage, deux au maximum ensuite.", 2); }
    parts.push({ nom: 'Lecture', max: 20, pts: texteP + ordre + forme, detail: [['Quantité de texte', texteP, 8], ['Ordre des colonnes', ordre, 8], ['Taille et longueur', forme, 4]] });

    // Coordonnées, 15 points
    const co = [['E-mail', f.email, 5, "Écris-le en toutes lettres, pas dans une image."], ['Téléphone', f.tel, 4, 'Format conseillé : 06 12 34 56 78 ou +33 6 12 34 56 78.'], ['Ville', f.ville, 3, 'Écris « Lyon (69) » dans tes coordonnées : les recruteurs filtrent par lieu.'], ['LinkedIn', f.linkedin, 3, "Écris l'adresse complète, par exemple linkedin.com/in/ton-nom."]];
    parts.push({ nom: 'Coordonnées', max: 15, pts: co.reduce((a, c) => a + (c[1] ? c[2] : 0), 0), detail: co.map(c => [c[0], c[1] ? c[2] : 0, c[2]]) });
    const manque = co.filter(c => !c[1]);
    manque.forEach(c => conseil(c[2] > 3 ? 'non' : 'attention', c[0] + ' introuvable', c[3], c[2]));
    if (!manque.length) conseil('ok', 'Coordonnées complètes', [f.email, f.tel, f.ville].join(' · '));

    // Contenu des sections, 25 points
    const part = { ok: 1, maigre: 0.5, vide: 0.1 };
    const val = s => s ? part[s.etat] : 0;
    const exp = Math.max(val(sec('Expérience')), val(sec('Projets')) * 0.8);
    const se = [['Formation', arr(8 * val(sec('Formation'))), 8], ['Expérience ou projets', arr(10 * exp), 10], ['Compétences', arr(7 * val(sec('Compétences'))), 7]];
    parts.push({ nom: 'Contenu des sections', max: 25, pts: se.reduce((a, s) => a + s[1], 0), detail: se });
    for (const [nom, pts, max] of se) {
      const cles = nom.startsWith('Exp') ? ['Expérience', 'Projets'] : [nom];
      const s = cles.map(sec).filter(Boolean).sort((a, b) => part[b.etat] - part[a.etat])[0];
      if (!s) conseil('non', nom + ' : section introuvable', f.titresInconnus.length ? 'Titre non reconnu : « ' + f.titresInconnus.join(' », « ') + ' ». Utilise « ' + cles[0] + ' ».' : 'Ajoute un titre simple, « ' + cles[0] + ' », puis son contenu.', max - pts);
      else if (s.etat === 'vide') conseil('non', nom + ' : titre sans contenu', "Le robot trouve le titre, mais rien en dessous.", max - pts);
      else if (s.etat === 'maigre') conseil('attention', nom + ' : contenu trop court', nom === 'Compétences' ? 'Liste au moins trois compétences.' : 'Ajoute une date, un lieu et ce que tu as fait.', max - pts);
    }
    if (se.every(s => s[1] === s[2])) conseil('ok', 'Sections clés remplies', f.sections.map(s => s.nom).join(', ') + '.');
    f.sections.filter(s => s.espace).forEach(s => conseil('attention', 'Titre aux lettres espacées', '« ' + s.brut + ' » : beaucoup de robots lisent des lettres séparées. Retire les espaces et règle l\'interlettrage dans ton logiciel.'));
    if (f.titresInconnus.length && se.every(s => s[1] === s[2])) conseil('attention', 'Titre non reconnu', '« ' + f.titresInconnus.join(' », « ') + ' » : ce contenu risque d\'être mal rangé.');

    // Mots-clés, 30 points
    const fond = ['Formation', 'Expérience', 'Projets'].some(k => sec(k)?.etat === 'ok' || sec(k)?.etat === 'maigre');
    if (f.nbMotsCles) {
      const somme = f.trouves.reduce((a, r) => a + r.poids, 0);
      const pts = arr(30 * somme / f.nbMotsCles * (fond ? 1 : 0.5));
      const prouves = f.trouves.filter(r => r.lieu === 'preuve').length;
      parts.push({ nom: "Mots-clés de l'offre", max: 30, pts, detail: [[f.trouves.length + ' trouvés sur ' + f.nbMotsCles + ', dont ' + prouves + ' appuyé' + (prouves > 1 ? 's' : '') + ' par une expérience, un projet ou une formation', pts, 30]] });
      if (f.manquants.length) conseil(f.trouves.length >= f.nbMotsCles / 2 ? 'attention' : 'non', f.manquants.length + ' mot' + (f.manquants.length > 1 ? 's' : '') + '-clé' + (f.manquants.length > 1 ? 's' : '') + ' de l\'offre absent' + (f.manquants.length > 1 ? 's' : ''), 'Ajoute ceux qui sont vrais pour toi : ' + f.manquants.slice(0, 7).join(', ') + (f.manquants.length > 7 ? '…' : '.'), arr(30 * f.manquants.length / f.nbMotsCles));
      else conseil('ok', "Tous les mots-clés de l'offre sont là", '');
      const nus = f.trouves.filter(r => r.lieu === 'liste');
      if (nus.length) conseil('attention', nus.length > 1 ? 'Compétences citées sans preuve' : 'Compétence citée sans preuve', nus.map(r => r.mot).slice(0, 6).join(', ') + ' : cite un projet ou une expérience où tu en as eu besoin.', arr(30 * 0.25 * nus.length / f.nbMotsCles));
      const var_ = f.trouves.filter(r => !r.exact);
      if (var_.length) conseil('attention', 'Mots proches, mais pas identiques', var_.slice(0, 4).map(r => 'l\'offre dit « ' + r.mot + ' », ton CV « ' + r.vu + ' »').join(' ; ') + '. Reprends le terme de l\'offre.', arr(30 * 0.2 * var_.length / f.nbMotsCles));
    }

    // Soin, 10 points
    const soin = f.caracteres < 50 ? 0 : Math.max(0, arr(10 * Math.min(1, f.mots / 80)) - 3 * f.fautes.length);
    parts.push({ nom: 'Orthographe', max: 10, pts: soin, detail: [[f.fautes.length ? f.fautes.length + ' faute' + (f.fautes.length > 1 ? 's' : '') + ' repérée' + (f.fautes.length > 1 ? 's' : '') + ', 3 points chacune' : 'Aucune faute repérée sur les mots importants', soin, 10]] });
    if (f.fautes.length) conseil('non', f.fautes.length > 1 ? f.fautes.length + ' fautes repérées' : 'Une faute repérée', f.fautes.slice(0, 5).map(x => '« ' + x.ecrit + ' » → ' + x.juste).join(' ; '), Math.min(10, 3 * f.fautes.length));

    const muettes = f.langues.filter(l => !l.niveau);
    if (muettes.length) conseil('attention', 'Niveau de langue non lu', muettes.map(l => l.nom).join(', ') + ' : écris le niveau, par exemple « Anglais : B2 ». Une barre dessinée ne contient aucun texte.');

    const max = parts.reduce((a, p) => a + p.max, 0);
    let note = arr(100 * parts.reduce((a, p) => a + p.pts, 0) / max);
    f.plafond = '';
    if (f.caracteres < 50) { note = 0; f.plafond = 'Sans texte lisible, la note est de 0.'; }
    else if (!fond && note > 40) { note = 40; f.plafond = 'Note limitée à 40 : aucune formation, expérience ou projet lisible.'; }
    f.note = note; f.parts = parts;
    const rang = { non: 0, attention: 1, ok: 2 };
    f.conseils = (f.caracteres < 50 ? conseils.slice(0, 1) : conseils).map(c => ({ ...c, gain: f.plafond ? 0 : c.gain })).sort((a, b) => rang[a.niveau] - rang[b.niveau] || b.gain - a.gain);
    f.verdict = f.caracteres < 50 ? "Le robot ne voit aucun texte : ce CV est sans doute une image."
      : note >= 80 ? "Bien lu : le robot retrouve l'essentiel de ton profil."
      : note >= 60 ? 'Lisible, avec quelques points à corriger.'
      : note >= 40 ? 'Le robot passe à côté de plusieurs éléments importants.'
      : "Le robot comprend trop peu de choses à ton CV.";
  };

  // ---------- Surlignage ----------
  ATS.surligner = (s, { metier, motsCles = [] }) => {
    const n = N(s), r = [];
    for (const re of Object.values(RX)) pos(s, re).forEach(p => r.push([...p, 'c']));
    const liste = ATS.listeCompetences(metier), sures = liste.some(c => !c.ambigu && n.search(c.re) >= 0);
    for (const c of liste) pos(n, c.re).forEach(p => { if (!c.ambigu || motAmbiguValable(s, p, c, false, sures)) r.push([...p, 'k']); });
    for (const k of motsCles) pos(n, ATS.reMotCle(k)).forEach(p => r.push([...p, 'k']));
    r.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    const net = [];
    for (const x of r) if (!net.length || x[0] >= net[net.length - 1][1]) net.push(x);
    return net;
  };
})(globalThis);
