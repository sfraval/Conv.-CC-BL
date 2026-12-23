// Petit banc commun : compare, compte, et sort en échec au premier écart total.
export function banc(titre) {
  let ok = 0, ko = 0;
  return {
    v(nom, obtenu, attendu, tol = 0.005) {
      const bon = typeof attendu === "number" ? Math.abs(obtenu - attendu) <= tol : obtenu === attendu;
      if (bon) ok++; else ko++;
      console.log(`${bon ? "[ok]" : "[KO]"} ${nom} : ${typeof obtenu === "number" ? obtenu.toFixed(4) : obtenu} (attendu ${attendu})`);
    },
    fin() { console.log(`\nRÉSULTAT ${titre} : ${ok} conforme(s), ${ko} en échec`); if (ko) process.exit(1); },
  };
}
