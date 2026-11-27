# Outfitly — ejecución y exposición

## Chat flotante · 18/11/2026

Recargar Outfitly y pulsar el botón flotante: abre una ventana pequeña sobre la página. Los tres puntos ofrecen «Abrir chat completo» y «Eliminar chat» (con confirmación). Ambas vistas comparten mensajes; cerrar conserva también lo que estabas escribiendo en esa página.

Al enviar, aparece «Escribiendo…» durante 1.2–2 segundos; después llega una única respuesta. Se recupera el envío pendiente tras F5 al abrir el asistente y puede continuarse entre ambas vistas. El chat sigue usando reglas locales. No se añadieron servicios ni dependencias.

Ejecutar `npm start` desde `outfitly-demo`; abrir http://localhost:4173. Comprobar con `npm run check` y `npm test` (29 archivos aprobados, 21 escenarios específicos del asistente). Código principal: `dist/asistente/conversacion.js`, `vista.js`, `asistente.css`, `dist/app.js` y `dist/index.html`. [Revisión y capturas de computadora/celular](artifacts/chat-flotante-2026-11-18/REVISION.md).

## Asistente de estilo · 18/11/2026

Ejecutar `npm start` desde `outfitly-demo` y abrir http://localhost:4173/#asistente. También está en el botón flotante, Mi inicio y el menú de cuenta de usuaria.

Escribir «Tengo una entrevista de trabajo, ¿qué me recomiendas vestir?» o «Necesito ir a la universidad». Añadir «talla M», «calzo 38», «máximo S/ 250» y «hace frío». El chat mantiene contexto, pide aclaraciones y ofrece prendas del catálogo cuando las preferencias permiten una combinación. «Ver mi outfit» continúa al creador para guardar o elegir qué comprar. Sin sesión abre el recorrido público con el acceso existente.

Primera versión de asesoría por consejos y reglas locales, sin IA generativa ni coste/API externa. Conversación limitada a la pestaña y separada por cuenta; cambios del chat no modifican el perfil. El tiempo indicado orienta consejos, sin filtrar o certificar materiales. «Cómo te aconsejamos» detalla el alcance.

Código principal: `dist/asistente/conversacion.js`, `vista.js`, `asistente.css`, integración en `dist/app.js`, navegación/cuenta e inicio de usuaria. Verificar con `npm run check` y `npm test`: 29 archivos aprobados, incluidos 16 escenarios del asistente. [Revisión y capturas](artifacts/asistente-2026-11-18/REVISION.md).

## Ubicaciones del Perú y marcas con varios rubros · 11/11/2026

Ejecutar desde `outfitly-demo`: `npm start`, abrir http://localhost:4173. Comprobar con `npm run check` y `npm test`.

1. Emprendedora → Mi marca: elegir departamento, provincia y distrito; marcar Ropa y Calzado; guardar y recargar. Se mantienen ambas selecciones y los productos existentes.
2. Registrar producto: aparecen categorías de ropa y calzado, sin accesorios. Cada producto conserva una categoría concreta. Intentar quitar Ropa con una blusa activa debe mostrar el bloqueo sin guardar.
3. Usuaria → Mi perfil: ubicación opcional, dependiente y guardable; cambiar ubicación no modifica estilos/tallas/presupuesto. Las ciudades anteriores se muestran para completar, sin asignar distrito automáticamente.
4. Entrega: precarga ubicación del perfil y permite cambiarla para ese pedido. Cambiar departamento vacía provincia/distrito; no se confirma hasta completar ubicación válida, dirección y pago. La entrega guardada aparece en detalle, confirmación y resumen descargable; pedidos históricos conservan ciudad y totales.

Referencia territorial INEI edición 2022, incluida localmente: `dist/ubicacion/FUENTE.md`. Sede no equivale a cobertura de envío; no se añaden zonas ni tarifas. Revisión y capturas en `artifacts/peru-rubros-2026-11-11/REVISION.md`.

## Revisión del profesor 4 — Volver al outfit anterior (11/11/2026)

En el resultado público y Crea tu outfit: genera A → Probar otra combinación B → Volver al outfit anterior A. El botón aparece al haber una propuesta anterior, con contador. También permite volver después de sustituir una prenda. El historial temporal conserva hasta diez propuestas de esa búsqueda y se recupera al recargar; en el creador privado está separado por cuenta/pestaña e identidad de edición. Una búsqueda nueva lo reinicia.

La recuperación revisa IDs, variante, talla/color, ocasión/estilos, stock, precios y presupuesto; avisa del precio actualizado o mantiene la actual si no puede recuperar la anterior. Comparar no guarda outfits ni descuenta stock. Guardar repetidamente conserva un único ID, incluso al recargar.

Ejecutar desde esta carpeta: `npm start`, luego `http://localhost:4173/`. Validación: `npm run check` y `npm test`, 27 archivos aprobados. Código principal: `dist/outfits/historial.js`, `recorrido.js`, `pasos.js`, `dist/usuario/creador.js`, `experiencia.css` y `dist/app.js`. [Pruebas y capturas](artifacts/outfit-anterior-2026-11-11/REVISION.md).

## Revisión del profesor 1 — Estilos según ocasión (11/11/2026)

En el recorrido sin sesión y Crea tu outfit, los estilos dependen de la ocasión: Entrevista ofrece Elegante/Minimalista; Playa ofrece Verano/Boho. Cambiar de ocasión conserva los compatibles, explica los retirados y exige al menos uno. Las alternativas y reemplazos respetan la misma ocasión, tallas, existencias y presupuesto. No se modifican las preferencias generales, los outfits históricos ni las compras.

Ejecuta `npm start` y abre `http://localhost:4173/`. Prueba Graduación → Elegante + Fiesta → Atrás → Entrevista: Fiesta se retira y Elegante continúa marcado. Cambia a Playa: quedan cero y se pide una selección nueva. Repite con sesión en Crea tu outfit y revisa que las tallas y el presupuesto escritos se mantengan. `npm run check` y `npm test`: 26 archivos aprobados.

Código: `dist/outfits/estilos-ocasion.js`, `recomendador.js`, `alternativas.js`, `preguntas.js`, `recorrido.js`, `dist/usuario/creador.js`, `preferencias.js` y su integración en `dist/app.js`. Matriz completa y criterio: PRODUCT_SPEC.md. [Revisión y capturas](artifacts/estilos-ocasion-2026-11-11/REVISION.md).

## Paso 34 — Ayuda e información de uso

Abre `http://localhost:4173/#ayuda` con `npm start` desde esta carpeta. También está en Mi cuenta y en el pie de página. Hay 17 guías para compradoras, emprendedoras y cuenta/uso; se puede buscar, combinar audiencia/texto, abrir artículos por enlace y saltar a la función apropiada para la sesión.

Prueba rápida: buscar `DEVOLUCIÓN` + Para mi marca; limpiar; buscar un término inexistente y recuperar todos los temas; abrir una guía y recargar; entrar desde Mi cuenta con ambos perfiles; consultar sin sesión. En el registro, Información de uso/Privacidad → Leer guía completa abre otra pestaña y conserva el formulario original. No se crea una cuenta al consultar esa información.

`npm run check` y `npm test`: 25 archivos aprobados, nueve escenarios de ayuda. Diseño revisado en computadora, laptop, tableta y celular (hasta 320 px). Ayuda no añade almacenamiento ni altera compras, stock, outfits, avisos o preferencias. No hay soporte externo ni nuevas reglas legales o de cobro. Código principal: `dist/public/ayuda-contenido.js`, `ayuda.js`, `ayuda.css`; integración en `dist/app.js`, `dist/index.html`, menú de cuenta y acceso. Evidencias y guion: [Revisión del paso 34](artifacts/paso-34-2026-10-21/REVISION.md).

## Paso 33 — Novedades de la marca

Implementada la gestión propia de novedades: crear, guardar borrador, publicar, editar, archivar y restaurar como borrador. Editor con vista previa, título/mensaje/tipo, hasta cuatro prendas de su marca y portada opcional tomada de una de ellas. Tabla compacta en computadora y filas en celular; filtros móviles plegables. Compradoras y visitantes consultan solo lo publicado, con búsqueda/tipo/marca, marcas seguidas por cuenta, detalle y enlaces a prendas/colección. Accesos desde Mi cuenta, Mi marca, Marcas locales y tienda; se mantiene la navegación principal.

**Ejecutar/probar:** `npm start` desde `outfitly-demo`; abrir `http://localhost:4173`. Emprendedora: **Mi cuenta → Novedades de mi marca → Crear novedad** (también desde Mi marca). Guardar borrador, recargar, publicar y abrir como compradora en **Mi cuenta → Novedades de marcas** o desde Marcas locales. Probar filtros, archivo/restauración y enlace de edición con otra cuenta. `npm run check` y `npm test`: aprobados, 24 archivos y diez escenarios nuevos.

**Archivos:** `dist/marcas/novedades-datos.js`, `novedades.js`, `novedades-editor.js`, `novedades.css`; integración en `dist/app.js`, navegación/cuenta, directorio de marcas y tienda; `tests/novedades.test.mjs`. Misma arquitectura JavaScript modular, sin dependencias adicionales. Registro separado `outfitly-brand-news-v1`, alta idempotente y revisión de edición; conserva catálogo, pedidos, stock, perfiles y lectura de avisos. Borrador solo en su cuenta; contenido público excluye metadatos de propietaria.

