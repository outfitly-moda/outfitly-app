// Solo eventos de negocio. Nunca recibe contraseñas, sesión ni fotografías.
export const EVENT_QUEUE_PREFIX = 'outfitly-eventos-v1:';
export function fechaLima(value = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(value));
  const p = Object.fromEntries(parts.map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}
function usuario(session) {
  if (!session?.account?.id) throw new Error('Se requiere una cuenta guardada.');
  return { id_usuario: session.account.id, nombre_usuario: session.account.name, email: session.account.email, perfil_inicial: session.role === 'emprendedor' ? 'EMPRENDEDORA' : 'USUARIA' };
}
export function eventoCuenta(session, date) {
  return { tipo_evento: 'CUENTA_CREADA', fecha_evento: fechaLima(date), usuario: usuario(session) };
}

export function eventoMarca(session, brand, date) {
  return {
    tipo_evento: 'MARCA_REGISTRADA',
    fecha_evento: fechaLima(date),
    usuario: usuario(session),
    marca: {
      id_marca: brand.id,
      nombre_marca: brand.name,
      categoria: Array.isArray(brand.categories)
        ? brand.categories.join(', ')
        : brand.category || '',
descripcion: brand.description || '',
direccion: brand.city || '',
telefono: brand.whatsapp || ''
    }
  };
}


export function eventoPedido(session, order) {
  if (order.buyerId !== session?.account?.id) {
    throw new Error('El pedido pertenece a otra cuenta.');
  }

  const lines = order.items.map(item =>
    `${item.qty} × ${item.name} · talla ${item.size} · S/ ${Number(item.amount).toFixed(2)}`
  );

  if (order.isDemoData) {
    lines.unshift('Pedido de demostración. No acredita un pago.');
  }

  const producto = order.items[0] || {};

  const imagen = producto.photo?.startsWith('assets/')
    ? 'https://outfitly-moda.github.io/outfitly-app/' + producto.photo
    : '';

  return {
    tipo_evento: 'PEDIDO_REGISTRADO',
    fecha_evento: fechaLima(order.date),
    usuario: usuario(session),

    pedido: {
      id_pedido: order.id,
      detalle_pedido: lines.join('\n').slice(0, 8000),
      total_soles: Number(order.total),
      cantidad: order.items.reduce(
        (total, item) => total + Number(item.qty), 0
      ),
metodo_pago: order.paymentMethod || '',
direccion: [order.delivery?.address, order.delivery?.city].filter(Boolean).join(', '),
telefono: order.delivery?.phone || '',
      nombre_marca: producto.brandName || '',
      imagen_producto: imagen
    }
  };
}

export function idEvento(event) {
  return `${event.tipo_evento}:${event.pedido?.id_pedido || event.marca?.id_marca || event.usuario.id_usuario}`;
}

export function createEventQueue({
  getSession,
  storage = globalThis.localStorage,
  send = enviarOutfitly,
  clock = Date.now,
  onError = () => {}
} = {}) {

  const fallback = new Map();
  let working = false;
  function read(key) {
    if (fallback.has(key)) return fallback.get(key);
    try {
      const data = JSON.parse(storage.getItem(key) || '{"pending":[],"sent":[]}');
      if (!Array.isArray(data.pending) || !Array.isArray(data.sent)) throw new Error();
      return data;
    } catch { return { pending: [], sent: [] }; }
  }
  function write(key, value) {
    try { storage.setItem(key, JSON.stringify(value)); fallback.delete(key); }
    catch (error) { fallback.set(key, value); onError(error); }
  }
  function enqueue(payload) {
    try {
      const owner = getSession()?.account?.id;
      if (!owner || owner !== payload.usuario.id_usuario) return false;
      const key = EVENT_QUEUE_PREFIX + owner, data = read(key), id = idEvento(payload);
      if (data.sent.includes(id) || data.pending.some(x => x.id === id)) return false;
      data.pending.push({ id, payload, attempts: 0, nextAt: 0 });
      write(key, data);
      void flush();
      return true;
    } catch (error) { onError(error); return false; }
  }
  async function flush() {
    if (working) return;
    const owner = getSession()?.account?.id;
    if (!owner) return;
    working = true;
    const key = EVENT_QUEUE_PREFIX + owner;
    try {
      // La fila del receptor tiene el mismo ID incluso si otra pestaña reintenta.
      for (const entry of read(key).pending) {
        if (getSession()?.account?.id !== owner) break;
        if (entry.nextAt > clock()) continue;
        try {
          const response = await send(entry.payload);
          const result = await response.json();
          // El receptor de Apps Script devuelve id; otros servidores devuelven id_evento.
          const acceptedId = result?.id_evento ?? result?.id;
          if (!response.ok || result?.ok !== true || acceptedId !== entry.id) throw new Error('Envío pendiente.');
          const latest = read(key);
          latest.pending = latest.pending.filter(x => x.id !== entry.id);
          latest.sent = [...new Set([...latest.sent, entry.id])].slice(-2000);
          write(key, latest);
        } catch (error) {
          const latest = read(key), saved = latest.pending.find(x => x.id === entry.id);
          if (saved) { saved.attempts++; saved.nextAt = clock() + Math.min(300000, 5000 * 2 ** Math.min(saved.attempts - 1, 6)); write(key, latest); }
          onError(error);
          break;
        }
      }
    } finally { working = false; }
  }
  const safe = fn => (...args) => { try { return enqueue(fn(getSession(), ...args)); } catch (error) { onError(error); return false; } };
  return { enqueue, flush, cuenta: safe(eventoCuenta), marca: safe(eventoMarca), pedido: safe(eventoPedido), pending: () => read(EVENT_QUEUE_PREFIX + getSession()?.account?.id).pending.length };
}

