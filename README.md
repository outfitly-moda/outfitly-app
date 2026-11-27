# Outfitly — Tu estilo, tu historia

Aplicación de moda con catálogo, asistente de estilo, perfiles de usuaria y emprendedora, marcas, publicaciones, carrito y seguimiento de pedidos.

Esta preparación conserva la aplicación recuperada. El código editable de la interfaz, sus estilos y sus imágenes están en `original/dist/`. No hace falta compilar la interfaz para publicarla en GitHub Pages.

## Publicación en GitHub Pages

1. Crear un repositorio público en la cuenta de GitHub de Outfitly. Nombre propuesto: `outfitly-app`.
2. Subir el contenido de esta carpeta, incluido `.github/workflows/pages.yml`.
3. En el repositorio, abrir **Settings → Pages → Build and deployment → Source → GitHub Actions**.
4. En **Actions**, ejecutar **Publicar Outfitly** si el flujo no se ha iniciado automáticamente.
5. Utilizar el enlace que entregue el despliegue. El nombre de usuario de GitHub forma parte del enlace gratuito y debe elegirse en la cuenta de Outfitly.

Cada cambio publicado en la rama `main` actualizará el mismo sitio. La configuración no utiliza los repositorios de DogSpot ni de Mistigo y no configura un dominio comprado.

## Probar la aplicación en la computadora

Con Node.js instalado:

```sh
node original/server.mjs 4173
```

Abrir `http://localhost:4173/`. Esta ejecución sirve la interfaz estática.

## Conexión con Google Sheets y Make

La interfaz conserva los eventos de registro de cuenta, pedido y marca y la cola de envíos pendientes. **GitHub Pages sirve archivos estáticos: no ejecuta las rutas de servidor de esta integración.** Publicar la app no activa por sí solo los correos automáticos.

El servidor y el receptor de Apps Script se conservan en el repositorio. La configuración de Google Sheets, Apps Script y Make debe conectarse con la cuenta autorizada y requiere un alojamiento que ejecute el servidor. No se han añadido claves privadas, contraseñas de Gmail, códigos de respaldo ni webhooks reales a esta preparación. Ver `INTEGRACION.md` para los detalles del servidor recuperado.

El archivo `public/` se genera a partir de `original/dist/` y no se duplica en Git. Los comandos `npm run dev` y `npm run build` lo preparan automáticamente. La antigua identidad de publicación en Sites no se incluye en esta copia; no desplegarla sobre el sitio anterior sin una configuración específica.

## Datos guardados

Las cuentas internas, los perfiles, el inventario, el carrito y otros datos de esta copia se guardan en el navegador. Cambiar de dominio o de dispositivo no traslada esos registros automáticamente. Esta preparación contiene el código y los recursos de la aplicación; no es una exportación de los datos de Google Drive ni de los registros del navegador anterior.

## Validación

Las pruebas existentes se ejecutan sin instalar dependencias:

```sh
node --test original/tests/*.test.mjs tests/*.test.mjs
```

La copia de origen superó 290 pruebas. Antes de la entrega final debe comprobarse también el enlace publicado en la nueva cuenta y, por separado, la conexión real de los tres correos.
