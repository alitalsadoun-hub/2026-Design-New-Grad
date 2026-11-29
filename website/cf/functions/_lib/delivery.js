/* SCENTRO delivery fee - ONE rule, used by the storefront (live totals) and by the server (the price that is actually charged).
 *   Amman                      -> amman      (default 3 JOD)   - always, whatever is in the order
 *   Outside Amman              -> out        (default 5 JOD)
 *   Outside Amman, 2+ perfumes -> multi      (default 3 JOD)   - perfumes = Niche + Selective pieces; body mist and room spray do NOT count
 * A free-delivery promotion (Promotions tab) can still waive the fee on top of this. */
(function (root) {
  const DEFAULT = { amman: 3, out: 5, multi: 3, multiMin: 2 };
  const norm = c => ({ ...DEFAULT, ...(c || {}) });
  const perfumes = (cart, products) => Object.entries(cart || {}).reduce((a, [id, q]) => { const p = products[id]; return a + (p && (p.collection === 'niche' || p.collection === 'selective') ? Math.max(0, +q || 0) : 0); }, 0);
  const fee = (cfg, isAmman, nPerfumes) => { cfg = norm(cfg); return isAmman ? cfg.amman : (nPerfumes >= cfg.multiMin ? cfg.multi : cfg.out); };
  const api = { fee, perfumes, norm, DEFAULT };
  if (typeof module !== 'undefined') module.exports = api; else root.Delivery = api;
})(typeof window !== 'undefined' ? window : globalThis);
