import { html, raw } from '../../shared/escape.js';
import { validatePromotion } from '../../shared/promotions.js';
import { qs, qsa, on, setLoading } from '../../core/dom.js';
import { toast, errorBox, confirmDialog } from '../ui.js';
import { getSettingsDoc, listCategories } from '../data.js';

const empty = () => ({ code: '', percent: 15, mode: 'all', categories: [], active: true });
const modes = { all: 'Todos los productos', include: 'Solo las categorías elegidas', exclude: 'Todas excepto las elegidas' };
const normalized = p => { const r = validatePromotion(p); return r.ok ? r.promotion : null; };

export async function renderPromotions(out, { firebase }) {
  const { db, fs } = firebase;
  const [settings, categories] = await Promise.all([getSettingsDoc('checkout'), listCategories({ fresh: true })]);
  let promotions = (Array.isArray(settings?.promotions) ? settings.promotions : []).map(normalized).filter(Boolean);
  let editing = null;
  const ref = fs.doc(db, 'settings', 'checkout');
  const names = new Map(categories.map(c => [c.id, c.name]));
  const scopeText = p => p.mode === 'all' ? 'Toda la tienda' : `${p.mode === 'include' ? 'Solo' : 'Excepto'}: ${p.categories.map(id => names.get(id) || 'Categoría eliminada').join(', ')}`;
  const update = async (change) => {
    await fs.runTransaction(db, async tx => {
      const snap = await tx.get(ref);
      const current = Array.isArray(snap.data()?.promotions) ? snap.data().promotions : [];
      const next = change(current);
      tx.set(ref, { promotions: next }, { merge: true });
    });
    const fresh = await getSettingsDoc('checkout');
    promotions = (Array.isArray(fresh?.promotions) ? fresh.promotions : []).map(normalized).filter(Boolean);
  };
  function draw() {
    const p = editing || empty();
    const extra = p.categories.filter(id => !names.has(id)).map(id => ({ id, name: 'Categoría eliminada' }));
    out.innerHTML = html`<div class="form-stack">
      <section class="box form-stack"><h2 class="box__title">${editing ? `Editar ${p.code}` : 'Crear código promocional'}</h2>
      <p class="hint" style="margin:0">Descuento sobre el precio de los productos, no sobre los gastos de envío. El comprador introduce un único código antes de pagar.</p>
      <form id="promotion-editor" class="form-stack">
        <div class="inline-fields"><div class="field"><label class="field__label" for="promo-name">Código</label><input class="input" id="promo-name" name="code" required maxlength="40" value="${p.code}" placeholder="Ej. ALERONES15" autocapitalize="characters" spellcheck="false"><span class="field__hint">Letras, números, guiones y guiones bajos.</span></div>
        <div class="field"><label class="field__label" for="promo-percent">Descuento (%)</label><input class="input" type="number" id="promo-percent" name="percent" required min="1" max="100" step="1" value="${p.percent}"></div></div>
        <fieldset class="promo-scope"><legend class="field__label">¿Dónde se aplica?</legend>${Object.entries(modes).map(([v,label])=>raw(html`<label class="checkbox"><input type="radio" name="mode" value="${v}"${p.mode === v ? raw(' checked') : ''}> ${label}</label>`))}</fieldset>
        <div id="promotion-categories" class="form-stack"${p.mode === 'all' ? raw(' hidden') : ''}><p class="hint" id="promo-category-hint" style="margin:0"></p>
          <div class="promo-categories">${[...categories, ...extra].map(c=>raw(html`<label class="checkbox promo-category"><input type="checkbox" name="categories" value="${c.id}"${p.categories.includes(c.id) ? raw(' checked') : ''}> ${c.name}</label>`))}</div></div>
        <label class="switch">Código activo <input type="checkbox" name="active"${p.active ? raw(' checked') : ''}></label>
        <div class="promo-admin-actions"><button class="btn btn--primary" type="submit">${editing ? 'Guardar cambios' : 'Crear código'}</button>${editing ? raw('<button class="btn" type="button" data-cancel>Cancelar</button>') : ''}</div>
        <p id="promotion-error" class="hint" role="alert" hidden></p>
      </form></section>
      <section class="box form-stack"><h2 class="box__title">Códigos creados (${promotions.length})</h2>
      ${promotions.length ? promotions.map(p=>raw(html`<article class="promo-admin-card"><div><strong class="promo-code-label">${p.code}</strong> <span class="promo-badge">${p.active ? 'Activo' : 'Desactivado'}</span><p style="margin:6px 0 0">${p.percent} % de descuento</p><p class="hint" style="margin:4px 0 0">${scopeText(p)}</p></div><div class="promo-admin-actions"><button class="btn btn--sm" type="button" data-edit="${p.code}">Editar</button><button class="btn btn--sm" type="button" data-toggle="${p.code}">${p.active ? 'Desactivar' : 'Activar'}</button><button class="btn btn--sm" type="button" data-delete="${p.code}">Eliminar</button></div></article>`)) : raw('<p class="hint" style="margin:0">Aún no tienes ningún código. Crea el primero arriba.</p>')}
      </section></div>`;
    const form = qs('#promotion-editor', out);
    function updateMode() {
      const mode = new FormData(form).get('mode');
      qs('#promotion-categories', out).hidden = mode === 'all';
      qs('#promo-category-hint', out).textContent = mode === 'exclude' ? 'Marca las categorías que NO tendrán descuento.' : 'Marca las categorías que recibirán el descuento.';
    }
    updateMode();
    form.addEventListener('change', e => { if (e.target.name === 'mode') updateMode(); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const d = new FormData(form);
      const valid = validatePromotion({ code: d.get('code'), percent: d.get('percent'), mode: d.get('mode'), categories: d.getAll('categories'), active: d.has('active') });
      const err = qs('#promotion-error', out);
      const fail = message => { err.hidden = false; err.textContent = message; };
      if (!valid.ok) return fail(valid.message);
      const next = valid.promotion, original = editing?.code;
      // Al crear/renombrar no sobrescribimos otros códigos; las transacciones protegen cambios concurrentes.
      const btn = qs('button[type="submit"]', form); setLoading(btn, true);
      try {
        await update(current => {
          if (current.some(c => c.code === next.code && c.code !== original)) throw new Error('Ya existe un código con ese nombre.');
          if (original && !current.some(c => c.code === original)) throw new Error('Este código ya se ha eliminado. Recarga el apartado.');
          if (!original && current.length >= 100) throw new Error('Máximo de 100 códigos. Elimina alguno antiguo.');
          return original ? current.map(c => c.code === original ? next : c) : [...current, next];
        });
        editing = null; toast('Código guardado.', { type: 'success' }); draw();
      } catch (e) { fail(e.message); } finally { setLoading(btn, false); }
    });
  }
  on(out, 'click', '[data-cancel]', () => { editing = null; draw(); });
  on(out, 'click', '[data-edit]', (e,b) => { editing = promotions.find(p => p.code === b.dataset.edit); draw(); qs('#promo-name', out)?.focus(); });
  on(out, 'click', '[data-toggle]', async (e,b) => {
    const code = b.dataset.toggle, selected = promotions.find(p => p.code === code);
    if (!selected) return;
    setLoading(b, true);
    try { await update(current => current.map(c => c.code === code ? { ...c, active: !selected.active } : c)); editing = null; draw(); toast('Estado actualizado.', { type: 'success' }); }
    catch (err) { toast(err.message, { type: 'error' }); } finally { setLoading(b, false); }
  });
  on(out, 'click', '[data-delete]', async (e,b) => {
    const code = b.dataset.delete;
    if (!await confirmDialog('Eliminar código', `¿Eliminar ${code}? Dejará de ser válido para nuevas compras.`, { confirm: 'Eliminar', danger: true })) return;
    setLoading(b, true);
    try { await update(current => current.filter(c => c.code !== code)); editing = null; draw(); toast('Código eliminado.', { type: 'success' }); }
    catch (err) { toast(err.message, { type: 'error' }); } finally { setLoading(b, false); }
  });
  draw();
}
