// Shared server code: settings, rules, products and the PUBLIC store payload.
// PRIVACY RULE: the public payload NEVER contains stock numbers. A product is either present (in stock) or absent (sold out / switched off).
// Browsers only ever learn two things about quantity: (1) an optional `low` (1-3) when the owner turned on "Only N left", (2) a relative display rank `r`
// so that perfumes with more pieces are listed first. Real quantities exist only on the server and in the password-protected dashboard.
const DEFAULT_FEE = 3;
export async function getSetting(env, k) { if (env._settings) return k in env._settings ? env._settings[k] : null; const r = await env.DB.prepare('SELECT v FROM settings WHERE k=?').bind(k).first(); return r ? r.v : null; }
export async function deliveryCfg(env) {
  const num = async (k, d, lo, hi) => { const v = parseFloat(await getSetting(env, k)); return isFinite(v) && v >= lo && v <= hi ? Math.round(v * 100) / 100 : d; };
  return { amman: await num('delivery_fee', 3, 1, 50), out: await num('delivery_fee_out', 5, 1, 50), multi: await num('delivery_fee_multi', 3, 1, 50), multiMin: Math.round(await num('delivery_multi_min', 2, 2, 10)) };
}
// ---- packages: ready-made sets of 3 perfumes (the price comes from the normal promotions engine, so "any 3 Selective for 50 JOD" applies by itself) ----
export const DEFAULT_PACKAGES = [ // only perfumes with plenty in stock (checked against the dashboard); the owner edits this list in the Packages tab
  { id: 'warm-men', name: 'Cozy Winter · Men', nameAr: 'الشتاء الدافي — رجالي', blurb: 'Vanilla, amber, cinnamon and caramel.', blurbAr: 'فانيلا وعنبر وقرفة وكراميل.', tag: 'him', items: ['33', '29', '35'], active: true },
  { id: 'honey-woods', name: 'Honey & Woods · Men', nameAr: 'عسل وخشب — رجالي', blurb: 'Honey, vanilla and woods, with a fresh patchouli twist.', blurbAr: 'عسل وفانيلا وخشب، مع لمسة باتشولي منعشة.', tag: 'him', items: ['28', '27', '46'], active: true },
  { id: 'vanilla-coffee', name: 'Vanilla & Coffee · Women', nameAr: 'فانيلا وقهوة — نسائي', blurb: 'Coffee, vanilla, cherry and amber.', blurbAr: 'قهوة وفانيلا وكرز وعنبر.', tag: 'her', items: ['73', '76', '52'], active: true },
  { id: 'sweet-floral', name: 'Sweet & Floral · Women', nameAr: 'حلو وزهري — نسائي', blurb: 'Cacao, vanilla, lavender and white florals.', blurbAr: 'كاكاو وفانيلا ولافندر وأزهار بيضاء.', tag: 'her', items: ['53', '75', '51'], active: true },
  { id: 'for-two', name: 'For Two', nameAr: 'لثنائي', blurb: 'Two for her, one for him.', blurbAr: 'عطران لها وعطر له.', tag: 'mixed', items: ['63', '57', '28'], active: true }
];
export async function packagesCfg(env) { // saved from the dashboard; the list above is what a fresh store starts with
  const raw = await getSetting(env, 'packages_json'); if (raw) { try { const a = JSON.parse(raw); if (Array.isArray(a)) return a; } catch { /* fall through */ } }
  return DEFAULT_PACKAGES;
}
export async function fee(env) { const v = parseFloat(await getSetting(env, 'delivery_fee')); return isFinite(v) && v >= 1 && v <= 50 ? Math.round(v * 100) / 100 : DEFAULT_FEE; }
export async function loadRules(env) {
  return (await env.DB.prepare('SELECT id,data,uses FROM rules ORDER BY pos,id').all()).results.map(r => ({ ...JSON.parse(r.data), id: r.id, _uses: r.uses }));
}
export const usesMap = rules => Object.fromEntries(rules.map(r => [r.id, r._uses || 0]));
export const publicRule = r => { const { _uses, ...x } = r; return x; };
// real quantities: used by the order check and the admin dashboard only, never sent to the storefront
export async function loadProductsReal(env, { all = false } = {}) {
  const rows = (await env.DB.prepare('SELECT id,data,price,was,stock,hidden,pos FROM products ORDER BY pos,id').all()).results;
  const out = {};
  for (const r of rows) { if (!all && (r.hidden || r.stock <= 0)) continue; out[r.id] = { ...JSON.parse(r.data), id: r.id, price: r.price, was: r.was, stock: r.stock, hidden: !!r.hidden }; }
  return out;
}
// kind 'greet' = the New Year welcome image (with the promo code under it); anything else = the older "current offers" pop-up
export async function popupCfg(env) { const on = await getSetting(env, 'popup_on'), end = await getSetting(env, 'popup_end'), kind = await getSetting(env, 'popup_kind'); return { on: on !== '0', end: /^\d{4}-\d{2}-\d{2}$/.test(end || '') ? end : '2026-12-31', ...(kind ? { kind } : {}) }; }
export async function storePayload(env0) {
  // all settings in one query instead of one query each: this runs for every page load that is not cached
  const all = Object.fromEntries((await env0.DB.prepare('SELECT k,v FROM settings').all()).results.map(r => [r.k, r.v])), env = { DB: env0.DB, _settings: all };
  const rows = (await env.DB.prepare('SELECT id,data,price,was,stock,hidden,pos FROM products ORDER BY pos,id').all()).results;
  const hints = (await getSetting(env, 'show_low_stock')) === '1';
  const live = rows.filter(r => !r.hidden && r.stock > 0);
  // display order: plenty in stock first (more pieces = earlier); the last few pieces (1-4) always at the end
  const score = r => (r.stock >= 5 ? r.stock : r.stock - 100);
  const ordered = [...live].sort((a, b) => score(b) - score(a) || a.pos - b.pos);
  const products = {};
  ordered.forEach((r, i) => { const p = { ...JSON.parse(r.data), id: r.id, price: r.price, was: r.was, r: i }; if (hints && r.stock <= 3) p.low = r.stock; products[r.id] = p; });
  // coupon codes are secrets: only automatic (code-less) active offers are public; a code is checked on the server (GET /api/coupon)
  const rules = await loadRules(env), pub = rules.filter(r => r.active && !r.code);
  const popup = await popupCfg(env); // the welcome image may announce ONE code (setting popup_code), and only while that code really works
  if (popup.kind === 'greet') { const c = await getSetting(env, 'popup_code'), today = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10); if (c && rules.some(r => r.active && r.code === c && (!r.start || r.start <= today) && (!r.end || today <= r.end) && (!r.maxUses || (r._uses || 0) < r.maxUses))) popup.code = c; }
  const packages = (await packagesCfg(env)).filter(pk => pk.active && Array.isArray(pk.items) && pk.items.length && pk.items.every(id => products[id])); // a set disappears while one of its perfumes is sold out
  return { ok: true, products, packages, rules: pub.map(publicRule), uses: usesMap(pub), deliveryFee: await fee(env), delivery: await deliveryCfg(env), lowStock: hints, paused: (await getSetting(env, 'orders_paused')) === '1', wa: (await getSetting(env, 'wa_number')) || '', annEn: (await getSetting(env, 'ann_en')) || '', annAr: (await getSetting(env, 'ann_ar')) || '', popup };
}
