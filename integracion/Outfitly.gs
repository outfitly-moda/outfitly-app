/**
 * Outfitly -> AUTOMATIZACION: cuenta, pedido y marca (una fila por evento).
 * Requiere OUTFITLY_TOKEN (>=32 caracteres). Make se habilita al terminar su configuración.
 * Solo un servidor autorizado debe llamar al receptor. Nunca poner la clave
 * en el JavaScript publico de la app, que actualmente guarda datos localmente.
 * La app debe emitir el evento DESPUES de guardar correctamente el registro.
 * Make administra O:R. Los reintentos no modifican filas existentes.
 */
const OUTFITLY_CFG = Object.freeze({
  spreadsheetId: '1rNR-k-BMmrtgT90wppoKoD3oaWJKbpt7I5qaAAcZXZM',
  sheetName: 'AUTOMATIZACION', timezone: 'America/Lima', maxBodyLength: 30000
});
const OUTFITLY_HEADERS = Object.freeze([
  'id_evento', 'tipo_evento', 'fecha_evento', 'id_usuario', 'nombre_usuario',
  'email_destino', 'perfil_inicial', 'id_pedido', 'detalle_pedido', 'total_soles',
  'id_marca', 'nombre_marca', 'asunto_correo', 'mensaje_correo',
  'estado_correo', 'fecha_envio', 'id_mensaje', 'ultimo_error'
]);
function doGet() {
  return jsonOutfitly_({ok:true, servicio:'Eventos Outfitly',
    configurado: (PropertiesService.getScriptProperties().getProperty('OUTFITLY_TOKEN') || '').length >= 32});
}
function doPost(e) {
  let lock;
  try {
    const raw = e && e.postData && e.postData.contents;
    if (typeof raw !== 'string' || !raw || raw.length > OUTFITLY_CFG.maxBodyLength)
      errorOutfitly_('SOLICITUD_INVALIDA', 'Se requiere un cuerpo JSON dentro del limite.');
    let input;
    try { input = JSON.parse(raw); }
    catch (_) { errorOutfitly_('JSON_INVALIDO', 'El cuerpo debe ser JSON valido.'); }
    objetoOutfitly_(input, 'solicitud');
    const secret = PropertiesService.getScriptProperties().getProperty('OUTFITLY_TOKEN');
    if (!secret || secret.length < 32)
      errorOutfitly_('CONFIGURACION_PENDIENTE', 'El receptor aun no esta habilitado.');
    if (typeof input.token !== 'string' || input.token.length > 512 || !tokenOutfitly_(secret, input.token))
      errorOutfitly_('NO_AUTORIZADO', 'La solicitud no esta autorizada.');
    const values = normalizarEventoOutfitly_(input);
    lock = LockService.getScriptLock();
    lock.waitLock(10000);
    const tab = SpreadsheetApp.openById(OUTFITLY_CFG.spreadsheetId).getSheetByName(OUTFITLY_CFG.sheetName);
    comprobarHojaOutfitly_(tab);
    const matches = tab.getLastRow() < 2 ? [] : tab.getRange(2,1,tab.getLastRow()-1,1)
      .createTextFinder(values[0]).matchEntireCell(true).matchCase(true).useRegularExpression(false).findAll();
    if (matches.length > 1) errorOutfitly_('ID_DUPLICADO', 'El evento tiene varias filas; revisar la hoja.');
    if (matches.length) {
      const previous = tab.getRange(matches[0].getRow(),1,1,18).getValues()[0];
      if (previous[3] !== values[3])
        errorOutfitly_('CONFLICTO_EVENTO', 'El identificador ya pertenece a otra cuenta.');
      const make = notificarMakeOutfitly_(previous, matches[0].getRow());
      return jsonOutfitly_({ok:true, accion:'duplicado', id_evento:values[0], automatizacion:make});
    }
    const row = tab.getLastRow()+1;
    if (row > tab.getMaxRows()) tab.insertRowsAfter(tab.getMaxRows(),100);
    tab.getRange(row,1,1,18).setNumberFormat('@');
    tab.getRange(row,3).setNumberFormat('dd/mm/yyyy hh:mm AM/PM');
    tab.getRange(row,10).setNumberFormat('"S/ "#,##0.00');
    tab.getRange(row,16).setNumberFormat('dd/mm/yyyy hh:mm AM/PM');
    tab.getRange(row,1,1,18).setValues([values]).setBackground('#ffffff').setBorder(true,true,true,true,true,true,'#d9d9d9',SpreadsheetApp.BorderStyle.SOLID);
    SpreadsheetApp.flush();
    const make = notificarMakeOutfitly_(values, row);
    return jsonOutfitly_({ok:true, accion:'creado', id_evento:values[0], automatizacion:make});
  } catch (error) {
    return jsonOutfitly_({ok:false, codigo:error.codigoOutfitly || 'ERROR_INTERNO',
      mensaje:error.codigoOutfitly ? error.message : 'No se pudo guardar el evento; reintentar el mismo registro.'});
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}
function normalizarEventoOutfitly_(input) {
  clavesOutfitly_(input, ['token','tipo_evento','fecha_evento','usuario','pedido','marca']);
  const type = input.tipo_evento;
  if (!['CUENTA_CREADA','PEDIDO_REGISTRADO','MARCA_REGISTRADA'].includes(type))
    errorOutfitly_('TIPO_INVALIDO', 'Solo se admiten cuenta, pedido o marca nuevos.');
  objetoOutfitly_(input.usuario, 'usuario');
  clavesOutfitly_(input.usuario,['id_usuario','nombre_usuario','email','perfil_inicial']);
  const userId = idOutfitly_(input.usuario.id_usuario, 'id_usuario');
  const name = textoOutfitly_(input.usuario.nombre_usuario,'nombre_usuario',180);
  const email = textoOutfitly_(input.usuario.email,'email',254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errorOutfitly_('EMAIL_INVALIDO', 'Se requiere el correo de la cuenta registrada.');
  const profile = input.usuario.perfil_inicial || '';
  if (profile && !['USUARIA','EMPRENDEDORA'].includes(profile))
    errorOutfitly_('PERFIL_INVALIDO', 'perfil_inicial debe ser USUARIA o EMPRENDEDORA.');
  const date = fechaOutfitly_(input.fecha_evento);
  let orderId='', details='', total='', brandId='', brandName='', subject='', message='', entityId=userId;
  if (type === 'CUENTA_CREADA') {
    if (input.pedido || input.marca) errorOutfitly_('DATOS_NO_APLICAN','Una cuenta nueva no contiene pedido ni marca.');
    subject='Bienvenido a Outfitly';
    message='Hola, '+name+'.\n\nTu cuenta de Outfitly fue creada correctamente.\nPuedes descubrir prendas y marcas locales. Si deseas presentar tu emprendimiento, cambia al perfil de emprendedora y registra tu marca.\n\nOutfitly';
  } else if (type === 'PEDIDO_REGISTRADO') {
    if (input.marca) errorOutfitly_('DATOS_NO_APLICAN','Un pedido no registra una marca nueva.');
    objetoOutfitly_(input.pedido,'pedido');
    clavesOutfitly_(input.pedido,['id_pedido','detalle_pedido','total_soles']);
    orderId=idOutfitly_(input.pedido.id_pedido,'id_pedido');
    details=textoOutfitly_(input.pedido.detalle_pedido,'detalle_pedido',8000,true);
    total=input.pedido.total_soles;
    if (typeof total !== 'number' || !Number.isFinite(total) || total < 0 || total > 10000000 || Math.abs(total*100-Math.round(total*100))>0.00001)
      errorOutfitly_('TOTAL_INVALIDO','total_soles debe ser un numero no negativo con hasta dos decimales.');
    entityId=orderId;
    subject='Recibimos tu pedido '+orderId+' - Outfitly';
    message='Hola, '+name+'.\n\nTu pedido '+orderId+' quedo registrado.\n\nDetalle:\n'+details+'\n\nTotal: S/ '+total.toFixed(2)+'\n\nPuedes consultar los pagos y envios en Mi cuenta > Mis pedidos. Este correo confirma el registro del pedido.\n\nOutfitly';
  } else {
    if (input.pedido) errorOutfitly_('DATOS_NO_APLICAN','Una marca nueva no contiene un pedido.');
    objetoOutfitly_(input.marca,'marca');
    clavesOutfitly_(input.marca,['id_marca','nombre_marca']);
    brandId=idOutfitly_(input.marca.id_marca,'id_marca');
    brandName=textoOutfitly_(input.marca.nombre_marca,'nombre_marca',180);
    entityId=brandId;
    subject='Tu marca '+brandName+' fue registrada en Outfitly';
    message='Hola, '+name+'.\n\nTu marca '+brandName+' quedo registrada en tu cuenta de Outfitly.\nDesde el perfil de emprendedora puedes entrar a Mi marca para completar su identidad y gestionar tus prendas.\n\nOutfitly';
  }
  return [type+':'+entityId,type,date,userId,name,email,profile,orderId,details,total,
    brandId,brandName,subject,message,'PENDIENTE','','',''].map(valorCeldaOutfitly_);
}
function comprobarHojaOutfitly_(tab) {
  if (!tab) errorOutfitly_('HOJA_INEXISTENTE','No existe AUTOMATIZACION.');
  const actual=tab.getRange(1,1,1,18).getValues()[0];
  if (actual.some((x,i)=>x!==OUTFITLY_HEADERS[i]))
    errorOutfitly_('ENCABEZADOS_INVALIDOS','Los 18 encabezados de AUTOMATIZACION no coinciden.');
}
function validarHojaOutfitly() {
  comprobarHojaOutfitly_(SpreadsheetApp.openById(OUTFITLY_CFG.spreadsheetId).getSheetByName(OUTFITLY_CFG.sheetName));
  return 'Encabezados correctos. No se crearon eventos ni se enviaron correos.';
}
function objetoOutfitly_(value, field) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    errorOutfitly_('CAMPO_INVALIDO','Se requiere el objeto '+field+'.');
}
function clavesOutfitly_(value, allowed) {
  if (Object.keys(value).some(k=>!allowed.includes(k)))
    errorOutfitly_('CAMPO_NO_PERMITIDO','La solicitud contiene campos que no administra la app.');
}
function idOutfitly_(value, field) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,119}$/.test(value))
    errorOutfitly_('ID_INVALIDO',field+' debe ser un identificador estable de hasta 120 caracteres.');
  return value;
}
function textoOutfitly_(value,field,max,multiline) {
  if (typeof value !== 'string' || !value.trim() || value.length>max || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value) || (!multiline && /[\r\n\t]/.test(value)))
    errorOutfitly_('CAMPO_INVALIDO','Revisar '+field+'.');
  return value.trim();
}
function fechaOutfitly_(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value))
    errorOutfitly_('FECHA_INVALIDA','fecha_evento debe usar yyyy-MM-dd HH:mm:ss en hora de Lima.');
  let date;
  try {date=Utilities.parseDate(value,OUTFITLY_CFG.timezone,'yyyy-MM-dd HH:mm:ss');}
  catch (_) {errorOutfitly_('FECHA_INVALIDA','fecha_evento no es valida.');}
  if (Utilities.formatDate(date,OUTFITLY_CFG.timezone,'yyyy-MM-dd HH:mm:ss')!==value)
    errorOutfitly_('FECHA_INVALIDA','fecha_evento no es valida.');
  return date;
}
function valorCeldaOutfitly_(value) {
  return typeof value==='string' && /^[=+\-@]/.test(value) ? "'"+value : value;
}
function tokenOutfitly_(a,b) {
  const first=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,a,Utilities.Charset.UTF_8);
  const second=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,b,Utilities.Charset.UTF_8);
  let difference=0;
  for(let i=0;i<first.length;i++) difference|=first[i]^second[i];
  return difference===0;
}
function errorOutfitly_(code,message) {const error=new Error(message);error.codigoOutfitly=code;throw error;}
function jsonOutfitly_(value) {return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);}

