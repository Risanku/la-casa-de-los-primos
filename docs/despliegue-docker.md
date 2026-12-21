# Despliegue Docker

Entorno de prueba local, separado de PostgreSQL y del npm run dev existentes.
No utilizarlo para publicar la tienda hasta completar la revisión de seguridad.

El instalador crea .env.docker.local con claves distintas y aleatorias, modo de
correo preview, URLs localhost y habilitación de pedidos solo para la prueba.
No subir el archivo a Git.

Ejecutar desde la raíz del repositorio:
```sh
docker compose -p primos-local --env-file .env.docker.local --profile tools build api web migrate
docker compose -p primos-local --env-file .env.docker.local up -d --wait db
docker compose -p primos-local --env-file .env.docker.local --profile tools run --rm migrate
docker compose -p primos-local --env-file .env.docker.local --profile tools run --rm migrate npm run db:seed
docker compose -p primos-local --env-file .env.docker.local up -d --wait api web
docker compose -p primos-local --env-file .env.docker.local ps
```

El seed es exclusivamente para la base de prueba nueva: crea tres productos
ficticios y un administrador. No ejecutarlo en producción sobre inventario real.
La web queda en http://localhost:3001, la API en http://localhost:4001/api.
Consultar las credenciales de prueba en .env.docker.local, sin compartirlas.

Para detener conservando datos:
```sh
docker compose -p primos-local --env-file .env.docker.local stop
```

No usar down -v ni eliminar volúmenes salvo que se quiera perder la base de prueba.
Los datos viven en pgdata y las fotos en uploads, aislados por proyecto Compose.
El importador de producción deberá conservar los datos reales, excluir pedidos de
prueba y migrar las imágenes de localhost al dominio. No copiar los volúmenes de
prueba de este Compose. PostgreSQL no publica ningún puerto.

## Producción (pendiente de autorización y ampliación de disco)

Crear `.env.production` a partir de `env.production.example` con secretos propios, de
permisos 600. Usar nombre de proyecto primos. Las claves de contraseña de DB
deben ser hexadecimales aleatorias para poder incluirlas en DATABASE_URL.
El cambio de URL del frontend o bandera de checkout requiere reconstruir web.
No cambiar las credenciales DB de una instancia ya inicializada solo en .env.

El Nginx compartido de producción deberá dirigir / al puerto interno 3001;
 /api/ y /uploads/ al 4001, conservando las rutas completas (proxy_pass sin
barra final). No modificar la configuración BAS ni publicar puertos API/DB
directamente. Configurar HTTPS, límites de solicitudes y cuerpo, y revisar el
estado de dependencias y autenticación antes de abrir el dominio.

La API limita por IP el login a 8 solicitudes cada 15 minutos y la cotización a
60 solicitudes por minuto. Al exceder el límite responde 429 con `Retry-After`.
Los contadores se guardan en memoria por instancia y se reinician al reiniciar la API.
En srv01-fede, configurar `TRUSTED_PROXY_ADDRESSES` con las IP o CIDR de los
proxies controlados que agregan la IP de origen a `X-Forwarded-For`. Verificar que
el proxy de entrada limpie los encabezados recibidos del cliente y que el puerto
de la API quede accesible solo para el proxy. Sin esta variable, la API usa la IP
de la conexión directa para contabilizar las solicitudes.

La imagen de herramientas contiene Prisma CLI y se ejecuta solo para migraciones.
La API intenta excluir las dependencias de desarrollo mediante npm ci --omit=dev.
Revisar las dependencias finales de las imágenes antes del despliegue.