Persistencia local por navegador/origen, sin push/correo, campañas, estadísticas inventadas o descuentos automáticos. Solo fotos existentes de productos propios; borradores pueden ser incompletos. Sin preguntas bloqueantes; producción/moderación/programación requieren definición posterior. [Revisión, decisiones y capturas](artifacts/paso-33-2026-10-21/REVISION.md). Pendiente: paso 34.

## Paso 32 — Mi perfil y preferencias

Implementado el rediseño y guardado de `#perfil`: datos personales, tarjetas de estilos con descripción/contador, ocasiones e inicial, tallas y presupuesto opcional. Resumen lateral en computadora e inferior en celular/tableta, acciones de guardar/descartar y protección de cambios pendientes. Las preferencias nuevas se aplican al siguiente outfit; las respuestas antiguas del creador no las ocultan. Identidad y preferencias llevan revisiones separadas, con bloqueo de formulario desactualizado y compatibilidad de cuentas/tallas existentes.

**Probar:** ejecutar `npm start` desde `outfitly-demo`, abrir `http://localhost:4173`, ingresar como usuaria y elegir **Mi cuenta → Mi perfil**. Editar estilos/ocasiones/tallas/presupuesto, guardar, F5 y abrir **Crea tu outfit**. Probar salir con cambios, cargar una versión editada desde otra pestaña y comprobar otra cuenta. `npm run check` y `npm test`: aprobados en 23 archivos; diez escenarios nuevos, además de los siete de perfil existentes.

**Archivos principales:** `dist/usuario/perfil.js`, `perfil-preferencias.css`, `perfil-editor.js`, `preferencias.js`, `dist/auth/cuentas.js`, integración en `dist/app.js`/`creador.js` y `tests/perfil-preferencias.test.mjs`. Se mantiene JavaScript modular, sin nuevas dependencias. Cuenta guardada en una escritura; revisión de preferencias invalida cachés antiguas sin tocar recibos, outfits ni existencias. Datos locales por navegador/origen; sin cambios de contraseña ni servicios externos. No hay preguntas bloqueantes; backend/seguridad del correo siguen pendientes para producción.

QA de computadora, laptop, tableta y celulares 390/320 px, dos cuentas, guardado/recarga, validación, generación de outfits, conflicto y conservación de seis outfits/siete pedidos de la cuenta de ensayo. Ver [revisión y capturas](artifacts/paso-32-2026-10-21/REVISION.md). Próximos: pasos 33 y 34.

## Paso 31: Notificaciones (21/10/2026)

Implementado `#notificaciones` para compradora y emprendimiento, con campana/contador y acceso en Mi cuenta. Solo actividad guardada del perfil: pedidos, envíos, pagos, solicitudes, mensajes de contraparte y valoraciones de sus propias prendas para la marca. Filas compactas blancas/rosa, iconos pasteles por tipo, búsqueda, Todas/Sin leer, filtros con tipos presentes y paginación. Lectura individual/masiva persistente sin alterar recibos ni stock.

**Ejecutar:** desde `outfitly-demo`, `npm start`; abrir `http://localhost:4173` y recargar para cargar los módulos nuevos. Mantener el mismo origen para conservar cuentas y datos. **Acceso:** campana de la cabecera o Mi cuenta → Notificaciones. Buscar marca/prenda/referencia, filtrar tipo o sin leer, abrir el destino o marcar leído. «Marcar todas como leídas» cubre el conjunto de hasta 300 avisos del centro, incluidas sus páginas y tipos; no marca automáticamente avisos futuros.

**Guion:** ingresar como compradora, mostrar un aviso de envío y abrir recibo; consultar una resolución y un mensaje. Marcar uno/todos y recargar para mostrar persistencia. Cambiar a la propietaria de la marca: lista diferente con pedidos, solicitudes, mensajes y valoración; abrir una venta o valoración. Marcar avisos de chat como leídos y comprobar que el chat conserva su propio sin leer hasta entrar en él. Enviar un mensaje de ensayo desde la marca y volver como compradora: aparece exactamente un aviso nuevo. En dos pestañas de la misma cuenta/perfil, mantener una búsqueda y marcar desde otra; lectura y contador se actualizan sin borrar consulta. Revisar la otra cuenta/marca: no debe mostrar avisos ajenos.

**Validación:** `npm run check` y `npm test`: **22 archivos aprobados**, diez escenarios nuevos. Revisión visual en 1440×900, 1366×768, 1366×625, 768×1024, 390×844 y 320×740. Lucía: 24 avisos, uno nuevo sin leer después del sexto mensaje de ensayo en OF-5DTKVAJMBH. Panel 22: ocho avisos propios, sin leer cero; otra compradora tres y Nativa cuatro propios. Se conservan siete pedidos/seis outfits de Lucía, dos pedidos de la otra cuenta, 23 unidades de Panel 22 y los importes. [Recorrido y capturas](artifacts/paso-31-2026-10-21/REVISION.md).

**Archivos principales:** `dist/pedidos/notificaciones-datos.js` (proyección/lectura), `notificaciones.js` (vista), `notificaciones.css` (diseño), integración en `dist/app.js`, `dist/emprendedor/publicaciones.js`, `dist/auth/navegacion.js`, `menu-cuenta.js`, `dist/index.html` y `tests/notificaciones.test.mjs`. Sin dependencias nuevas.

**Decisiones y límites:** lectura en clave independiente por cuenta/perfil, IDs estables derivados del origen y combinación de lecturas actuales entre pestañas. No duplica pedidos, no cambia importes/stock ni marca mensajes al leer solo el aviso. El histórico conocido aparece sin leer al estrenar el centro. Últimos 300 avisos, 15 por página y máximo técnico de 10,000 lecturas por perfil; historiales originales intactos. Continúa local por navegador/origen, sin push/correo/servicios externos. Backend, canales, retención y preferencias de notificación requieren definición para producción; no hay preguntas bloqueantes para el alcance implementado. Siguiente paso: 32 Mi perfil y preferencias.

## Paso 30: Valoración de la prenda (21/10/2026)

Implementados formulario de valoración y opiniones en ficha de producto. Foto/variante de la compra, estrellas accesibles y claramente seleccionadas, comentario opcional/contador, edición y confirmación. Promedio y distribución calculados con opiniones guardadas; sin reseñas precargadas. Blanco, vino y rosa, contexto lateral en escritorio y compacto arriba en celular.

**Ejecutar:** desde `outfitly-demo`, `npm start`; abrir `http://localhost:4173` (conservar este origen para usar las mismas cuentas/datos). Recargar para cargar los módulos actualizados. **Probar:** Mi cuenta → Mis pedidos → Ver detalle de una compra entregada → Valorar esta prenda (junto a la prenda) o Valorar prendas (al final). Seleccionar prenda, de 1 a 5 estrellas, comentario opcional y Guardar valoración. Tras confirmar, Ver ficha de la prenda → enlace de puntuación abre las opiniones. Sin entrega no se ofrece formulario; compras canceladas no permiten valorar.

**Guion de exposición:** mostrar una opinión de ensayo, recargar y editar a cuatro estrellas; comprobar que permanece UNA valoración en ficha. Consultarla desde otra cuenta: puede leer el texto público como «Compradora», pero no editarlo. Comparar pedidos/importes e inventario. En celular, seleccionar estrellas, escribir, desplazarse hasta Guardar y mostrar confirmación. Abrir dos pestañas con la misma opinión, actualizar una e intentar guardar la otra: el error conserva el texto y pide revisar la versión actual. Reabrir desde el recibo para cargarla; los borradores sin guardar no se prometen tras F5.

**Pruebas:** `npm run check` y `npm test`: **21 archivos aprobados**, nueve escenarios nuevos de valoración. QA en 1440×900, 1366×768, 1366×625, 768×1024, 390×844 y 320×740. Opinión final de ensayo 4/5 en Blusa Rubí; Lucía conserva siete pedidos/seis outfits, otra cuenta dos pedidos, Panel 22 conserva 23 unidades y dos ventas/los mismos importes. [Resultados y capturas](artifacts/paso-30-2026-10-21/REVISION.md).

**Archivos principales:** `dist/usuario/valoracion.js`, `valoracion.css`, `dist/pedidos/valoraciones-datos.js`, `dist/emprendedor/publicaciones.js`, `dist/pedidos/recibo.js`, integración en `dist/app.js`, `usuario/atencion.js`, `pedidos.js`, `descubrimiento.js` e `index.html`; `tests/valoraciones.test.mjs`. Sin dependencias nuevas.

**Decisiones y límites:** se reutiliza `orders[].reviews` y se amplía sin migración destructiva con primera fecha conocida/revisión. Una opinión editable por cuenta/producto, entrega por marca, reintento idéntico sin escritura y conflicto entre pestañas protegido. El alias y la proyección pública omiten identidad y datos privados del recibo. Solo datos del navegador/origen actual, sin backend ni publicación externa. Moderación, respuesta de marca, adjuntos y políticas de contenido requieren definición para producción; sin preguntas bloqueantes para esta pantalla. Siguiente paso: 31 Notificaciones.

## Paso 29: Mensajes del pedido (21/10/2026)

