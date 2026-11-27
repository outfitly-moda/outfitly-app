// Guides describe existing local features; this module never reads or writes account data.
export const helpAudiences = { todas:'Todos los temas', compradora:'Para comprar', marca:'Para mi marca', cuenta:'Cuenta y uso' };
const article=(id,audience,title,summary,keywords,steps,note,route,label,role,related=[])=>Object.freeze({id,audience,title,summary,keywords,steps:Object.freeze(steps),note,route,label,role,related:Object.freeze(related)});
export const helpArticles=Object.freeze([
 article('crear-outfit','compradora','Crea y guarda tu outfit','Encuentra una combinación según tu ocasión y tu estilo.','combinacion recomendaciones talla presupuesto favoritos',[
 'Abre Crea tu outfit y elige ocasión, estilos, tallas y presupuesto. Solo se ofrecen estilos compatibles con tu ocasión. Si la cambias, conservamos las selecciones compatibles y avisamos cuáles retiramos. Con sesión, tus preferencias se precargan y puedes cambiarlas.',
 'Revisa la combinación y cambia las prendas disponibles si lo necesitas. Después de probar otra combinación puedes volver al outfit anterior dentro de la misma búsqueda. Sus prendas, variantes y precios se comprueban de nuevo. Las recomendaciones usan reglas de etiquetas, tallas, precio y existencias.',
 'Guarda el conjunto en Mis outfits. Si empezaste sin sesión, ingresa o regístrate para conservarlo; tus outfits anteriores se mantienen.',
 'Abre el outfit guardado para editarlo o elegir solo las prendas que quieras comprar.'
 ],'La recomendación no es un probador virtual ni garantiza el ajuste. Revisa la guía y la información de la prenda.','outfits','Crear un outfit','usuario',['explorar','carrito','perfil']),
 article('explorar','compradora','Encuentra prendas y marcas','Combina búsqueda, marca, categoría, estilo y precio.','catalogo filtros calzado ropa colores disponibilidad',[
 'En Explorar, busca una prenda, estilo o marca. Puedes combinar los filtros para acotar los resultados.',
 'Al elegir una marca, las categorías muestran solo las que tienen sus productos. Todas las marcas reúne las categorías disponibles.',
 'Abre la ficha y revisa imágenes, características, precio en soles, tallas, colores y disponibilidad. Puedes guardar la prenda en Favoritos.',
 'Consulta Marcas locales para conocer su colección y las novedades publicadas.'
 ],'Las imágenes y el catálogo de referencia no acreditan afiliación comercial ni son fotografías oficiales de todas las marcas.','explorar','Explorar prendas',null,['carrito','novedades']),
 article('carrito','compradora','Tallas, colores y carrito','Revisa cada variante antes de continuar con tu compra.','cantidad stock agotado existencias',[
 'En la ficha o el outfit, elige talla, color y cantidad antes de agregar la prenda al carrito.',
 'El carrito agrupa por marca. Puedes cambiar variantes y cantidades; la disponibilidad se comprueba para la combinación elegida.',
 'Si la talla está agotada o la cantidad supera las existencias, reduce unidades o elige otra variante. Añadir al carrito no reserva ni descuenta stock.',
 'Revisa subtotal, envío y total. Las existencias vuelven a comprobarse al confirmar el pedido.'
 ],'El precio y las existencias pueden cambiar mientras decides. Revisa cualquier aviso antes de continuar.','explorar','Elegir prendas',null,['pago','pedido']),
 article('pago','compradora','Entrega y medios de pago','Elegir un medio y registrar un pago son acciones diferentes.','yape plin tarjeta efectivo direccion pendiente cobro',[
 'Desde el carrito, continúa con los datos de contacto y entrega. Completa los campos obligatorios y revisa el resumen por marca.',
 'Elige Yape, Plin, tarjeta o efectivo. No introduzcas números de tarjeta, claves bancarias ni otros datos financieros.',
 'Confirma una sola vez. El pedido y el descuento de existencias se guardan conjuntamente antes de vaciar el carrito.',
 'La confirmación muestra una referencia corta y el recibo guardado. En el detalle puedes consultar el estado del pago de cada marca.'
 ],'En esta versión no hay pasarela de cobro: elegir un medio no cobra dinero. Pago recibido significa que la marca registró una recepción; no es una validación bancaria automática.','pedidos','Ver mis pedidos','usuario',['pedido','cancelaciones','datos']),
 article('pedido','compradora','Sigue tu pedido y consulta el detalle','Prendas, importes, pagos y envíos en un mismo lugar.','seguimiento estado en camino reparto entregado historial recibo descargar',[
 'Abre Mis pedidos desde Mi cuenta. Busca la referencia y pulsa Ver detalle para consultar las prendas, variantes, cantidades e importes guardados.',
 'El seguimiento tiene siete etapas: Confirmado, En preparación, Listo para salir, En camino, En destino, En reparto y Entregado.',
 'Cada marca tiene su propio envío. El estado general refleja el envío menos avanzado entre los que siguen activos.',
 'En el detalle también puedes consultar pagos, mensajes y solicitudes, y descargar el resumen. Si falta un dato de un pedido antiguo, aparece No registrado.'
 ],'Las etapas las actualiza la emprendedora desde Ventas; no hay conexión automática con transportistas. Consultar el seguimiento no modifica prendas, importes ni stock.','pedidos','Ver mis pedidos','usuario',['cancelaciones','mensajes','valoraciones']),
 article('cancelaciones','compradora','Cancelaciones y devoluciones','Envía una solicitud y consulta la respuesta de la marca.','solicitudes atencion reembolso reclamo cancelar devolver',[
 'Abre el detalle del pedido y elige la marca con la que necesitas atención. Explica el motivo y revisa las prendas incluidas antes de enviar.',
 'La cancelación se puede solicitar antes de que salga el envío; la devolución, cuando figure Entregado. La solicitud abarca las prendas de esa marca en el pedido.',
 'Sigue la respuesta en Mis solicitudes. Enviar una solicitud no la aprueba ni repone existencias por sí solo.',
 'La cancelación aprobada repone las unidades una sola vez. En una devolución, se reponen cuando la marca registra su recepción. Un reembolso registrado se consulta por separado.'
 ],'No se han definido plazos comerciales universales ni una política legal de devoluciones. La aplicación muestra las acciones habilitadas para ese pedido.','solicitudes','Ver mis solicitudes','usuario',['pedido','mensajes','pago']),
 article('mensajes','compradora','Habla con la marca sobre tu pedido','Conserva el contexto de la compra en cada conversación.','chat contacto consulta respuesta',[
 'En el detalle del pedido, abre los mensajes de la marca correspondiente. También puedes entrar desde Mensajes del pedido en Mi cuenta.',
 'Escribe tu consulta y envíala. Cada conversación pertenece al pedido y a esa marca; solo sus participantes pueden consultarla.',
 'Revisa las respuestas desde la misma cuenta. Abrir una notificación y leer una conversación son acciones distintas.'
 ],'Los mensajes se guardan en este navegador y origen. No se envían por WhatsApp ni correo; no hay un equipo de soporte externo conectado ni tiempos de respuesta garantizados.','mensajes','Abrir mensajes','usuario',['pedido','cancelaciones','datos']),
 article('valoraciones','compradora','Valora una prenda recibida','Comparte tu experiencia después de la entrega.','estrellas opinion reseña editar',[
 'En el detalle de una compra entregada, abre la valoración de la prenda habilitada.',
 'Elige de una a cinco estrellas y añade un comentario si lo deseas. Guarda para que aparezca en la ficha.',
 'Puedes editar tu valoración. Se conserva una opinión por cuenta y producto, aunque hayas comprado la prenda varias veces.'
 ],'Una compra cancelada no habilita una valoración. No se crean opiniones ni puntuaciones de relleno.','pedidos','Ir a mis pedidos','usuario',['pedido']),
 article('mi-marca','marca','Presenta y gestiona tu marca','Identidad, información y colección de tu emprendimiento.','logo portada editar eliminar restaurar rubro',[
 'Entra como emprendedora y abre Mi marca. Completa su departamento, provincia y distrito del Perú. Puedes elegir varios rubros: Ropa, Calzado y Accesorios; las categorías al publicar dependen de esa selección. Para quitar un rubro, pausa o retira antes sus productos activos. Utiliza imágenes de las que tengas permiso de uso.',
 'Edita tu identidad y revisa cómo se presenta la marca. Comprueba los datos antes de guardar.',
 'Si eliminas la marca, deja de aparecer con sus productos en el catálogo. Los pedidos y las ventas anteriores se conservan.',
 'Puedes restaurarla desde Mi marca. Sin una marca activa, puedes consultar tus productos y ventas anteriores; para publicar, crea o restaura tu marca.'
 ],'Las marcas de ejemplo del catálogo no se convierten en negocios afiliados por aparecer en la demostración.','mi-marca','Abrir Mi marca','emprendedor',['productos','ventas','publicaciones']),
 article('productos','marca','Publica y administra tus productos','Información, fotos y existencias por talla y color.','registrar editar variantes stock reponer pausar retirar inventario borrador',[
 'En Productos, elige Registrar producto. Completa nombre, categoría, estilo, precio, características y las variantes disponibles de ropa, calzado o accesorios para mujeres.',
 'Añade las fotos y revisa la vista previa. Una imagen de la prenda sola facilita entender la combinación. Publica cuando la información esté completa.',
 'Edita la información o repón unidades por variante desde Productos. No se admiten precios ni existencias negativos.',
 'Pausar o retirar oculta la prenda del catálogo; no borra los recibos anteriores. Cambiar un producto tampoco reescribe lo ya comprado.'
 ],'El carrito no descuenta existencias. El stock baja al guardar correctamente el pedido; reponer unidades vuelve a habilitar las variantes correspondientes.','productos','Gestionar productos','emprendedor',['mi-marca','ventas']),
 article('ventas','marca','Gestiona ventas, envíos y cobros','Distingue el importe vendido, los pagos y el envío.','pedido recibido registrar pago comprobante entrega historial dashboard',[
 'Abre Ventas. Filtra por pedido, producto o período y despliega una fila para consultar las prendas que corresponden a tu negocio.',
 'El importe vendido suma tus productos. El envío corresponde al pedido completo y se muestra por separado; no se confunde con ingresos propios.',
 'Avanza tu envío una etapa cada vez, hasta Entregado. Revisa el historial y los requisitos de la pantalla antes de confirmar.',
 'Registra un pago solo cuando corresponda una recepción. Medio elegido, cobro registrado y reembolso son datos diferentes; el dashboard los separa.'
 ],'Actualizar seguimiento o consultar ventas no cambia los importes ni descuenta stock otra vez. Solo puedes gestionar los envíos y cobros de tu negocio.','ventas','Abrir Ventas','emprendedor',['atencion-marca','productos']),
 article('atencion-marca','marca','Responde solicitudes y mensajes','Atiende cada caso desde el pedido de tu marca.','cancelacion devolucion recibida reembolso resolver consulta chat',[
 'En Mi cuenta, abre Solicitudes para revisar consultas, cancelaciones o devoluciones de tus pedidos. Abre el caso antes de decidir.',
 'Resuelve las consultas o aprueba/rechaza una solicitud con su respuesta. Una devolución aprobada queda esperando recepción.',
 'Registra la recepción de la devolución cuando corresponda: ahí se reponen las unidades. La cancelación aprobada ya las repone, sin duplicar.',
 'Si hay un pago recibido y corresponde un reembolso, registra ese movimiento por separado. Usa Mensajes del pedido para mantener la conversación con la compradora.'
 ],'No se transfieren fondos ni se solicitan datos bancarios desde estas acciones. Las decisiones y los movimientos quedan en el historial.','solicitudes','Gestionar solicitudes','emprendedor',['ventas','mensajes']),
 article('publicaciones','marca','Comparte novedades de tu marca','Prepara borradores y publica colecciones o anuncios.','promocion noticia archivar restaurar portada',[
 'Desde Mi marca o Mi cuenta, abre Novedades de mi marca y crea una publicación.',
 'Escribe título y mensaje. Puedes vincular hasta cuatro productos activos de tu marca y usar la foto de uno como portada.',
 'Guarda un borrador privado o publica. Puedes editar la publicación, archivarla y restaurarla como borrador.',
 'Las compradoras ven las publicaciones de marcas activas y pueden abrir sus prendas y colección.'
 ],'Una promoción escrita no cambia precios ni aplica descuentos automáticamente. Publicar tampoco envía correos ni notificaciones push.','novedades','Gestionar novedades','emprendedor',['mi-marca','productos']),
 article('perfil','cuenta','Tu cuenta y tus preferencias','Personaliza tus combinaciones sin perder lo guardado.','sesion iniciar contraseña tallas presupuesto estilos dos perfiles cerrar',[
 'Una cuenta puede usar el perfil de usuaria y el de emprendedora. Cambia entre ellos desde Mi cuenta; el contenido privado pertenece a la cuenta que inició sesión.',
 'Como usuaria, abre Mi perfil para editar nombre, preferencias, ocasiones, tallas y presupuesto. Guarda los cambios para aplicarlos al creador de outfits.',
 'Si ya tienes sesión, entrar a la dirección principal abre tu inicio correspondiente. Cerrar sesión permite acceder con otra cuenta.',
 'En un equipo compartido, cierra sesión al terminar. No compartas tu contraseña. Esta versión no incluye recuperación por correo.'
 ],'Cambiar de perfil no borra tus outfits ni pedidos. Las guías se pueden leer sin cambiar el perfil activo.','perfil','Abrir Mi perfil','usuario',['datos','uso']),
 article('novedades','cuenta','Favoritos, marcas seguidas y avisos','Vuelve a lo que te inspira y revisa la actividad de tu cuenta.','notificaciones campana lectura seguir favoritas outfits',[
 'Guarda o retira prendas en Favoritos; tus outfits guardados están en Mis outfits. Las listas se mantienen separadas por cuenta.',
 'En Marcas locales, sigue las que te interesen. En Novedades puedes filtrar por tus marcas seguidas.',
 'La campana y Notificaciones reúnen actividad de pedidos, envíos, pagos, solicitudes y mensajes de tu perfil. Puedes filtrar y marcar avisos como leídos.'
 ],'Seguir una marca no suscribe correos ni campañas externas. Leer un aviso no confirma pagos, entregas ni lectura de la conversación.','marcas','Descubrir marcas',null,['perfil','publicaciones']),
 article('datos','cuenta','Privacidad y conservación de datos','Conoce dónde se guarda la información de esta versión.','privacidad almacenamiento navegador local historial borrar recuperar seguridad',[
 'Cuentas, preferencias, prendas guardadas y datos comerciales se conservan en el navegador para esta dirección. No se sincronizan con otro dispositivo o navegador.',
 'Borrar los datos del sitio, cambiar de navegador o usar navegación privada puede dejar esos registros fuera de alcance. Recargar la página conserva lo que se guardó correctamente.',
 'La contraseña se almacena mediante una derivación criptográfica, no como texto visible. La separación de cuentas es local; no sustituye la seguridad de un servicio con servidor.',
 'No incluyas documentos sensibles, información bancaria ni contraseñas en mensajes, fotos o solicitudes. Las descargas de resumen quedan como archivos en tu equipo.'
 ],'Esta explicación describe el funcionamiento actual; no es una política legal de privacidad para un servicio en producción. No hay publicidad ni pasarela de pagos conectadas.','ayuda/uso','Leer información de uso',null,['perfil','pago']),
 article('uso','cuenta','Información de uso de Outfitly','Qué puedes hacer y cómo interpretar la información.','ayuda reglas demo informacion soporte problemas error',[
 'Outfitly conecta el descubrimiento de moda femenina con las colecciones de marcas locales. Puedes explorar sin cuenta y acceder para guardar outfits o gestionar tu negocio.',
 'Las sugerencias se basan en reglas, no en un probador ni en IA externa. Precios y disponibilidad se consultan en cada producto; los datos del catálogo inicial son referenciales.',
 'Pedidos, cobros registrados, mensajes y seguimiento funcionan dentro de esta versión local. No se ejecutan cobros reales ni se transmiten órdenes a transportistas.',
 'Si aparece un error al guardar, conserva los datos del formulario y revisa el mensaje. No borres los datos del sitio para intentar arreglarlo. Antes de repetir una compra, consulta Mis pedidos.'
 ],'Para un problema de compra usa el detalle del pedido, Solicitudes o Mensajes de la marca. No hay un canal general de soporte conectado en esta versión.','ayuda','Volver al centro de ayuda',null,['pedido','datos'])
]);
const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function findHelp(query='',audience='todas'){
 const words=normalize(query).slice(0,160).split(/\s+/).filter(Boolean);
 return helpArticles.filter(a=>(audience==='todas'||a.audience===audience)&&words.every(w=>normalize([a.title,a.summary,a.keywords,...a.steps,a.note].join(' ')).includes(w)));
}
export function helpDestination(article,role){
 if(!article.role||article.role===role)return {href:'#'+article.route,label:article.label,note:''};
 if(!role)return {href:'#ingresar-'+article.role,label:'Ingresar como '+(article.role==='usuario'?'usuaria':'emprendedora'),note:'Inicia sesión para abrir esta función. Puedes seguir leyendo sin una cuenta.'};
 return {href:'#'+(role==='usuario'?'usuario':'emprendedor'),label:'Ir a Mi inicio',note:'Esta función corresponde al perfil de '+(article.role==='usuario'?'usuaria':'emprendedora')+'. Cambia de perfil desde Mi cuenta para abrir '+article.label.replace(/^(Abrir |Ir a |Ver |Gestionar )/,'')+'.'};
}