// Apps Script guarda UNA fila. Make consulta esa fila y actualiza O:R tras enviar el correo.
function notificarMakeOutfitly_(values, row) {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('OUTFITLY_MAKE_ENABLED') !== 'true') return 'PENDIENTE_CONFIGURACION_MAKE';
  if (String(values[14]).toUpperCase() === 'ENVIADO') return 'CORREO_ENVIADO';
  const marker = 'OUTFITLY_MAKE_' + Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(values[0]),Utilities.Charset.UTF_8).map(x => ('0'+((x+256)%256).toString(16)).slice(-2)).join('');
  if (props.getProperty(marker)) return 'ACEPTADO_POR_MAKE';
  const url = props.getProperty('OUTFITLY_MAKE_WEBHOOK_URL') || '';
  if (!/^https:\/\/hook\.[a-z0-9-]+\.make\.com\/[A-Za-z0-9_-]+$/.test(url))
    errorOutfitly_('MAKE_PENDIENTE','Revisar la dirección privada de Make.');
  const payload = {};
  OUTFITLY_HEADERS.forEach((name,i) => { payload[name] = values[i] instanceof Date ? Utilities.formatDate(values[i],OUTFITLY_CFG.timezone,'dd/MM/yyyy hh:mm a') : values[i]; });
  payload.fila = row;
  payload.hoja = OUTFITLY_CFG.sheetName;
  payload.evento = {CUENTA_CREADA:'REGISTRO_CLIENTE',PEDIDO_REGISTRADO:'COMPRA_PEDIDO',MARCA_REGISTRADA:'REGISTRO_MARCA'}[values[1]];
  let response;
  try { response = UrlFetchApp.fetch(url,{method:'post',contentType:'application/json',payload:JSON.stringify(payload),muteHttpExceptions:true,followRedirects:false}); }
  catch (_) { errorOutfitly_('MAKE_PENDIENTE','Evento guardado. El envío a Make está pendiente.'); }
  if (response.getResponseCode() < 200 || response.getResponseCode() >= 300)
    errorOutfitly_('MAKE_PENDIENTE','Evento guardado. El envío a Make está pendiente.');
  props.setProperty(marker,new Date().toISOString());
  return 'ACEPTADO_POR_MAKE';
}
function reenviarPendientesOutfitly() {
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const tab=SpreadsheetApp.openById(OUTFITLY_CFG.spreadsheetId).getSheetByName(OUTFITLY_CFG.sheetName);
    comprobarHojaOutfitly_(tab);
    if(tab.getLastRow()<2)return 'Sin eventos pendientes.';
    const rows=tab.getRange(2,1,tab.getLastRow()-1,18).getValues();let count=0;
    for(let i=0;i<rows.length && count<20;i++) {
      if(rows[i][0] && rows[i][14]==='PENDIENTE') { const result=notificarMakeOutfitly_(rows[i],i+2);if(result==='ACEPTADO_POR_MAKE')count++; }
    }
    return 'Revisados los eventos pendientes. No se agregaron filas.';
  } finally {lock.releaseLock();}
}
