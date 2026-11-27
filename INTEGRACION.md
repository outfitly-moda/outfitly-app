# Outfitly: copia con conexión a Google Sheets y Make

Se conservan el diseño, el catálogo, el asistente, los perfiles, los pedidos y las marcas de la copia entregada en `outfitly-demo.zip`. El proyecto editable de la app está en `original/`; el servidor de publicación está en la raíz.

## Estado de la preparación

La conexión necesita la publicación de Apps Script con la cuenta de Outfitly y la configuración manual de Make. Tener una página publicada no confirma que los correos se estén enviando. El envío a Make empieza deshabilitado para permitir cambiar el escenario sin generar filas duplicadas.

## Flujo

App → servidor del mismo sitio → Apps Script → fila de AUTOMATIZACION → webhook de Make → correo → actualización de esa misma fila.

Se emite CUENTA_CREADA únicamente al registrarse, PEDIDO_REGISTRADO después de guardar el pedido y MARCA_REGISTRADA al crear la marca. Iniciar sesión, cambiar de perfil o editar una marca no crea eventos. El evento del pedido confirma su registro; la copia original no tiene una pasarela que acredite pagos reales.

La app conserva una cola de envíos pendientes por cuenta y reintenta con el mismo ID y la misma fecha. Apps Script mantiene un ID estable por cuenta, pedido o marca y guarda una sola fila. Los reintentos de red no vuelven a ejecutar compras ni descontar existencias.

## Ejecutar

Con Node.js 22 o posterior, desde la raíz:

1. `npm ci`
2. `npm run dev`
3. Abrir la dirección que indique el servidor.

`npm test` prueba la integración. `npm --prefix original test` ejecuta las pruebas originales. `npm --prefix original run check` comprueba la sintaxis original. `npm run build` prepara la publicación.

`original/server.mjs` conserva el servidor estático de referencia; ese servidor por sí solo no ejecuta la conexión nueva. Para trabajar con la integración, utilizar el proyecto de la raíz.

## Ajustes del servidor

Configurar mediante el alojamiento, sin incluir valores en código ni HTML:

- OUTFITLY_APPS_SCRIPT_URL: dirección de la aplicación web de Google terminada en /exec.
- OUTFITLY_APPS_SCRIPT_TOKEN: clave privada compartida con el receptor.

El servidor utiliza la identidad de Sites cuando está presente. Para los formularios de una publicación pública entrega una capacidad de envío firmada en una cookie HttpOnly, Secure y SameSite=Strict, con una hora de vigencia, validación de origen y límites por visitante y dirección de conexión. Esa capacidad solo permite entregar eventos validados: no concede acceso a registros ni verifica la identidad de las cuentas locales. La autenticación comercial central sigue fuera del alcance de esta copia. Se conserva la audiencia que tenga configurada el sitio.

## Apps Script

El código actualizado está en `integracion/Outfitly.gs`. El archivo `AppsScript_original.gs` conserva el código recibido antes de esta integración.

Propiedades del proyecto:

- OUTFITLY_TOKEN: la misma clave privada que tiene el servidor.
- OUTFITLY_MAKE_WEBHOOK_URL: dirección privada del webhook proporcionado por el propietario.
- OUTFITLY_MAKE_ENABLED: false durante la configuración; true cuando el escenario esté listo.

Publicar como aplicación web ejecutada por la cuenta autorizada sobre la hoja. El acceso al receptor debe permitir las llamadas del servidor; cada envío se valida con la clave privada. La dirección /dev no sirve como dirección de producción.

`validarHojaOutfitly` comprueba los encabezados sin crear registros. `reenviarPendientesOutfitly` permite revisar hasta veinte eventos pendientes una vez habilitado Make, sin agregar filas.

## Configuración manual de Make

No conservar un módulo Add a Row que vuelva a insertar los eventos de esta conexión. Apps Script ya crea la fila.

1. Mantener el webhook de Outfitly.
2. Agregar Google Sheets → Search Rows (la versión normal): hoja AUTOMATIZACION, rango A:R, encabezados sí, filtro id_evento igual al id_evento del webhook, límite 1.
3. Agregar un filtro para continuar solo si estado_correo no es ENVIADO.
4. Conservar las plantillas de Gmail y sus rutas de registro, pedido y marca.
5. Después de Gmail, Google Sheets → Update a Row, usando Row number de Search Rows. Conservar A:N mapeando esos mismos valores de Search Rows. O=ENVIADO; P=fecha y hora del envío; Q=ID del mensaje de Gmail; R vacío.
6. Activar el procesamiento en orden en la configuración del escenario para que un reintento no ejecute dos correos simultáneamente.
7. Una vez terminado, habilitar la propiedad OUTFITLY_MAKE_ENABLED. Probar cada proceso con un correo propio y verificar una fila y un correo por evento.

| Acción | tipo_evento | evento (alias para rutas anteriores) |
| --- | --- | --- |
| Registro de usuario | CUENTA_CREADA | REGISTRO_CLIENTE |
| Pedido registrado | PEDIDO_REGISTRADO | COMPRA_PEDIDO |
| Registro de marca | MARCA_REGISTRADA | REGISTRO_MARCA |

Los datos que recibe Make también incluyen fila, hoja, email_destino, asunto_correo, mensaje_correo y los campos existentes A:R. La clave privada del receptor no se envía a Make.

Referencias oficiales para la configuración: https://apps.make.com/google-sheets-modules y https://help.make.com/webhooks.

## Alcance de los registros

Google Sheets centraliza los eventos. La autenticación interna, el inventario, el carrito y otros datos de la app original siguen en el almacenamiento del navegador. Esta conexión no los convierte en una base comercial compartida entre dispositivos. Al abrir una copia con otra dirección web, no aparecen automáticamente los datos locales del dominio original.

No se envían contraseñas, hashes, salts, imágenes base64 ni direcciones de entrega a Make. No se usó el webhook real para enviar correos de prueba durante la preparación.