Implementada bandeja/chat por pedido y marca para compradora y emprendimiento. Diseño adaptable blanco, vino y rosa, búsquedas y sin leer, autor/fecha, lectura registrada, contexto con prendas/importe y acceso al recibo. Borradores recuperables al recargar la pestaña y conservación ante actualizaciones. Enviar/reintentar no duplica mensajes ni afecta pagos, etapas, solicitudes o stock.

**Ejecutar:** desde `outfitly-demo`, `npm start`; abrir `http://localhost:4173`. Acceder con una cuenta existente. **Compradora:** Mi cuenta → Mensajes del pedido, o Mis pedidos → Ver detalle → Mensajes del pedido / Escribir a la marca. **Emprendimiento:** Ventas → Mensajes, o abrir el pedido y pulsar Mensajes del pedido. También hay acceso desde Contacto y Solicitudes. En un pedido multimarcas, elige el hilo de la marca correspondiente. Escribir y pulsar Enviar mensaje; verificar autor/fecha y Guardado después de confirmar almacenamiento.

**Guion:** escribir un borrador, F5 y enviarlo; cerrar sesión e ingresar como propietaria de la marca, mostrar sin leer y responder. Volver como compradora, consultar respuesta y lectura, abrir contexto y recibo. Probar el flujo en celular con regreso a Conversaciones. Entrar como otra marca y probar el mismo enlace: no debe aparecer texto ajeno. Para comprobar actualización local, abrir dos pestañas de la misma cuenta, mantener un borrador en una y enviar desde otra; el borrador debe permanecer.

**Validación:** `npm run check` y `npm test`: **20 archivos aprobados**, diez escenarios de mensajes. QA en 1440×900, 1366×625, 768×1024, 390×844 y 320×740; dos cuentas y dos perfiles comerciales. Cinco mensajes de ensayo en OF-5DTKVAJMBH; stock total 23 y recibo 104.90 conservados. Lucía mantiene siete pedidos/seis outfits; Nativa Taller no ve mensajes de Panel 22 y conserva sus cuatro ventas. [Recorrido y capturas](artifacts/paso-29-2026-10-21/REVISION.md).

**Archivos principales:** `dist/pedidos/mensajes-datos.js`, `mensajes.js`, `mensajes.css`, `dist/emprendedor/publicaciones.js`, `dist/app.js`, navegación/menú y accesos de Pedidos/Ventas/Solicitudes; `tests/mensajes.test.mjs`. Sin dependencias nuevas.

**Alcance:** texto sin adjuntos ni edición/eliminación. Límite técnico de 1,000 caracteres, 100 mensajes por marca/pedido y 500 por pedido. «Leído» se registra cuando la contraparte abre el hilo o marca explícitamente los mensajes nuevos; ver el listado no lo confirma. Una marca sin cuenta vinculada conserva contexto/histórico y no ofrece envío. Datos del mismo navegador/origen; no se envían mensajes a otros dispositivos ni se integran servicios externos. Los borradores viven en la pestaña (sessionStorage). Producción requiere backend/retención/autorización. Siguiente paso pendiente: 30 Valoración de la prenda.

## Paso 28: Solicitudes de cancelación y devolución (21/10/2026)

Implementadas solicitudes completas por marca, revisión y respuesta, historial, cancelación antes de despacho, devolución después de entrega, registro de recepción y reembolso separado. Pantalla compartida: filas/acordeón, estados pasteles, filtros compactos y diseño adaptable; sin cambios de stack ni dependencias nuevas.

Ejecutar desde `outfitly-demo`: `npm start`, abrir `http://localhost:4173`. Compradora: **Mis pedidos → Ver detalle → Solicitar atención**; revisar marca/prendas, elegir tipo, escribir motivo, confirmar alcance y enviar. Consultar desde **Mi cuenta → Mis solicitudes**. Emprendimiento: **Ventas → Solicitudes**, o atajos del dashboard. Abrir el caso, revisar prendas/motivo, responder y confirmar resolución. La cancelación aprobada repone y detiene el envío; la devolución aprobada espera recepción y repone solo al registrarla. Un reembolso de productos ya pagados se registra aparte, con referencia; no transfiere dinero.

Guion de demostración: usar un pedido sin despachar y otro entregado. Solicitar cancelación/devolución como compradora; cambiar a la propietaria, responder y mostrar diferencias de stock entre aprobar y recibir. Registrar un reembolso de ensayo identificado como tal. Recargar como compradora, mostrar respuestas/fechas e importes originales. Verificar que otra marca no vea los casos. En celular, usar Buscar y filtrar y abrir el acordeón. No se agregan compras ni se eliminan pedidos anteriores para esta prueba.

Validación: `npm run check` y `npm test`, **19 archivos aprobados**. Nuevos casos cubren propiedad, doble envío/resolución/reposición, variantes exactas, varias prendas, rechazo, despacho concurrente, datos antiguos, cuotas/errores de guardado, archivo de marca/producto y reembolso. QA en 1440×900, 1366×625, 768×1024, 390×844 y 320×740. Stock de Panel 22: 21 → 23; recibos 104.90/84.90 conservados; Lucía mantiene siete pedidos/seis outfits. Nativa Taller conserva cuatro ventas y no ve solicitudes ajenas. [Recorrido y capturas](artifacts/paso-28-2026-10-21/REVISION.md).

Archivos principales: `dist/pedidos/solicitudes-datos.js`, `solicitudes.js`, `solicitudes.css`, `dist/emprendedor/publicaciones.js`, `ventas.js`, `resumen.js`, `dist/usuario/pedidos.js`, `dist/app.js`, navegación/menú y `tests/solicitudes.test.mjs`.

Alcance: todas las prendas de una marca por pedido, sin parciales; reembolso de productos, envío separado y sin política comercial inventada. Si falta la variante original, no se realiza reposición parcial: se debe restaurar primero. Persistencia local del mismo navegador/origen; no hay sincronización de servidor ni validación financiera/física. Detalles y preguntas comerciales en `docs/BUSINESS_RULES.md` y `docs/OPEN_QUESTIONS.md` del repositorio. Paso 29 todavía pendiente.

## Paso 27: Ventas (21/10/2026)

Tabla compacta y acordeón con prendas, seguimiento y pagos por marca. Filtros por referencia/prenda/talla/color, período, estado de envío, pago, producto en el pedido y marcas propias. Indicadores separados de importe de pedidos, cobros recibidos, pagos pendientes y pedidos/unidades; análisis semanal y actividad plegados bajo el listado. Exportar reporte descarga todas las líneas propias filtradas en CSV, con importes del recibo y envío excluido.

Para ejecutar: desde `outfitly-demo`, `npm start`; abrir `http://localhost:4173`, ingresar como emprendimiento → Ventas. Abrir Ver detalle; en Pago de tus productos, desplegar Confirmar recepción, elegir el medio recibido, añadir referencia si se desea y marcar la declaración antes de Registrar pago recibido. El importe corresponde a sus productos y el envío permanece separado. Avanzar los estados uno a uno hasta Entregado; después puede adjuntarse una foto JPG/PNG/WebP de hasta 3 MiB. Consultar/descargar el archivo desde el mismo pedido. Las actualizaciones no descuentan stock otra vez.

Guion de exposición: mostrar importe de pedidos frente a cobros/pendientes; filtrar un pedido; abrir prendas; registrar un pago ya recibido; enseñar fecha e historial y conservar el medio elegido originalmente. Avanzar el envío, adjuntar una imagen de ensayo y recargar. Entrar con la compradora → Mis pedidos → Ver detalle: comprobar pago, siete etapas, archivo e importes. Entrar con otra emprendedora: sus ventas no contienen información ajena. Mostrar Exportar reporte y conservar pedidos/inventario anteriores.

Validación: `npm run check` y `npm test`, 18 archivos aprobados. QA en computadora 1440×900, laptop 1366×625, tablet 768×1024 y celular 390×844/320×740. OF-5DTKVAJMBH terminó Entregado y con S/ 89.90 registrado por Plin (elección inicial Yape), total guardado S/ 104.90. El adjunto de ensayo volvió a abrir tras F5 y desde la compradora. Panel 22 mantuvo 21 unidades; Lucía mantuvo siete pedidos/seis outfits y Nativa Taller sus cuatro ventas. [Recorrido y capturas](artifacts/paso-27-2026-10-21/REVISION.md).

Archivos principales: `dist/emprendedor/ventas.js`, `ventas.css`, `publicaciones.js`, `dist/pedidos/pagos.js`, `comprobantes.js`, `recibo.js`, `dist/usuario/pedidos.js`, `dist/app.js` y `tests/ventas-gestion.test.mjs`. Sin dependencias nuevas. El pago es un registro manual, sin servicio financiero. Los nuevos archivos viven en IndexedDB del mismo navegador/origen; se guardan metadatos pequeños junto al pedido. No hay sincronización de servidor ni archivos entre dispositivos.

## Paso 26: Editar producto (21/10/2026)

Desde **Productos → Editar** se abre una página completa con datos precargados, cuatro bloques, vista previa y acciones visibles. Permite cambiar información/precio, tallas/colores/stock, ocasiones y fotos; reemplazar, ordenar o elegir portada. Resumen de cambios, Cancelar, Restablecer datos guardados y protección al salir. El catálogo cambia después de guardar; los pedidos anteriores conservan su recibo. Una edición desactualizada se bloquea y ofrece cargar la versión actual.