const OUTFITLY_WORKER =
  'https://outfitly-automatizaciones.outfitly-atencion.workers.dev/';

const OUTFITLY_SITE_KEY =
  '0x4AAAAAAGWcGETTFMiOXWGm';

let cargaTurnstile;

function cargarTurnstile() {
  if (window.turnstile) {
    return Promise.resolve();
  }

  if (!cargaTurnstile) {
    cargaTurnstile = new Promise((resolve, reject) => {
      const script = document.createElement('script');

      script.src =
        'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

      script.async = true;
      script.onload = resolve;
      script.onerror = reject;

      document.head.appendChild(script);
    }).catch(error => {
      cargaTurnstile = null;
      throw error;
    });
  }

  return cargaTurnstile;
}

async function verificarOutfitly() {
  await cargarTurnstile();

  return new Promise((resolve, reject) => {
    const contenedor = document.createElement('div');

    contenedor.style.cssText =
      'position:fixed;bottom:20px;right:15px;z-index:99999;background:white;border-radius:12px;box-shadow:0 4px 20px #0002;';

    document.body.appendChild(contenedor);

    let widget;
    let terminado = false;

    const finalizar = (error, token) => {
      if (terminado) return;
      terminado = true;

      clearTimeout(timer);

      if (widget !== undefined) {
        window.turnstile.remove(widget);
      }

      contenedor.remove();

      if (error) reject(error);
      else resolve(token);
    };

    const timer = setTimeout(() => {
      finalizar(new Error('Verificacion pendiente'));
    }, 120000);

    try {
      widget = window.turnstile.render(contenedor, {
        sitekey: OUTFITLY_SITE_KEY,
        theme: 'light',
        appearance: 'interaction-only',

        callback: token => finalizar(null, token),

        'error-callback': () =>
          finalizar(new Error('Verificacion fallida')),

        'expired-callback': () =>
          finalizar(new Error('Verificacion expirada'))
      });
    } catch (error) {
      finalizar(error);
    }
  });
}

async function enviarOutfitly(payload) {
  const tipos = {
    CUENTA_CREADA: 'registro_usuario',
    PEDIDO_REGISTRADO: 'compra',
    MARCA_REGISTRADA: 'registro_marca'
  };

  const usuario = payload.usuario || {};
  const pedido = payload.pedido || {};
  const marca = payload.marca || {};

  const nombres = String(
    usuario.nombre_usuario || ''
  ).trim().split(/\s+/);

  const datos = {
    id: idEvento(payload),
    tipo_registro: tipos[payload.tipo_evento],
    nombre: nombres[0] || '',
    apellido: nombres.slice(1).join(' '),
    correo: usuario.email || '',
telefono: pedido.telefono || marca.telefono || usuario.telefono || '',
    productos: pedido.detalle_pedido || '',
    cantidad: pedido.cantidad || '',
    total: pedido.total_soles ?? '',
    metodo_pago: pedido.metodo_pago || '',
direccion: pedido.direccion || marca.direccion || '',
    nombre_marca: marca.nombre_marca ||
      pedido.nombre_marca || '',
    categoria: marca.categoria || '',
    descripcion: marca.descripcion || '',
    estado: 'Registrado',
    imagen_producto: pedido.imagen_producto || ''
  };

  datos.turnstile_token =
    await verificarOutfitly();

  return fetch(OUTFITLY_WORKER, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(datos),
    signal: AbortSignal.timeout(60000)
  });
}
