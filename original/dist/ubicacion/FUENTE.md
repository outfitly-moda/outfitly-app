# Catálogo territorial de referencia

Fuente: INEI, Plataforma Nacional de Datos Abiertos, «Ubigeos (Códigos de Ubicación Geográfica)».

- Ficha: https://www.datosabiertos.gob.pe/dataset/ubigeos-c%C3%B3digos-de-ubicaci%C3%B3n-geogr%C3%A1fica-instituto-nacional-de-estad%C3%ADstica-e-inform%C3%A1tica-3
- Archivo: https://www.datosabiertos.gob.pe/sites/default/files/UBIGEO%202022_1891%20distritos.xlsx
- Edición del archivo: 2022; consulta/descarga: 11/11/2026. No se presenta como catálogo administrativo actualizado a 2026.
- SHA-256: 4270794025045dc2a994e16f9b6dd508c3e0019cb26dfab1d339d1ec57d7d77e.
- 25 entradas de primer nivel (incluye Callao), 196 provincias, 1891 distritos. Códigos INEI como cadenas, conservando ceros iniciales.
- Se conservaron las cuatro primeras columnas de las filas con código de seis dígitos. Las demás filas son encabezado, notas al pie y cierre; no son localidades. Se rechazaron duplicados antes de generar los mapas. Los nombres se conservan tal como aparecen en el archivo; la interfaz cambia solo mayúsculas/minúsculas para lectura.
- Copia del archivo fuente y filas extraídas en artifacts/peru-rubros-2026-11-11/. También se contrastó UBIGEODISTRITOS.XLSX, con 1874 distritos, y se eligió la edición más amplia de 1891.

El catálogo delimita las opciones registrables de esta versión. No determina cobertura de entrega, tarifas, límites territoriales legales ni una certificación de domicilio. Requiere actualización al incorporar nuevas localidades publicadas por el INEI; no se agregan ubicaciones inventadas ni se usa un servicio externo en ejecución.