Para ejecutar: desde `outfitly-demo`, `npm start`; abrir `http://localhost:4173`, ingresar como emprendimiento, entrar en Productos y pulsar Editar. Cambiar precio, consultar el resumen, guardar y recargar; luego comprobar el catálogo desde otra cuenta y el precio original de su pedido. Probar cancelar, restablecer, precio/stock negativos, retirada de una talla/color y abrir el mismo editor en dos pestañas: guardar en una debe bloquear la antigua sin borrar lo escrito.

Validación: `npm run check` y `npm test` aprobados (17 archivos). Revisión de computadora 1440×1000, laptop 1366×768, celular 390×844 y 320×740. Dos cuentas: catálogo mostró S/ 95.90, el recibo anterior conservó S/ 89.90 y total S/ 104.90; siete pedidos y el inventario de la otra marca permanecieron intactos. Datos temporales del producto de prueba restaurados al terminar. [Recorrido y capturas](artifacts/paso-26-2026-10-21/REVISION.md).

Archivos principales: `dist/emprendedor/edicion.js`, `edicion-datos.js`, `edicion.css`, `registro.js`, `publicaciones.js`, `dist/app.js`, `dist/auth/navegacion.js` y `tests/edicion-producto.test.mjs`. Sin dependencias nuevas. Se mantiene almacenamiento local: las ediciones no guardadas viven en memoria y la comparación de versiones no reemplaza concurrencia/autenticación de servidor.

## Paso 25: Registrar producto (21/10/2026)

Formulario organizado por bloques, vista previa adaptable, descripción opcional, varias fotos y portada, ocasiones, tallas y colores con existencias independientes. Guardar borrador conserva datos/fotos por cuenta y marca en este navegador, incluso incompleto; publicar valida y añade una sola publicación. Se conserva la compatibilidad con productos y pedidos anteriores y se actualizan ficha, filtros, carrito, compras desde outfits, reposición y recibos para usar la variante exacta.

Para probar: desde `outfitly-demo`, ejecutar `npm start`, abrir `http://localhost:4173`, ingresar como emprendimiento y entrar en **Productos → Registrar producto**. Completar información; escribir tallas y colores separados por comas; registrar unidades; elegir ocasiones; adjuntar fotos de la prenda sola o una referencia compatible. Guardar borrador, recargar y verificar su recuperación. Publicar y comprobar el producto en Explorar desde una cuenta compradora. Solo confirmar el pedido descuenta la combinación elegida.

Validación: `npm run check` y `npm test` pasan (16 archivos, incluido `tests/registro-producto.test.mjs`). QA visual: escritorio 1440×1000/laptop 1366×768 y celulares 390×844/320×740, sin desbordamiento. Prueba local: nueva Blusa Rubí a S/ 89.90; compra de Borgoña M dejó esa combinación en 0, mantuvo los demás stocks y conservó seis pedidos anteriores. Pedido nuevo OF-5DTKVAJMBH, total S/ 104.90. Recorrido y capturas: [evidencias](artifacts/paso-25-2026-10-21/REVISION.md).

Archivos principales: `dist/emprendedor/registro.js`, `registro-datos.js`, `registro.css`, `publicaciones.js`; integración en `dist/app.js`, `dist/catalogo/variantes.js` y módulos de compra. Sin dependencias nuevas. Límites locales: 5 fotos, 1 MiB por archivo y unos 2 MiB de adjuntos; 8 colores/12 tallas. Las fotos son generales del producto y los borradores no se sincronizan entre dispositivos.

## Paso 24: Productos del emprendimiento (21/10/2026)

Catálogo propio en tarjetas o lista, búsqueda por nombre/categoría/estilo/material/características, categoría y talla propias, publicación y existencias, precio, seis órdenes y páginas de doce productos. Indicadores globales y alertas por talla reales. En celular, búsqueda visible y filtros secundarios plegables con contador. Fotos completas, acciones compactas y blanco/vino/rosa.

Desde `outfitly-demo`, ejecutar `npm start` y abrir `http://localhost:4173`. Entrar como emprendedor → Productos. Probar búsqueda, filtros, precios inválidos y Limpiar; cambiar orden/vista. Pulsar una talla abre reposición con esa talla seleccionada; Editar abre el editor existente. Más → Pausar oculta el producto; Volver a publicar lo recupera. Retirar solicita confirmación y se recupera en Publicación → Retirados. Si estaba pausado antes del retiro, se restaura pausado. Sin marca se puede abrir Productos y preparar el registro; una marca eliminada ofrece restaurar.

Pruebas: `npm run check` y `npm test`, quince archivos aprobados. Nuevos casos: filtros/privacidad, paginación estable, estados persistentes, carritos anteriores bloqueados, idempotencia del recibo, conservación de precios/stock/pedidos, permisos y fallo de cuota. QA de dos cuentas y computadora/celular documentada en [verificación](../artifacts/paso-24-2026-10-21/verificacion.md).

Archivos principales: `dist/emprendedor/inventario.js`, `inventario.css`, `estado-producto.js`, `publicaciones.js`, `app.js` y `tests/inventario.test.mjs`. Se conserva el prototipo local y la lectura de datos anteriores. El nuevo editor de registro/variantes/fotos corresponde a los próximos pasos.

## Paso 23: Mi marca (21/10/2026)

Editor por bloques con vista previa de tienda, logo/portada opcionales, Instagram/WhatsApp, validación, guardado y descarte. Mantiene eliminar con confirmación y restaurar, sin alterar publicaciones, stock ni recibos. La identidad se refleja en listado/colección/dashboard; el contacto del pedido consulta los canales registrados de sus marcas.

Ejecutar desde `outfitly-demo`: `npm start`; abrir `http://localhost:4173`, entrar como emprendedor y seleccionar Mi marca. Sin marca se registra; con marca se editan sus datos. Adjuntar PNG/JPG/WebP de hasta 1 MiB por imagen, revisar vista previa, guardar y recargar. Probar contacto inválido y descartar; Administración permite eliminar y Marcas eliminadas permite restaurar. En móvil usar el menú inferior.

Validación: `npm run check` y `npm test`, 14 archivos de pruebas aprobados, con nuevos casos de persistencia de identidad, límites de imágenes/contactos, aislamiento, fallo de escritura y conservación de recibo/stock. Revisión de 1440/1366/390/320 px. El prototipo conserva localStorage y compatibilidad con marcas antiguas; no agrega servicios externos.

Archivos principales: `dist/emprendedor/marcas.js`, `marca-editor.js`, `marca.css`, `catalogo.js`, `publicaciones.js`; integración en `app.js`, marcas/colección/dashboard/atención e `index.html`. Evidencias: [verificación](../artifacts/paso-23-2026-10-21/verificacion.md).

## Paso 22: inicio del emprendimiento (21/10/2026)

Dashboard con portada de marca y prendas propias, atajos, indicadores separados de pedidos/cobros/solicitudes, gráfico de seis meses con tabla, alertas, productos destacados y actividad reciente. No contiene métricas de relleno. Mantiene registros históricos, marcas archivadas y permisos de cada cuenta.

Ejecutar en esta carpeta: `npm start` y abrir http://localhost:4173. Entrar como emprendedor → Mi inicio. Comprobación: `npm run check` y `npm test` (14 archivos, incluido `tests/dashboard.test.mjs`). No requiere dependencias nuevas ni migración.

Recorrido:
1. Sin marca, comprobar indicadores cero, gráfico vacío y acceso a Productos/Ventas.
2. Con publicaciones, revisar portada propia y destacados. Abrir alerta de existencias → Reponer: debe seleccionar la talla elegida; cancelar no altera stock.
3. Comprar una prenda desde otra cuenta y guardar una consulta. Volver al inicio del negocio: importe sin envío, cobro recibido cero hasta registrarse y solicitud pendiente uno. Recargar debe conservar los valores.
4. Abrir Ver desglose: distingue recibido, pendiente y No registrado. Abrir solicitud: muestra su texto/fecha y permite Ver pedido en Ventas con detalle desplegado. Consultar no resuelve la solicitud ni modifica el recibo.
5. Desplegar Ver importes por mes y comparar con el gráfico. Los meses sin movimientos muestran cero, sin crecimientos ni ventas de ejemplo. Los cobros se agrupan por fecha de registro.
6. Entrar con otra emprendedora y comprobar que solo ve sus marcas, productos, pedidos y solicitudes. Revisar también 390 y 320 px.

Ensayo: Panel 22 Prueba / Blusa Panel 22 / M, pedido OF-QQ7YV0WYJ5 por S/ 69.90 + S/ 15 = S/ 84.90. M 3 → 2. Su dashboard: S/ 69.90 de pedidos, S/ 0.00 de cobros registrados, 1 solicitud pendiente. Nativa Taller conserva 4 pedidos por S/ 289.60, sin esa compra/solicitud; los cuatro pagos antiguos permanecen No registrado. No hay cobros reales. La prueba agrega dos publicaciones sintéticas mediante formularios; las cifras del dashboard se calculan desde sus recibos, no se siembran en la gráfica.

Archivos: `dist/emprendedor/resumen.js`, `dashboard.js`, `dashboard.css`, entrada `inicio.js`, API en `publicaciones.js` e integración `dist/app.js`. Las solicitudes solo se consultan y el cobro se lee: respuesta/recepción manual corresponden a las pantallas posteriores. Evidencias en `../artifacts/paso-22-2026-10-21/`.

