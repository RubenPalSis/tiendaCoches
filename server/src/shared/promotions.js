// Códigos promocionales privados, normalizados y calculados siempre en céntimos.
export const normalizePromoCode = (code) => typeof code === 'string' ? code.trim().toUpperCase() : '';
export const validPromoCode = (code) => /^[A-Z0-9][A-Z0-9_-]{1,39}$/.test(code);

export function validatePromotion(input) {
  const code = normalizePromoCode(input?.code);
  const percent = Number(input?.percent);
  const mode = input?.mode;
  const categories = Array.isArray(input?.categories) ? [...new Set(input.categories)] : [];
  if (!validPromoCode(code)) return { ok: false, message: 'Usa de 2 a 40 letras, números, guiones o guiones bajos.' };
  if (!Number.isInteger(percent) || percent < 1 || percent > 100) return { ok: false, message: 'El descuento debe estar entre 1 y 100 %.' };
  if (!['all', 'include', 'exclude'].includes(mode)) return { ok: false, message: 'Elige dónde se aplica el descuento.' };
  if (mode !== 'all' && (!categories.length || categories.length > 100 || categories.some(c => typeof c !== 'string' || !c || c.length > 80))) {
    return { ok: false, message: 'Selecciona al menos una categoría válida.' };
  }
  return { ok: true, promotion: { code, percent, mode, categories: mode === 'all' ? [] : categories, active: input.active === true } };
}

export const eligibleForPromotion = (item, p) => p.mode === 'all' || (p.mode === 'include'
  ? p.categories.includes(item.categoryId) : !p.categories.includes(item.categoryId));

// Se redondea una vez por unidad, para coincidir exactamente con cantidad × precio de Stripe.
export function calculatePromotion(promotions, code, items) {
  const requested = normalizePromoCode(code);
  if (!validPromoCode(requested)) return { ok: false, message: 'Código promocional no válido.' };
  const matches = (Array.isArray(promotions) ? promotions : []).filter(p => normalizePromoCode(p?.code) === requested);
  const result = matches.length === 1 ? validatePromotion(matches[0]) : null;
  if (!result?.ok || !result.promotion.active) return { ok: false, message: 'Código promocional no válido o desactivado.' };
  const p = result.promotion;
  const lines = items.map(it => ({ ...it, discountPerUnit: eligibleForPromotion(it, p) ? Math.round(it.unitPrice * p.percent / 100) : 0 }));
  const discount = lines.reduce((sum, it) => sum + it.discountPerUnit * it.quantity, 0);
  if (discount <= 0) return { ok: false, message: 'Este código no se aplica a los productos de tu carrito.' };
  return { ok: true, code: p.code, percent: p.percent, discount, items: lines };
}
