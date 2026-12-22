/* Du fichier au texte : lecture des PDF, des .docx et du texte collé,
 * repérage des colonnes et ordre de lecture.
 *
 * Un document lu a cette forme :
 *   mode     'pdf' ou 'texte'
 *   morceaux [{s, x, y, w, h, p}]   bouts de texte avec leur position (y vers le haut)
 *   lignes   [{t, p, saut}]         lecture ligne par ligne, d'un bord à l'autre
 *   flux     [[{t, h, p, titre?}]]  lecture colonne par colonne
 *   brut     texte dans l'ordre du fichier
 *   sauts    nombre de passages d'une colonne à l'autre : {lignes, fichier}
 */
(root => {
  const ATS = root.ATS = root.ATS || {};
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const MAMMOTH = 'https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js';

  const lettres = s => (s.match(/[a-zà-ÿ]/gi) || []).length;
  // Dates seules et puces ne forment pas une vraie colonne
  const estAccessoire = s => lettres(s) < 2 || (/\d{4}/.test(s) && s.trim().length <= 30);

  /** Position x du couloir vide entre deux colonnes, ou null. */
  ATS.trouverCouloir = (morceaux, largeur) => {
    if (morceaux.length < 10) return null;
    const total = morceaux.reduce((a, m) => a + lettres(m.s), 0);
    const pas = largeur / 200;
    let mieux = null, suite = null;
    const finir = () => { if (suite && (!mieux || suite.note > mieux.note)) mieux = suite; suite = null; };
    for (let g = largeur * 0.15; g <= largeur * 0.85; g += pas) {
      const croise = morceaux.filter(m => m.x < g - 1 && m.x + m.w > g + 1);
      const gauche = morceaux.filter(m => m.x + m.w <= g + 1), droite = morceaux.filter(m => m.x >= g - 1);
      const valable = [gauche, droite].every(cote => {
        const hauteurs = new Set(cote.map(m => m.p + ':' + Math.round(m.y / 4)));
        const utiles = cote.filter(m => !estAccessoire(m.s));
        return hauteurs.size >= 4 && utiles.length >= cote.length * 0.4 && utiles.reduce((a, m) => a + lettres(m.s), 0) >= total * 0.1;
      }) && croise.length <= Math.max(3, morceaux.length * 0.1);
      if (!valable) { finir(); continue; }
      if (suite && suite.croise !== croise.length) finir();
      if (!suite) suite = { debut: g, croise: croise.length };
      suite.x = (suite.debut + g) / 2;
      suite.note = (g - suite.debut) / largeur - croise.length * 0.02;
    }
    finir();
    return mieux ? mieux.x : null;
  };

  const coller = segs => segs.reduce((t, s, i) => t + (i ? ' ' : '') + s.t.trim(), '');

  /** Assemble un document à partir de morceaux positionnés. */
  ATS.assembler = (morceaux, largeur) => {
    const lignes = [], flux = [[], []], parPage = {};
    const sauts = { lignes: 0, fichier: 0 };
    let colonnes = false;
    morceaux.forEach(m => (parPage[m.p] ??= []).push(m));

    for (const p of Object.keys(parPage).sort((a, b) => a - b)) {
      const page = parPage[p], g = ATS.trouverCouloir(page, largeur);
      const col = m => g === null ? 1 : m.x + m.w <= g + 1 ? 0 : m.x >= g - 1 ? 1 : 2;
      page.forEach(m => { m.col = col(m); });
      if (g !== null) colonnes = true;

      // Ordre du fichier : combien de fois change-t-on de colonne ?
      let avant = null;
      for (const m of page) { if (m.col === 2) continue; if (avant !== null && m.col !== avant) sauts.fichier++; avant = m.col; }

      // Regroupement par hauteur
      const rangs = [];
      for (const m of [...page].sort((a, b) => b.y - a.y || a.x - b.x)) {
        const r = rangs[rangs.length - 1];
        if (r && Math.abs(m.y - r.y) <= Math.max(1.5, Math.min(m.h, r.h) * 0.45)) r.m.push(m);
        else rangs.push({ y: m.y, h: m.h, m: [m] });
      }
      avant = null;
      for (const r of rangs) {
        r.m.sort((a, b) => a.x - b.x);
        const segs = [];
        r.m.forEach((m, i) => {
          const s = segs[segs.length - 1], pr = r.m[i - 1];
          const ecart = pr ? m.x - (pr.x + pr.w) : 0;
          if (s && m.col === pr.col && ecart < Math.max(m.h, pr.h) * 1.6) {
            s.t += (ecart > pr.h * 0.15 && !/\s$/.test(s.t) && !/^\s/.test(m.s) ? ' ' : '') + m.s;
            s.h = Math.max(s.h, m.h); s.m.push(m);
          } else segs.push({ t: m.s, h: m.h, col: m.col, p: +p, m: [m] });
        });
        let saut = false;
        for (const s of segs) {
          if (s.col === 2) continue;
          if (avant !== null && s.col !== avant) { saut = true; sauts.lignes++; }
          avant = s.col;
        }
        lignes.push({ t: segs.map(s => s.t.trim()).join('     '), p: +p, saut });

        // Chaque colonne garde sa propre suite ; un titre reste seul sur sa ligne
        for (const c of [0, 1]) {
          const miens = segs.filter(s => (s.col === 2 ? 1 : s.col) === c);
          let groupe = [];
          const vider = () => { if (groupe.length) flux[c].push({ t: coller(groupe), h: Math.max(...groupe.map(s => s.h)), p: +p, m: groupe.flatMap(s => s.m) }); groupe = []; };
          for (const s of miens) { if (ATS.lireTitre && ATS.lireTitre(s.t)) { vider(); groupe = [s]; vider(); } else groupe.push(s); }
          vider();
        }
      }
    }
    return { lignes, flux: flux.filter(f => f.length), sauts, colonnes };
  };

  const enBrut = morceaux => morceaux.reduce((t, m, i) => {
    const s = morceaux[i + 1];
    if (!s) return t + m.s;
    if (m.eol || s.p !== m.p || Math.abs(s.y - m.y) > m.h * 0.5) return t + m.s + '\n';
    return t + m.s + (!/\s$/.test(m.s) && !/^\s/.test(s.s) && s.x - (m.x + m.w) > m.h * 0.15 ? ' ' : '');
  }, '');

  ATS.depuisMorceaux = (morceaux, largeur, plus = {}) => ({
    mode: 'pdf', morceaux, brut: enBrut(morceaux), pages: 1, ...ATS.assembler(morceaux, largeur), ...plus
  });

  ATS.depuisTexte = texte => {
    const ls = texte.replace(/\r/g, '').split('\n');
    return {
      mode: 'texte', morceaux: [], brut: texte, pages: 1, colonnes: false, sauts: { lignes: 0, fichier: 0 },
      lignes: ls.map(t => ({ t, p: 1, saut: false })),
      flux: [ls.map(t => ({ t: t.trim(), h: 0, p: 1, m: [] })).filter(l => l.t)]
    };
  };

  ATS.depuisPdf = async fichier => {
    if (!root.pdfjsLib) throw new Error('lib');
    root.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
    const pdf = await root.pdfjsLib.getDocument({ data: await fichier.arrayBuffer() }).promise;
    const morceaux = [];
    let page1, vue;
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      if (p === 1) { page1 = page; vue = page.getViewport({ scale: 1 }); }
      for (const it of (await page.getTextContent()).items) {
        if (!('str' in it)) continue;
        if (!it.str.trim()) { if (it.hasEOL && morceaux.length) morceaux[morceaux.length - 1].eol = true; continue; }
        const t = it.transform;
        morceaux.push({ s: it.str, x: t[4], y: t[5], w: it.width, h: Math.hypot(t[2], t[3]) || 10, p, eol: it.hasEOL });
      }
    }
    return ATS.depuisMorceaux(morceaux, vue.width, { pages: pdf.numPages, page: page1, vue, nom: fichier.name });
  };

  const chargerMammoth = () => root.mammoth ? Promise.resolve() : new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = MAMMOTH; s.onload = ok; s.onerror = () => ko(new Error('lecteur Word indisponible'));
    document.head.appendChild(s);
  });
  ATS.depuisWord = async fichier => {
    await chargerMammoth();
    const r = await root.mammoth.extractRawText({ arrayBuffer: await fichier.arrayBuffer() });
    return { ...ATS.depuisTexte(r.value.replace(/\n{3,}/g, '\n\n')), nom: fichier.name, word: true };
  };
})(globalThis);