## Pasos 17–21 implementados (21/10/2026)

Carrito por marca y variante, entrega organizada, confirmación con recibo corto, historial compacto y detalle por secciones con siete etapas/envíos individuales. Pagos separados del envío, solicitudes locales pendientes, valoración después de entregar y descarga de resumen TXT. Se conservan cuentas, compras y datos anteriores. No se requieren dependencias nuevas ni migraciones.

Ejecutar en esta carpeta: `npm start` y abrir http://localhost:4173. Comprobar: `npm run check` y `npm test` (13 archivos aprobados, incluido `tests/pedido-compra.test.mjs`). Mantener el mismo navegador y dirección para recuperar los datos locales.

Recorrido de revisión:
1. Ingresar como usuaria, añadir prendas de dos marcas y abrir Carrito. Cambiar talla; si coincide con otra línea se fusiona. Probar una cantidad superior al stock y una talla agotada: se impiden; no hay descuento por editar.
2. Continuar a Entrega. Confirmar vacío para ver errores; completar nombre, ciudad y dirección; elegir medio. Editar carrito y volver: se conservan los datos durante la sesión de la cuenta. No introducir datos bancarios.
3. Confirmar una sola vez. Revisar código corto, prendas, marcas, total y pago pendiente. La escritura del recibo/entrega/stock debe completarse antes de vaciar el carrito. Un reintento del mismo carrito recupera el recibo sin duplicarlo.
4. Abrir Mis pedidos y recargar. Comparar con el resumen descargado, comprobar pedidos anteriores y que los datos antiguos ausentes dicen “No registrado”. En el detalle usar Resumen, Prendas, Pagos y Seguimiento; desplegar un envío.
5. Guardar una consulta vinculada y recargar: aparece pendiente, sin modificar importes, stock o envío. La cancelación solo se solicita antes de En camino y la devolución después de entregar. Resolver estas solicitudes corresponde a la gestión posterior de la marca.
6. Antes de entregar, Valorar explica cuándo estará disponible. Tras entregar, permite guardar 1–5 estrellas/comentario y editar una única valoración por producto comprado. No hay publicación ni mensajería externa en este bloque.
7. Entrar con otra cuenta: solo sus pedidos. Volver a la primera: se mantienen su recibo y solicitud. Repetir la revisión en celular.

Ensayo realizado en navegador: Prueba Recorrido 21 pasó de 1 a 2 pedidos; OF-WHK2W6W6M6 contiene Dayana / Sandalias planas 37 (5 → 4) y Yosana / Blusa satinada M (6 → 5). Subtotal S/ 129.80, envío S/ 15.00, total S/ 144.80. Carrito vacío al recargar, pedido previo OF-ZA26NE3STT conservado. Consulta guardada, descarga TXT verificada. Lucía conserva cinco pedidos propios sin recibir la compra ni consulta de la otra cuenta. El prototipo no realiza cobros ni envíos reales.

Archivos principales: `dist/usuario/carrito.js`, `entrega.js`, `confirmacion.js`, `pedidos.js`, `atencion.js`, `compra.css`; `dist/pedidos/recibo.js`, `dist/emprendedor/publicaciones.js` y `dist/app.js`. Evidencias: `../artifacts/pasos-17-21-2026-10-21/`.

## Pasos 9–16 implementados (21/10/2026)

Este bloque renueva Mi inicio, creador con sesión, Explorar, ficha de producto, Marcas locales, colección de marca, Mis outfits y Favoritos. Mantiene blanco, vino y rosa, las fotos aisladas y los logos originales.

Ejecutar desde esta carpeta con `npm start`, abrir http://localhost:4173. Comprobar con `npm run check` y `npm test` (12 archivos, incluido `tests/compradora.test.mjs`).

Recorrido:
1. Ingresar como usuaria: comprobar bienvenida, contadores, sugerencias y última compra propia.
2. Crear outfit sin onboarding; revisar ocasión/estilos, M/38 y S/ 200. Probar reemplazo individual, aceptación de diferencias, guardar y volver a guardar sin duplicar.
3. En Mis outfits poner nombre, marcar corazón, eliminar y deshacer. Abrir nuevamente para editar o elegir prendas para comprar.
4. En Explorar combinar Yosana / Blusas / Elegante / satinada / S/ 79.90–79.90; abrir Más filtros y elegir M, Borgoña, Cita y Con existencias. Debe aparecer Blusa satinada. XL con existencias no aparece; XL agotada sí.
5. Abrir ficha, elegir talla, consultar guía y regresar, comprobar color, precio/stock y agregar. No se ofrecen colores o fotos inexistentes.
6. Abrir Marcas → Dayana: solo calzado y sus categorías. Seguir marca, recargar, dejar de seguir y volver a seguir. La elección se conserva por cuenta.
7. Abrir Favoritos y alternar Prendas/Outfits con ratón o teclado. Cambiar a otra cuenta y verificar aislamiento.

Prueba móvil completada: cuenta sintética Prueba Recorrido 21 conserva su outfit previo, añade otro sin duplicarlo y compra una sola M de Conjunto top y falda por S/ 109.90 + S/ 15.00 = S/ 124.90. Pedido **OF-ZA26NE3STT**, M **3 → 2**, carrito vacío tras recargar. Lucía mantiene seis outfits y cinco pedidos propios sin recibir datos de la otra cuenta. No hay cobro real.

Archivos principales: `dist/usuario/inicio.js`, `creador.js`, `descubrimiento.js`, `coleccion.js`, `guardados.js`, `experiencia.css`; `dist/catalogo/variantes.js`, `busqueda.js`, `dist/public/marcas.js`, `dist/app.js` y validación de variantes en `dist/emprendedor/publicaciones.js`. Capturas y resultados en `../artifacts/pasos-9-16-2026-10-21/`. No requiere migración ni dependencias nuevas.

## Pasos 1–8 implementados (21/10/2026)

Rediseño de inicio, ocasión, estilos, tallas, presupuesto, resultado, registro e ingreso siguiendo el comparativo. Fondo blanco, vino y rosa, fotos editoriales y controles adaptables. Las piezas mantienen sus fotografías aisladas. La imagen con modelo se identifica como inspiración, sin representar un probador.

Ejecutar desde esta carpeta: `npm start`, abrir http://localhost:4173. Código: `npm run check`; reglas: `npm test` (11 archivos aprobados). No se requieren dependencias nuevas ni migraciones.

Recorrido de revisión:
1. Sin sesión, pulsar Encuentra tu outfit; elegir Universidad y estilos Minimalista + Casual.
2. Elegir ropa M, calzado 38, sin talla numérica; consultar la guía si se desea.
3. Elegir S/ 200 o escribir un máximo; comprobar resumen y generar.
4. Revisar tallas/total, cambiar una pieza o probar otra combinación. Todas respetan stock y máximo. Una alternativa de estilo/ocasión requiere aceptación. Con S/ 0 se ofrece ajustar, sin generar prendas ficticias.
5. Registrarse con contraseña confirmada o ingresar con una cuenta existente. El outfit se guarda una vez y se conservan los anteriores. Recargar para verificar.
6. Volver al inicio público y abrir Soy emprendedora para revisar la variante de registro.

Validación en navegador: registro nuevo conserva un outfit al recargar; la cuenta existente de prueba pasa de cinco a seis outfits, mantiene los cinco anteriores y sus cinco pedidos. No se hicieron compras en esta entrega. Evidencia y capturas: `../artifacts/pasos-1-8-2026-10-21/`; imágenes/prompts en `generacion.json`.

Archivos principales: `dist/public/inicio.js`, `acceso.js`, `experiencia.css`, `dist/outfits/preguntas.js`, `pasos.js`, `alternativas.js`, `recorrido.js`, `dist/auth/cuentas.js` y `dist/app.js`. Se mantienen el stack y almacenamiento local. El nuevo plan continúa a partir del paso 9.

Aplicación local para descubrir prendas de marcas locales, crear outfits, guardar favoritos y probar una compra. El emprendedor dispone de su propia marca, productos, ventas y reposición.

## Selección de estilos actualizada (21/10/2026)

En el paso 2 del recorrido sin sesión, marcar Minimalista, Casual y Urbano chic. Las tres tarjetas deben mostrar casilla vino, borde destacado, fondo rosa y Seleccionado; el cierre inferior debe indicar **3 estilos seleccionados** junto a Atrás y Continuar. Desmarcar actualiza el contador; con uno usa singular. Recargar o ir a Ocasión/Tallas y regresar conserva la selección. Sin estilos, Continuar muestra la validación existente. Cada nombre incluye una descripción y las fotos anteriores se mantienen.

La barra permanece visible al recorrer el listado, también en celular. Cambios en `dist/outfits/preguntas.js` y `dist/outfits/recorrido.css`. Ejecutar `npm start`, abrir http://localhost:4173 y validar con `npm run check` y `npm test` (once archivos). Evidencia en `../artifacts/estilos-2026-10-21/`.

## Paso de ocasión actualizado (21/10/2026)

Sin sesión, abrir **Encuentra tu outfit**. Cada ocasión tiene imagen y descripción. Elegir una tarjeta muestra borde vino, fondo rosa y Elegida; se puede cambiar antes de pulsar **Continuar**. Recargar o volver con Atrás conserva la elección. En celular el botón permanece visible durante el desplazamiento; en laptop la presentación se compacta según la altura. Completar estilo, ropa M, calzado 38 y omitir presupuesto permite revisar la combinación y continuar al registro/acceso habitual.

