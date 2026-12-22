/* Outils de texte communs. Aucun accès à la page : testable avec Node. */
(root => {
  const ATS = root.ATS = root.ATS || {};

  /** Minuscules sans accents, caractère par caractère : la longueur ne change pas,
   *  donc une position dans le résultat vaut aussi dans le texte d'origine. */
  ATS.normaliser = s => Array.from(String(s), c => {
    if (c === '’') return "'";
    if (c.length > 1) return c;
    const d = c.normalize('NFD')[0].toLowerCase();
    return d.length === 1 ? d : c;
  }).join('');

  ATS.echapperRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Limites de mot qui respectent « C++ » et « C# »
  ATS.AVANT = '(?<![a-z0-9+#])';
  ATS.APRES = "(?![a-z0-9+#])";

  /** Toutes les positions [début, fin] d'une expression globale. */
  ATS.positions = (texte, re) => {
    const r = [];
    for (const m of texte.matchAll(re)) if (m[0].length) r.push([m.index, m.index + m[0].length]);
    return r;
  };

  /** « F O R M A T I O N » → « FORMATION ». Rend null si le texte n'est pas espacé. */
  ATS.resserrer = s => {
    const mots = s.trim().split(/\s+/);
    if (mots.length < 4 || mots.filter(m => m.length === 1).length < mots.length * 0.85) return null;
    return mots.join('');
  };

  /** Distance d'édition où une inversion de deux lettres compte pour une seule faute. */
  ATS.distance = (a, b) => {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      const cout = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cout);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  };
})(globalThis);
