/* Comparaison du CV avec un profil LinkedIn exporté en PDF ou collé. */
(root => {
  const ATS = root.ATS = root.ATS || {};
  const N = ATS.normaliser;

  const suiteDuNom = (doc, f, max) => {
    const flux = doc.flux.find(x => x.includes(f.ligneNom));
    if (!flux) return [];
    const i = flux.indexOf(f.ligneNom);
    return flux.slice(i + 1, i + 1 + max);
  };

  /** Un titre de profil construit avec les mots du CV, 220 caractères au plus. */
  ATS.proposerTitre = (doc, f) => {
    const lignes = suiteDuNom(doc, f, 5).filter(l => !l.titre && !/[@]|\d{2}[ .]\d{2}|\.com|\(\d{2}\)/.test(l.t)).map(l => l.t.trim());
    const but = lignes.find(t => /recherche|stage|alternance|disponible/.test(N(t)) && t.length < 90) || '';
    const statut = lignes.find(t => t !== but && t.length < 90) || '';
    const cites = f.competences.map(c => c.nom);
    const vises = f.trouves.map(r => cites.find(c => N(c) === N(r.mot))).filter(Boolean);
    const trois = [...new Set([...vises, ...cites])].filter(c => c !== 'Permis B').slice(0, 3).join(' · ');
    const complet = [statut, trois, but].filter(Boolean).join(' | ');
    return complet.length <= 220 ? complet : [statut, trois].filter(Boolean).join(' | ').slice(0, 220);
  };

  ATS.comparerLinkedin = (cv, docLi, opts) => {
    const li = ATS.analyser(docLi, { ...opts, metier: cv.metier });
    const a = cv.competences.map(c => c.nom), b = li.competences.map(c => c.nom);
    const r = { communes: a.filter(c => b.includes(c)), cvSeul: a.filter(c => !b.includes(c)), liSeul: b.filter(c => !a.includes(c)), conseils: [] };
    const dit = (niveau, titre, detail = '') => r.conseils.push({ niveau, titre, detail });
    const a_ = nom => li.sections.some(s => s.nom === nom && s.etat !== 'vide');
    let note = 0;

    const titre = [];
    for (const l of suiteDuNom(docLi, li, 3)) {
      if (l.titre || /\b(france|belgique|suisse|canada|ile-de-france)\b|region de/.test(N(l.t))) break;
      titre.push(l.t.trim());
      if (docLi.mode !== 'pdf' || titre.length === 2) break;
    }
    r.titre = titre.join(' ');

    const slug = li.linkedin.split('/in/')[1] || '';
    if (!slug) dit('attention', 'URL du profil non trouvée', "Elle apparaît sous « Coordonnées » dans l'export PDF.");
    else if (/-[0-9a-f]{6,}$/i.test(slug) || slug.replace(/\D/g, '').length >= 4) dit('non', 'URL non personnalisée', 'linkedin.com/in/' + slug + " : dans LinkedIn, « Modifier le profil public et l'URL » te donne une adresse plus propre.");
    else { note += 15; dit('ok', 'URL personnalisée', 'linkedin.com/in/' + slug); }

    if (!r.titre) dit('non', 'Titre introuvable', 'Le titre sous ton nom est le premier texte lu par les recruteurs.');
    else {
      note += 10;
      const cible = ATS.surligner(r.titre, { metier: cv.metier, motsCles: opts.motsCles }).some(x => x[2] === 'k');
      if (cible) { note += 10; dit('ok', 'Titre avec mots-clés', '« ' + r.titre + ' »'); }
      else dit('attention', 'Titre sans mot-clé', '« ' + r.titre + ' » : ajoute ton domaine et deux ou trois compétences.');
    }
    for (const [nom, pts, ok, non, aide] of [
      ['Profil', 15, 'Section « Infos » remplie', 'Section « Infos » vide', 'Présente en quelques phrases ton profil et ce que tu cherches.'],
      ['Expérience', 10, 'Expérience renseignée', 'Aucune expérience', 'Ajoute tes stages, jobs, projets ou engagements.'],
      ['Formation', 10, 'Formation renseignée', 'Formation absente', 'Ajoute ton école et tes dates.']
    ]) { if (a_(nom)) { note += pts; dit('ok', ok); } else dit('non', non, aide); }

    note += Math.round(15 * Math.min(1, b.length / 5));
    dit(b.length >= 5 ? 'ok' : 'attention', b.length + ' compétence' + (b.length > 1 ? 's' : '') + ' repérée' + (b.length > 1 ? 's' : ''), b.length ? b.join(', ') + (b.length < 5 ? ". L'export PDF ne montre que tes trois compétences principales." : '') : 'Remplis la section Compétences.');
    if (li.langues.length) { note += 5; dit('ok', 'Langues renseignées', li.langues.map(l => l.nom).join(', ')); }
    else dit('attention', 'Langues absentes', "Ajoute au moins ton niveau d'anglais.");
    const part = a.length ? r.communes.length / a.length : 1;
    note += Math.round(10 * Math.min(1, part / 0.6));
    dit(part >= 0.6 ? 'ok' : 'attention', Math.round(part * 100) + ' % des compétences de ton CV sont sur ton profil');
    const net = s => N(s).replace(/[^a-z]/g, ''), x = net(cv.nom), y = net(li.nom);
    if (x && y && !x.includes(y) && !y.includes(x)) dit('attention', 'Nom différent', 'CV : « ' + cv.nom + ' ». LinkedIn : « ' + li.nom + ' ».');

    const rang = { non: 0, attention: 1, ok: 2 };
    r.conseils.sort((p, q) => rang[p.niveau] - rang[q.niveau]);
    r.note = Math.min(100, note);
    r.verdict = r.note >= 75 ? 'Profil complet et cohérent avec ton CV.' : r.note >= 50 ? 'Profil correct, avec quelques éléments à compléter.' : 'Profil incomplet.';
    const n = N(docLi.brut);
    r.ajouter = [...new Set([...r.cvSeul, ...cv.trouves.map(t => t.mot).filter(k => n.search(ATS.reMotCle(k)) < 0 && !b.some(c => N(c) === N(k)))])].filter((c, i, l) => l.findIndex(z => N(z) === N(c)) === i);
    return r;
  };
})(globalThis);