Archivos: `dist/outfits/preguntas.js`, `dist/outfits/recorrido.css`, `dist/app.js` y `dist/assets/ocasiones/`. Iniciar con `npm start`, abrir http://localhost:4173 y verificar con `npm run check` y `npm test`: once archivos aprobados. Capturas, prompts de image_gen integrado y destinos de las ocho imágenes en `../artifacts/ocasiones-2026-10-20/`. Son composiciones editoriales de orientación y no fotos oficiales del catálogo.

## Portada actualizada (20/10/2026)

**Primera pantalla completa:** el ajuste posterior reserva también el espacio de Outfits según tu ocasión, Guarda tus favoritos y Descubre marcas locales. En las ventanas de laptop revisadas, cabecera, mensaje, botones y franja completa quedan visibles al entrar. Capturas y medidas en `../artifacts/portada-beneficios-visibles/`; los teléfonos conservan el recorrido vertical.

**Ajuste para laptop:** la portada responde también a la altura disponible. En 1366 × 625 los botones dejan más de 120 px hasta el borde inferior. Se revisan ventanas de 500–900 px de alto y teléfonos desde 320 px de ancho; no es necesario reducir el zoom del navegador. Cambios en `dist/public/portada.css`; capturas y medidas en `../artifacts/portada-altura-laptop/`.

Cerrar sesión para ver la portada pública: nueva fotografía editorial, título destacado y mensaje que conecta compradoras con marcas locales. **Encuentra tu outfit** abre las preguntas; **Soy emprendedora** abre el registro del perfil de negocio. Con una sesión activa, la URL principal sigue abriendo el inicio de esa cuenta. Se revisan computadora y celular con base blanca, vino y rosa; capturas y procedencia de la imagen en `../artifacts/portada-2026-10-20/`. Archivos principales: `dist/public/inicio.js`, `dist/public/portada.css` y `dist/assets/portada-editorial-v2.png`. Ejecutar `npm start`, abrir http://localhost:4173; verificar con `npm run check` y las pruebas de navegación/autenticación.

## Catálogo vigente: nueve marcas (19/10/2026)

**Recorrido verificado el 19/10/2026:** en la cuenta de prueba Lucía Recorrido, crear Día a día / Minimalista, ropa M y calzado 38; usar Generar otra combinación hasta Polo Arena marfil y Falda Tierra chocolate (Marea), Balerinas Mila negras (Steef Tolentino) y Bolso Noche de hombro (Ciclo). Guardar, abrirlo desde Mis outfits y comprar únicamente el polo M. Pedido **OF-6FXWVP06FB** confirmado: S/ 44.90 + S/ 15.00 de envío = **S/ 59.90**, medio Yape del prototipo local. Stock M **4 → 3**; S 9, L 7 y XL 0 se mantienen, igual que todas las tallas de las otras tres piezas. Después de recargar siguen cinco outfits y cinco pedidos: el nuevo de cada tipo aparece una sola vez, los cuatro anteriores de cada listado conservan sus datos y el carrito está vacío. No se detectaron fallos ni se modificó el código de la aplicación. Capturas y comparación por talla en `../artifacts/flujo-catalogo-ampliado/`.

La imagen **Marcas actualizadas.jpeg** aporta los nueve logos actuales. El catálogo incluye **101 productos femeninos**: Steef Tolentino 10 y Dayana 10 (calzado); R. Veló 18, Yosana 13, Artemisa 10 y By Vale 10 (ropa); Lila Studio 10 y Marea 10 (ropa y accesorios); Ciclo 10 (ropa, calzado y accesorios). Las publicaciones de emprendedores se suman aparte. Estas cantidades sustituyen las referencias históricas a cuatro marcas o 40 productos de las secciones posteriores.

En la exposición, abrir **Marcas locales → Explorar la colección** o elegir una marca en **Explorar**: las categorías mostrarán únicamente sus productos. Probar Balerinas o Tacones en Dayana y seleccionar una talla 36–40; la talla 41 empieza agotada. Las fichas y la compra usan el mismo control de existencias del resto del catálogo. No hay que borrar datos del navegador ni registrar de nuevo las cuentas.

Para ejecutar: `npm start` y abrir http://localhost:4173. Validar código con `npm run check` y reglas con `npm test` (11 archivos). Detalles de fuente, imágenes referenciales compartidas entre colecciones y precios/stock de ejemplo en `../docs/DATA_CATALOG.md`. Los cuatro prompts de generación integrada y sus archivos finales (`dist/assets/catalogo/balerinas-negras.png`, `mocasines-caramelo.png`, `zapatillas-blancas.png`, `tacones-ciruela.png`) se registran en `../artifacts/marcas-actualizadas/generacion.json`. Capturas de computadora/celular y comprobación por marca en esa misma carpeta.

## Seguimiento de pedidos

En el inicio de usuaria, abrir **Pedidos → Ver seguimiento y detalle**. Cada pedido muestra su estado, siete etapas, fechas registradas y el detalle de prendas, tallas, cantidades, importes, envío, total y medio de pago.

Desde **Emprendedor → Ventas**, cada envío permite pulsar **Marcar como…** para avanzar: Confirmado → En preparación → Listo para salir → En camino → En destino → En reparto → Entregado. No se salta ni se retrocede; Entregado no tiene otra actualización. En compras con varias marcas, cada una actualiza solo su envío y la usuaria ve el avance de cada marca y el general. Actualizar estados no descuenta stock otra vez ni modifica importes.

Para exponerlo, usar una compra de un producto publicado por una marca registrada y acceder con su propietario para actualizar. Las marcas del catálogo inicial no tienen una cuenta administradora asignada. Los pedidos históricos conservan su compra original y empiezan en Confirmado hasta que la marca los actualice. No hay avance por temporizador, conexión a transportistas ni cobros reales; la interfaz usa textos normales de pedido sin avisos de simulación.

Prueba realizada: Nativa Taller actualizó el pedido de Camisa Aurora de Valeria hasta Entregado; la compradora vio las siete fechas y una M por S/ 64.90, envío S/ 15, total S/ 79.90 tras recargar. Se revisaron computadora y celular de 390/360 px. Pruebas: `npm run check` y `npm test` (incluye `tests/seguimiento.test.mjs`). Capturas en `../artifacts/seguimiento-pedidos/`.

**Actualización del 19/10/2026:** Mi clóset se retira temporalmente, incluidos pantalla, navegación, accesos y creación con prendas propias. Los enlaces antiguos vuelven al inicio. Se conservan los datos anteriores; las combinaciones propias ya guardadas se pueden consultar en Mis outfits/Favoritos en solo lectura. Los detalles históricos sobre esa función que aparecen más abajo no forman parte del recorrido vigente.

Con Todas las marcas, Explorar simplifica las categorías en ocho grupos con productos publicados. Elegir una marca cambia las opciones a sus categorías específicas: Dayana muestra Mocasines y Sandalias; Steef Tolentino, Botines y Zapatillas. Una categoría incompatible vuelve a Todas las categorías; las compatibles y los demás filtros se conservan. Para probarlo, elegir Yosana → Blusas → Dayana: Blusas desaparece y se restablece la categoría. Volver a Todas las marcas recupera los grupos generales; Limpiar filtros recupera el catálogo completo. Las fichas y la publicación de productos conservan sus categorías específicas.

## Ejecutar en Windows

### Pantallas de emprendimiento (19/10/2026)

**Mi marca → Editar mi marca** permite modificar nombre, ciudad, categoría y descripción. Conserva los productos y existencias; no cambia los datos históricos de los pedidos. **Eliminar marca** solicita escribir su nombre y retira sus productos del catálogo, sin borrar pedidos ni ventas. Desde **Marcas eliminadas → Restaurar marca** se recuperan los mismos productos y stock. Solo puede haber una marca activa por cuenta; tras eliminarla se puede restaurar o registrar otra. Los nombres eliminados permanecen reservados para su recuperación. Ventas incluye el historial de marcas propias eliminadas y ofrece un selector por marca para distinguirlo. No se pueden comprar productos de una marca eliminada.

Con perfil **emprendedor**: **Productos → Registrar producto**. Productos, Ventas y el formulario se pueden abrir aunque todavía no se haya registrado una marca; los paneles muestran sus indicadores y estados vacíos. La marca solo se requiere al publicar para asociar el producto. Completar información, tallas, existencias, ocasiones e imagen. La cantidad general permite iniciar las tallas y cada una puede ajustarse; 0 representa agotada. La vista previa muestra la imagen y datos antes de publicar. Una imagen propia válida (JPG/PNG/WebP, hasta 1 MB) tiene prioridad sobre la referencia. Al publicar, vuelve al inventario y la prenda aparece en Explorar para las otras cuentas del mismo navegador.

**Ventas** muestra solo pedidos de la marca activa, con producto, talla, cantidad, precio, importe y medio de pago guardados. Buscar por producto/número de pedido/talla, elegir historial completo o últimos 7/30 días y pulsar **Aplicar filtros**. El importe excluye el envío, que figura separado. **Limpiar filtros** recupera el historial completo.

