// Nombre saisi : virgule ou point, espaces de milliers acceptés ; vide ou illisible = 0.
export const n = (v) => {
  if (v === "" || v === null || v === undefined) return 0;
  const x = parseFloat(String(v).replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(x) ? x : 0;
};
