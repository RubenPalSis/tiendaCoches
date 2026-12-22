import { db } from '../lib/firebase.js';
import { getSettings } from '../lib/settings.js';
import { PublicError, rateLimit, clientIp } from '../lib/http.js';
import { validateCartItems } from '../shared/validation.js';
import { calculatePromotion, normalizePromoCode, validPromoCode } from '../shared/promotions.js';
import { LIMITS } from '../shared/constants.js';

// No se publican los códigos ni la lista de promociones. La consulta sólo devuelve el descuento
// del código introducido, sin reservar stock ni crear pedidos ni sesiones de pago.
export async function quotePromotion(req) {
  rateLimit(`promotion:${clientIp(req)}`, { limit: 20, windowMs: 10 * 60_000 });
  const code = normalizePromoCode(req.body?.code);
  if (!validPromoCode(code)) throw new PublicError(422, 'invalid_promotion', 'Código promocional no válido.');
  const settings = await getSettings('checkout', { fresh: true });
  if (!settings.enabled) throw new PublicError(503, 'store_closed', settings.closedMessage);
  const cart = validateCartItems(req.body?.items, { maxLines: LIMITS.maxLines, maxQtyPerLine: settings.maxQtyPerLine });
  if (!cart.ok) throw new PublicError(422, 'invalid_cart', cart.message);
  const docs = await db.getAll(...cart.items.map(it => db.collection('products').doc(it.id)));
  const items = docs.map((doc, i) => {
    const p = doc.data(), it = cart.items[i];
    if (!doc.exists || !p.active || p.stock < it.qty) throw new PublicError(409, 'promotion_cart_changed', 'El carrito ha cambiado. Recarga la página y vuelve a intentarlo.');
    return { productId: it.id, categoryId: p.categoryId || '', unitPrice: p.price, quantity: it.qty };
  });
  const result = calculatePromotion(settings.promotions, code, items);
  if (!result.ok) throw new PublicError(422, 'invalid_promotion', result.message);
  return { code: result.code, percent: result.percent, discount: result.discount,
    subtotal: items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0) };
}