Ensayo verificado: Nativa Taller publicó Camisa Aurora con foto propia, S/ 64.90 y stock S=1/M=2/L=0. Otra cuenta compró una M: total S/ 79.90 con envío. M pasó a 1; Ventas añadió S/ 64.90 y conservó la venta previa de S/ 74.90 (total S/ 139.80, dos pedidos). Se comprobó el rechazo de stock negativo, edición, recarga y separación de cuentas. Son datos de prueba locales.

Archivos principales: `dist/emprendedor/catalogo.js`, `editor.js`, `ventas.js`, `panel.css`, `publicaciones.js` y `dist/app.js`. Capturas en `../artifacts/emprendimientos-completos/`. Validación: `npm run check` y `npm test`, incluyendo stocks por talla y límites de fechas de Lima. No hay nueva compilación ni dependencias.

### Inicio del servidor

Requisito: Node.js instalado. No hacen falta paquetes adicionales, base de datos ni conexión a Internet. Los archivos de `dist` ya están preparados: no hay un paso de compilación separado.

```powershell
Set-Location -LiteralPath 'D:\Proyectos Personales\Outfitly\outfitly-demo'
npm start
```

Abrir **http://localhost:4173**. Mantener la terminal abierta y el servidor activo durante la exposición. Si reaparece el prompt de PowerShell o `$`, se ha detenido. Para terminar, pulsar **Ctrl+C**.

En Windows también se puede hacer doble clic en **INICIAR-OUTFITLY.cmd**. Esa ventana conserva los errores si el servidor termina; mantenerla abierta no vuelve a iniciarlo.

Si el puerto está ocupado y Outfitly ya funciona, usar ese servidor. Si corresponde a otro programa, iniciar con `npm start -- 4174` y abrir el puerto indicado.

Usar **el mismo navegador, host y puerto** durante todo el recorrido. `localhost`, `127.0.0.1` y distintos puertos tienen almacenamientos separados. Cambiar de dirección puede hacer que parezca que faltan cuentas o pedidos. Después de cambios de código, recargar con **Ctrl + F5**.

## Preparación antes de exponer

1. Iniciar el servidor; comprobar portada, imágenes y CTA.
2. Crear dos cuentas con datos ficticios en el navegador que se presentará: comprador y emprendedor. Conservar sus credenciales; no hay recuperación de contraseña.
3. Si se mostrará el registro desde el CTA, usar un correo ficticio nuevo. Para mostrar el ingreso, usar una cuenta existente.
4. Preparar una marca propia y una prenda con tallas S/M/L; comprobar stock antes de comprar. Cada ensayo descuenta existencias.
5. Dejar el carrito vacío y cerrar sesión para comenzar en la portada.
6. Preparar una foto JPG, PNG o WebP de hasta 1 MB si se desea mostrar la publicación de un producto con imagen propia.

No hay credenciales universales precargadas. Las cuentas de las pruebas del navegador de Codex no aparecen automáticamente en Chrome ni en otro navegador. Crear las cuentas de exposición donde se va a presentar.

No borrar los datos del sitio para reiniciar un ensayo: se perderían cuentas, marcas, publicaciones, clóset, favoritos, outfits y pedidos. Para repetir una compra, reponer la prenda propia.

## Misión de usuario: CTA → acceso → outfit → pedido

1. Sin sesión, pulsar **Encuentra tu outfit**.
2. Elegir **Universidad**, marcar **Minimalista** y **Urbano**, y pulsar Continuar.
3. Seleccionar ropa **M**, calzado **38**, pantalón **30** y presupuesto **S/ 250**. Retroceder para mostrar que las respuestas se conservan.
4. Mostrar la vista previa. Una combinación disponible al ensayar fue Polo gráfico, Falda larga básica y Bolso pequeño de hombro por **S/ 199.70**. Puede variar con las existencias.
5. Elegir **Registrarme y guardar mi outfit** o **Ya tengo cuenta · Ingresar**.
6. Mostrar **Mis outfits** y recargar. El nuevo conjunto aparece una sola vez y los anteriores permanecen.
7. Abrirlo, pulsar **Comprar el outfit**, dejar seleccionada solo una prenda y comprobar la talla.
8. Revisar cantidad, subtotal, envío y total. El envío de ejemplo es **S/ 15** cuando el subtotal es positivo.
9. Completar nombre, ciudad y dirección ficticios; elegir Yape, Plin, Tarjeta o Efectivo. No se solicitan tarjeta, CVV ni cuenta bancaria.
10. Confirmar y abrir **Mis pedidos**. Verificar número, detalle, stock reducido y carrito vacío después de recargar.

Con sesión de usuario, el CTA abre directamente Outfits sin las preguntas. Ingresar desde la cabecera abre Mi inicio y no crea un outfit.

Si las preferencias no coinciden, el catálogo propone una alternativa mostrando sus condiciones. No inventa inventario disponible.

## Misión de usuario: favoritos y outfits guardados

1. En Explorar, buscar una prenda y marcar su corazón. Consultarla en Favoritos, retirarla y comprobar el estado vacío de prendas favoritas.
2. En **Crea tu outfit**, elegir ocasión, estilo y tallas. Generar una combinación del catálogo y guardarla.
3. Abrirla en **Mis outfits**, regresar a Favoritos y comprobar que sigue disponible.
4. Entrar con otra cuenta y comprobar que no comparte favoritos, outfits ni pedidos. Volver a la primera y verificar persistencia.
5. Si la cuenta tiene combinaciones propias anteriores, abrir una: se muestra en solo lectura, sin volver a la pantalla retirada.

## Misión de emprendedor: publicar → vender → reponer

1. **Ingresar → Como emprendedor** o registrarse con ese perfil. Una cuenta puede usar ambos perfiles desde Mi cuenta.
2. En **Mi marca**, registrar un nombre nuevo, ciudad, categoría y descripción. Las cuatro referencias del Word no se asignan a emprendedores; sus nombres están reservados.
3. En **Productos**, publicar una prenda. Caso de ensayo: Blusa Alba, Blusas/Elegante, **S/ 69.90**, algodón, tallas S/M/L, **1 unidad por talla**, características y ocasiones.
4. Elegir una imagen de referencia del mismo tipo de producto o adjuntar una propia de hasta 1 MB.
5. Editar el precio a **S/ 74.90** y recargar. Productos muestra solo las publicaciones de su marca.
6. Cerrar sesión e ingresar con el comprador. Buscar la prenda y comprar **una unidad M**: **S/ 89.90** incluido envío.
7. Volver al emprendedor: Ventas muestra **1 unidad y S/ 74.90** vendidos. El envío de S/ 15 se muestra separado y no se suma al importe vendido.
8. M pasa de **1 a 0** y no puede seleccionarse para comprar. En **Reponer stock**, elegir M y añadir **2**. Se rechazan negativos y cantidades no enteras.
9. Volver al catálogo del comprador: M muestra 2 y vuelve a permitir la selección. No es necesario confirmar otra compra.
10. Ingresar a otra marca: no debe ver esta venta ni gestionar esta publicación.

Cada emprendedor tiene una sola marca. En ensayos posteriores, usar la marca registrada y reponer stock en vez de intentar registrarla otra vez.

## Guion de exposición: 7–8 minutos

| Tiempo | Pantalla | Explicación |
|---|---|---|
| 0:00–0:40 | Portada | «Outfitly ayuda a decidir qué ponerse y conecta esa necesidad con marcas locales». |
| 0:40–2:00 | Preguntas y resultado | «Conocemos ocasión, estilo, tallas y presupuesto; combinamos prendas disponibles mediante reglas». |
| 2:00–3:00 | Acceso y Mis outfits | «La combinación se conserva durante el acceso y se guarda en la cuenta». |
| 3:00–4:00 | Una prenda, carrito y pedido | «Se puede comprar parte del outfit; validamos talla, cantidad e inventario». |
| 4:00–4:45 | Mis outfits y favoritos | «Guarda sus combinaciones y prendas favoritas para volver a consultarlas». |
| 4:45–6:15 | Emprendedor y Productos | «Cada negocio gestiona su marca y publica prendas para el catálogo». |
| 6:15–7:15 | Ventas y reposición | «La venta pertenece a la marca correcta y permite reponer una talla agotada». |
| 7:15–8:00 | Recarga y cambio de cuenta | «Cada cuenta conserva sus outfits y pedidos; cerrar sesión no borra sus datos». |

Para una exposición de 5 minutos, preparar la marca y publicación antes y omitir su registro/edición en vivo. Mostrar publicación, compra, venta y reposición.

Al explicar el alcance: es un prototipo con recomendador por reglas y almacenamiento local. Pago y envío demuestran el flujo sin cobros ni operaciones bancarias. IA externa, pagos reales, logística y autenticación de producción corresponden a una etapa posterior.

## Presentación en computadora y celular

