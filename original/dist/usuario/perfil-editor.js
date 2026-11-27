import { styles, occasions } from '../data.js';
const controllers = new WeakMap();
const snapshot = form => JSON.stringify([...new FormData(form)]);
export const profileHasChanges = form => !!form && !!controllers.get(form) && snapshot(form) !== controllers.get(form).saved;
export function finishProfileEdit(form) { const c = controllers.get(form); if (c) { c.saved = snapshot(form); c.dialog?.close(); } }
export function profileExternalChange(form) { const notice = form?.querySelector('.profile-external'); if (notice) notice.hidden = false; }
export function requestProfileLeave(form, proceed) {
  if (!profileHasChanges(form)) return false;
  const c = controllers.get(form);
  if (c.dialog?.open) return true;
  const dialog = document.createElement('dialog'); c.dialog = dialog;
  dialog.className = 'profile-leave-dialog';
  dialog.setAttribute('aria-labelledby', 'profile-leave-title');
  dialog.innerHTML = '<h2 id="profile-leave-title">Tienes cambios sin guardar</h2><p>Puedes seguir editando y guardarlos, o descartarlos para continuar.</p><div><button class="btn secondary" type="button" data-stay>Seguir editando</button><button class="btn" type="button" data-leave>Descartar y continuar</button></div>';
  const previous = document.activeElement;
  document.body.append(dialog);
  dialog.querySelector('[data-stay]').onclick = () => dialog.close();
  dialog.querySelector('[data-leave]').onclick = () => { finishProfileEdit(form); proceed(); };
  dialog.addEventListener('close', () => { dialog.remove(); c.dialog = null; if (previous?.isConnected) previous.focus({preventScroll:true}); }, {once:true});
  dialog.showModal(); dialog.querySelector('[data-stay]').focus(); return true;
}
export function initializeProfile(form, { reload } = {}) {
  if (!form || controllers.has(form)) return;
  const c = { saved: snapshot(form), dialog: null }; controllers.set(form, c);
  const update = () => {
    for (const name of ['styles', 'occasions']) {
      const checked = [...form.querySelectorAll(`[name="${name}"]:checked`)];
      form.querySelector(`[data-profile-count="${name}"]`).textContent = `${checked.length} ${name === 'occasions' ? (checked.length === 1 ? 'seleccionada' : 'seleccionadas') : (checked.length === 1 ? 'seleccionado' : 'seleccionados')}`;
    }
    const selected = [...form.querySelectorAll('[name="occasions"]:checked')].map(input => input.value), initial = form.elements.initialOccasion;
    const old = initial.value;
    initial.replaceChildren();
    for (const id of selected) initial.add(new Option(occasions[id], id));
    if (!selected.length) initial.add(new Option('Día a día · Predeterminada', ''));
    if (selected.includes(old)) initial.value = old;
    const values = new FormData(form), summary = (name, text) => { form.querySelector(`[data-profile-summary="${name}"]`).textContent = text; };
    summary('styles', values.getAll('styles').map(id => styles[id]).join(' · ') || 'Por explorar');
    summary('occasion', occasions[initial.value] || 'Día a día');
    summary('sizes', `Ropa ${values.get('topSize') || '—'} · Pantalón ${values.get('bottomSize') || '—'} · Calzado ${values.get('shoesSize') || '—'}`);
    const budget = values.get('budget');
    summary('budget', budget === '' ? 'Sin límite guardado' : Number.isFinite(Number(budget)) && Number(budget) >= 0 ? `S/ ${Number(budget).toFixed(2)}` : 'Revisa el importe');
    const dirty = profileHasChanges(form);
    form.dataset.dirty = String(dirty);
    form.querySelector('#profile-status').textContent = dirty ? 'Tienes cambios sin guardar' : 'Todo guardado';
    form.querySelector('[data-profile-discard]').disabled = !dirty;
    form.querySelector('[type="submit"]').disabled = !dirty;
  };
  // Preserve the explicitly saved initial occasion even though checkboxes follow display order.
  const initial = form.elements.initialOccasion.value;
  update(); if (initial) { form.elements.initialOccasion.value = initial; }
  c.saved = snapshot(form); update();
  form.addEventListener('input', update); form.addEventListener('change', update);
  form.querySelector('[data-profile-discard]').onclick = () => { if (!requestProfileLeave(form, reload)) reload(); };
  form.querySelector('[data-profile-reload]').onclick = () => { if (!requestProfileLeave(form, reload)) reload(); };
  const unload = event => { if (profileHasChanges(form)) { event.preventDefault(); event.returnValue = ''; } };
  const navigate = event => {
    const target = event.target.closest('a[href], [data-route], [data-action="logout"], [data-action="switch-profile"]');
    if (!target || !profileHasChanges(form) || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (target.matches('a') && (!target.getAttribute('href').startsWith('#') || target.getAttribute('href') === '#perfil')) return;
    event.preventDefault(); event.stopImmediatePropagation();
    const action = target.dataset.action, id = target.dataset.id, destination = target.getAttribute('href') || target.dataset.route;
    requestProfileLeave(form, () => {
      if (action) document.querySelector(`[data-action="${action}"]${id ? `[data-id="${id}"]` : ''}`)?.click();
      else location.hash = destination.startsWith('#') ? destination : '#' + destination;
    });
  };
  document.addEventListener('click', navigate, true); window.addEventListener('beforeunload', unload);
  const observer = new MutationObserver(() => {
    if (form.isConnected) return;
    document.removeEventListener('click', navigate, true); window.removeEventListener('beforeunload', unload); c.dialog?.close(); observer.disconnect();
  }); observer.observe(document.getElementById('main'), {childList:true});
}
