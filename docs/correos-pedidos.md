# Correos de pedidos

En Administración > Configuración > Correo de contacto y nuevos pedidos, ingresar
la casilla que recibirá los avisos. Puede ser Gmail u otro proveedor. La tienda
también muestra esa dirección como contacto comercial. Cada comprador recibe la
confirmación en el correo que ingresa al hacer el pedido.

Un pedido confirmado guarda ambos avisos en la misma transacción que la reserva de
stock. El correo al cliente confirma recepción, no pago. El aviso de la tienda
indica que debe revisar y verificar el pago antes de preparar. La configuración y
los importes del momento de la compra quedan reflejados en el texto del aviso.

## Pruebas locales

Por defecto, el modo es `preview`: los textos quedan en Configuración > Correos
de pedidos sin contactar al SMTP. Registrar un pedido con correos de ejemplo,
actualizar y comprobar los dos mensajes. No realizar transferencias reales.
Los mensajes en estado PREVIEW no se enviarán al cambiar a SMTP.

## Envío real

En `srv01-fede`, configurar estas variables en el entorno del servicio. Guardar
`SMTP_PASS` desde el archivo privado de la casilla que entregó Juan, según el
procedimiento del servidor.

```dotenv
ORDER_EMAIL_MODE=preview
SMTP_HOST=mail.eryops.uy
SMTP_PORT=587
SMTP_USER=info@lacasadelosprimos.com.uy
SMTP_PASS=
SMTP_FROM=info@lacasadelosprimos.com.uy
```

La app exige STARTTLS en el puerto 587. Tanto los avisos de la tienda como las
confirmaciones de los compradores salen de `info@lacasadelosprimos.com.uy`. En
`SMTP_FROM` va la dirección sola. La app agrega el nombre La Casa de los Primos.
Cambiar `ORDER_EMAIL_MODE` a `smtp` y reiniciar la API al habilitar el envío real.

Las compras creadas en modo SMTP se encolan aunque el servidor no esté disponible.
La API procesa la cola cada 15 segundos, con hasta seis intentos espaciados. Los
errores no deshacen compras. La vista autenticada muestra un resumen y los últimos
12 avisos. SENT significa aceptado por SMTP, no garantiza recepción en bandeja.
FAILED indica que se agotaron los intentos y requiere revisión; PREVIEW nunca
se procesa. Las notificaciones son únicas por pedido y destinatario lógico; un
fallo entre aceptación SMTP y registro de estado puede ocasionar un reenvío.

Antes de publicar: probar con buzones controlados, validar remitente y autenticación
de dominio, configurar límites de solicitudes/medidas antiabuso de checkout y
verificar que los correos comerciales y bancarios sean definitivos. No utilizar
datos ni direcciones de pruebas al activar el modo SMTP.
