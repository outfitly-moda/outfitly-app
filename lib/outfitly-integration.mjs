const TYPES = new Set(['CUENTA_CREADA', 'PEDIDO_REGISTRADO', 'MARCA_REGISTRADA']);
const rates = new Map();
const json = (value, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
function assert(ok) { if (!ok) throw new Error('SOLICITUD_INVALIDA'); }
function keys(value, allowed) { assert(value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).every(k => allowed.includes(k))); }
function text(v, max, multiline = false) { assert(typeof v === 'string' && v.trim() && v.length <= max && !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v) && (multiline || !/[\r\n\t]/.test(v))); }
function id(v) { assert(typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,119}$/.test(v)); }
export function validateEvent(value) {
  keys(value, ['tipo_evento', 'fecha_evento', 'usuario', 'pedido', 'marca']);
  assert(TYPES.has(value.tipo_evento));
  assert(typeof value.fecha_evento === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value.fecha_evento));
  keys(value.usuario, ['id_usuario', 'nombre_usuario', 'email', 'perfil_inicial']);
  id(value.usuario.id_usuario); text(value.usuario.nombre_usuario, 180); text(value.usuario.email, 254);
  assert(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.usuario.email));
  assert(['USUARIA', 'EMPRENDEDORA'].includes(value.usuario.perfil_inicial));
  if (value.tipo_evento === 'CUENTA_CREADA') assert(!value.pedido && !value.marca);
  if (value.tipo_evento === 'MARCA_REGISTRADA') { assert(!value.pedido); keys(value.marca, ['id_marca', 'nombre_marca']); id(value.marca.id_marca); text(value.marca.nombre_marca, 180); }
  if (value.tipo_evento === 'PEDIDO_REGISTRADO') {
    assert(!value.marca); keys(value.pedido, ['id_pedido', 'detalle_pedido', 'total_soles']);
    id(value.pedido.id_pedido); text(value.pedido.detalle_pedido, 8000, true);
    const total = value.pedido.total_soles;
    assert(typeof total === 'number' && Number.isFinite(total) && total >= 0 && total <= 10000000 && Math.abs(total * 100 - Math.round(total * 100)) < 0.00001);
  }
  return value;
}
function configured(env) {
  try { const url = new URL(env.OUTFITLY_APPS_SCRIPT_URL); return url.origin === 'https://script.google.com' && /^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname) && !url.search && !url.hash && typeof env.OUTFITLY_APPS_SCRIPT_TOKEN === 'string' && env.OUTFITLY_APPS_SCRIPT_TOKEN.length >= 32; }
  catch { return false; }
}
async function boundedJson(request) {
  const reader = request.body?.getReader(); assert(reader);
  let size = 0, chunks = [];
  while (true) {
    const {done, value} = await reader.read(); if (done) break;
    size += value.byteLength;
    if (size > 30000) { await reader.cancel(); throw new Error('SOLICITUD_INVALIDA'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const c of chunks) { bytes.set(c, offset); offset += c.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}
// Capacidad de envío por navegador: protege el transporte de formularios públicos.
// No sustituye ni verifica las cuentas locales de Outfitly y no permite leer registros.
const COOKIE = '__Host-outfitly-relay';
function rateLimit(key, limit, now = Date.now()) {
  const old=rates.get(key), window=old && old.until>now ? old : {count:0,until:now+60000};
  if(++window.count>limit)return false;
  rates.set(key,window);
  if(rates.size>4000)for(const [key,value] of rates)if(value.until<now)rates.delete(key);
  return true;
}
async function relayKey(env) {
  return crypto.subtle.importKey('raw',new TextEncoder().encode('outfitly-relay-v1:'+env.OUTFITLY_APPS_SCRIPT_TOKEN),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
const base64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function unbase64(value) { return Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-value.length%4)%4)),c=>c.charCodeAt(0)); }
async function visitor(request,env) {
  try {
    const value=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
    if(!value)return null;
    const [version,expires,id,signature,...rest]=value.split('.');
    if(rest.length || version!=='v1' || !/^[a-z0-9]{1,12}$/.test(expires) || !/^[a-f0-9]{32}$/.test(id) || !/^[A-Za-z0-9_-]{43}$/.test(signature))return null;
    const until=parseInt(expires,36)*1000;
    if(until<=Date.now() || until>Date.now()+3601000)return null;
    const valid=await crypto.subtle.verify('HMAC',await relayKey(env),unbase64(signature),new TextEncoder().encode([version,expires,id].join('.')));
    return valid ? 'visitante:'+id : null;
  } catch {return null;}
}
async function mintVisitor(env) {
  const payload='v1.'+(Math.floor(Date.now()/1000)+3600).toString(36)+'.'+crypto.randomUUID().replace(/-/g,'');
  const signature=await crypto.subtle.sign('HMAC',await relayKey(env),new TextEncoder().encode(payload));
  return COOKIE+'='+payload+'.'+base64url(signature)+'; Path=/; Max-Age=3600; HttpOnly; Secure; SameSite=Strict';
}
export async function handleOutfitly(request, env, fetcher = fetch) {
  const path = new URL(request.url).pathname, ip=request.headers.get('cf-connecting-ip')||'sin-ip';
  const platformActor = request.headers.get('oai-authenticated-user-id');
  if (path.endsWith('/estado') && request.method === 'GET') {
    const ready=configured(env),response=json({ok:true,configurado:ready});
    if(ready && !platformActor && !await visitor(request,env)) {
      const site=request.headers.get('Sec-Fetch-Site');
      if(site && !['same-origin','none'].includes(site))return json({ok:false,codigo:'ORIGEN_INVALIDO'},403);
      if(!rateLimit('sesion:'+ip,60))return json({ok:false,codigo:'REINTENTAR_MAS_TARDE'},429);
      response.headers.set('Set-Cookie',await mintVisitor(env));
    }
    return response;
  }
  if (request.method !== 'POST') return json({ok:false, codigo:'METODO_INVALIDO'}, 405);
  const origin = request.headers.get('Origin'),site=request.headers.get('Sec-Fetch-Site');
  if ((origin && origin !== new URL(request.url).origin) || (site && site!=='same-origin')) return json({ok:false, codigo:'ORIGEN_INVALIDO'}, 403);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return json({ok:false, codigo:'CONTENIDO_INVALIDO'}, 415);
  if (!configured(env)) return json({ok:false, codigo:'CONEXION_PENDIENTE'}, 503);
  const actor=platformActor || (origin ? await visitor(request,env) : null);
  if(!actor)return json({ok:false,codigo:'SESION_REQUERIDA'},401);
  if(!rateLimit('actor:'+actor,30) || !rateLimit('envios:'+ip,90))return json({ok:false,codigo:'REINTENTAR_MAS_TARDE'},429);
  let event;
  try { event = validateEvent(await boundedJson(request)); } catch { return json({ok:false, codigo:'SOLICITUD_INVALIDA'}, 400); }
  try {
    const response = await fetcher(env.OUTFITLY_APPS_SCRIPT_URL, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({...event, token:env.OUTFITLY_APPS_SCRIPT_TOKEN}), signal:AbortSignal.timeout(20000), redirect:'follow' });
    const result = await response.json();
    if (!response.ok || result?.ok !== true) return json({ok:false, codigo:'ENVIO_PENDIENTE'}, 502);
    const expected = event.tipo_evento + ':' + (event.pedido?.id_pedido || event.marca?.id_marca || event.usuario.id_usuario);
    if (result.id_evento !== expected) return json({ok:false, codigo:'RESPUESTA_INVALIDA'}, 502);
    return json({ok:true, id_evento:expected, accion:result.accion === 'duplicado' ? 'duplicado' : 'creado'});
  } catch { return json({ok:false, codigo:'ENVIO_PENDIENTE'}, 502); }
}