- Catálogo ampliado a **40 productos femeninos** con fotos aisladas y colores variados: 36 referencias del Excel y 4 nuevas de calzado editorial. Marcas y cantidades: Steef Tolentino 3, Dayana 3, R. Veló 18 y Yosana 16. Los cuatro logos originales se mantienen. Las primeras 20 referencias conservan ID, precio, tallas y existencias; siete fotos cambian de color. `dist/catalogo/seleccion.js` define la selección; `ampliacion.js` separa los cuatro productos ficticios de la fuente y `colores.js` vincula el color descrito a la foto. Las publicaciones de cuentas se suman al catálogo. Ver `../docs/DATA_CATALOG.md` y `../artifacts/catalogo-ampliado/solicitudes.json` para supuestos y prompts.
- Inicio compacto: saludo e invitación a crear outfit unificados en un solo panel, con las tres prendas a la derecha en computadora. En celular se priorizan saludo, frase y CTA. Se mantienen los cinco accesos y la navegación. Archivos: `dist/usuario/inicio.js` y `dist/interfaz.css`; capturas en `../artifacts/inicio-bloque-unificado*.png`.
- Fotos de prendas de mujer revisadas: once sustituciones en el clóset y catálogo para ajustar cortes y proporciones; cada imagen muestra una prenda sola o su par de calzado. Los outfits existentes reutilizan las mismas rutas. La foto adjunta de la camisa borgoña de Lucía también se actualizó mediante el formulario. Prompts y destinos en `../artifacts/prendas-mujer-prompts.json`; originales respaldados en `../artifacts/prendas-mujer-originales/`. Recargar con Ctrl + F5 para ver los recursos actualizados.
- Paleta actual: borgoña principal y rosa como acento sobre fondo blanco, por decisión posterior del usuario (18/10/2026). El marfil se conserva en fotografías y detalles claros. Los colores y sus estados se centralizan en `dist/tema.css`. La interfaz usa Segoe UI/system-ui y el logotipo conserva Georgia, sin fuentes externas.
- Público: mujeres. El catálogo, las recomendaciones y las publicaciones se orientan a moda femenina; las nuevas publicaciones usan `audience: 'women'` y rechazan otro público declarado. Los básicos y estilos urbanos siguen incluidos. Se mantienen IDs, precios, existencias y datos de cuenta; el Excel conserva sus cinco columnas. No se determina el público de una foto mediante IA. El inicio muestra blusa, falda y sandalias. Pruebas de catálogo/comercio incluidas en los nueve archivos aprobados con `npm test`.
- Presentación minimalista actualizada en `dist/interfaz.css`, sobre los componentes de `dist/secciones-color.css`: tarjetas blancas, texto carbón, bordes neutros y pequeños detalles rosa. El inicio es más compacto e incorpora tres prendas decorativas en computadora; las oculta en celular. Los cinco accesos del usuario mantienen sus funciones. Revisión visual con mediciones a 360, 390, 800, 1051 y 1280 px según la vista, sin desbordamiento de página ni imágenes cargadas rotas. Sintaxis correcta con `npm run check`; sin cambios de reglas de negocio. Evidencia en `../artifacts/interfaz-moderna-revision.json` y capturas `interfaz-moderna-*.png`.
- Histórico: la edición de fotos de prendas propias fue retirada junto con Mi clóset. Las imágenes ya guardadas se mantienen en las combinaciones anteriores.
- La URL principal y `#inicio` abren el inicio del perfil activo cuando existe sesión, también al recargar. La portada general queda para visitantes sin sesión. Para comprobarlo, ingresar, abrir `http://localhost:4173/` y repetir cambiando de perfil; al cerrar sesión se vuelve a la portada pública.
- Las seis prendas iniciales de Mi clóset usan imágenes realistas generadas en `dist/assets/closet/`, también al abrir outfits anteriores. Las fotos subidas por cada usuario tienen prioridad. Recargar con Ctrl + F5 permite ver el cambio sin perder datos. Archivos y prompts en `../artifacts/closet-imagenes-prompts.json`.
- Revisión de las áreas de usuario y emprendedor: fondos de marcas iniciales y nuevas conectados a las variables del tema. Auditoría de 27 vistas/estados a 360, 390, 800 y 1366 px sin verdes de interfaz, imágenes cargadas rotas ni desbordamiento de página. Evidencia en `../artifacts/revision-paleta-areas.json`; colores propios de prendas y fotos conservados.
- Navegación superior en escritorio y barra inferior hasta 860 px; avatar para Mi cuenta. El logo abre el inicio del perfil activo.
- Formularios y outfits sin desbordamiento; texto de 16 px en campos móviles y controles de toque ampliados.
- Tablas de pedidos y ventas con desplazamiento dentro de su contenedor, también enfocable por teclado.
- Diálogos desplazables y cierre mediante botón o Escape.
- Revisión de vistas de 360, 390, 768, 800, 900 y 1366 px en el navegador. No equivale a probar todos los teléfonos/navegadores físicos.
- El servidor escucha únicamente en este equipo (`127.0.0.1`). `localhost` en un teléfono se refiere al teléfono; el acceso desde otro dispositivo requeriría configurar la red por separado.

## Solución rápida de problemas

| Síntoma | Acción |
|---|---|
| Localhost rechaza la conexión | Comprobar la terminal y ejecutar `npm start` si el servidor se detuvo. |
| Puerto ocupado | Usar Outfitly ya iniciado o ejecutar `npm start -- 4174` si lo ocupa otro programa. |
| Faltan cuentas/pedidos | Volver al navegador, host y puerto originales. No borrar el almacenamiento. |
| Versión anterior | Ctrl + F5. |
| Talla agotada | Elegir otra disponible o reponer la publicación desde su marca. |
| Foto rechazada | JPG/PNG/WebP válido de hasta 1 MB, o continuar sin foto. |
| Error de guardado | Conservar formulario/carrito y corregir el almacenamiento. Solo una confirmación con número acredita el pedido guardado. |

## Pruebas y resultados

```powershell
npm run check
npm test
npm run test:import
```

Importación requiere Python 3 (`py -3` en Windows); no se necesita para ejecutar Outfitly. El catálogo ya está incluido: no importar durante la exposición.

`npm test` ejecuta nueve archivos: autenticación, perfil, navegación, catálogo, descubrimiento, recorrido, recomendador, comercio y compra. Comprueban restricciones, aislamiento de cuentas/marcas, inventario, guardado único, importes, errores de almacenamiento y reintentos sin duplicar pedidos.

Recorridos manuales comprobados el **14/10/2026**:

- CTA sin sesión → registro → outfit guardado una vez → compra → pedido persistente.
- CTA → ingreso existente: Ana de 4 a 5 outfits, con los anteriores intactos tras recargar y volver a ingresar.
- Falda midi plisada M: stock 10 → 9; Ana de 3 a 4 pedidos sin perder los anteriores.
- Ana/Lucía: 5 outfits y 4 pedidos de Ana separados del outfit y pedido propios de Lucía; todo permanece al volver.
- Misión móvil con cuenta nueva: preguntas, registro, outfit, compra de Polo gráfico, clóset propio y favoritos añadidos/retirados.
- Nativa Taller: registro, publicación, edición S/ 69.90 → S/ 74.90, compra por otra cuenta, venta de S/ 74.90 y stock M 1 → 0 → 2. Otra marca no ve la venta.
- Errores de pago sin selección y reposición negativa; carrito/favoritos vacíos, búsqueda sin resultados y emprendedor sin marca/sin ventas.

Capturas en `../artifacts/`. Las cuentas y prendas de ensayo son ficticias y permanecen en el navegador de prueba.

## Arquitectura y límites

HTML/CSS y módulos JavaScript, servidos por Node sin dependencias. Se mantiene el stack existente.

| Archivo/carpeta | Función |
|---|---|
| `dist/index.html`, `tema.css`, `styles.css`, `presentacion.css`, `secciones-color.css`, `interfaz.css` | Estructura, paleta centralizada, tipografía, tarjetas, identidad y ajustes adaptables. |
| `dist/public/`, `dist/auth/` | Portada, acceso, cuentas, sesión y perfiles. |
| `dist/usuario/` | Inicio, perfil, preferencias, compra e historial. |
| `dist/emprendedor/` | Marca, publicación, edición, ventas y stock. |
| `dist/outfits/` | Preguntas, borrador, reglas y alternativas. |
| `dist/catalogo/`, `dist/assets/` | Fuente de 50 productos, selección fija de 20, fichas e imágenes. |
| `dist/app.js`, `dist/data.js` | Integración, navegación y datos de referencia. |
| `server.mjs`, `INICIAR-OUTFITLY.cmd` | Ejecución local. |
| `tests/`, `scripts/import_catalog.py` | Pruebas e importación validada. |

El Excel conserva Tienda, Categoría, Estilo, Producto y Precio. La capa de fichas guarda la fila original en `originalSource` y aplica las cuatro marcas del Word a `source.Tienda`; los 20 IDs visibles son estables. Las publicaciones se añaden al catálogo del mismo navegador. Precios en PEN. Recibo y descuento de stock se guardan juntos, con una intención que evita duplicar compras al reintentar. Los recibos anteriores conservan su marca histórica.

Imágenes generadas de referencia, tallas, características e inventario son ficticios; no son fotos oficiales ni disponibilidad verificada. La imagen editorial procede del PDF proporcionado; la portada utiliza `dist/assets/editorial-rosa-borgona.png`, una edición de su entorno en rosa y borgoña que conserva a la modelo y su vestuario. El original permanece en `editorial.jpg`. Las contraseñas locales usan PBKDF2 SHA-256 con sal; la autenticación de cliente no es un control de acceso de producción.

Límites vigentes: 30 outfits, 20 pedidos recientes en la vista del usuario y 500 recibos en el registro compartido. Se conservan hasta 60 prendas propias históricas, sin permitir altas ni edición. Los pedidos antiguos sin detalle no reciben datos inventados. No hay sincronización entre navegadores/equipos, pagos reales, correos, comisiones, membresías ni servicios con coste.
