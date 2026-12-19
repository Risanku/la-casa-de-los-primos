# Correos de pedidos

En Administración > Configuración, el correo comercial es obligatorio y recibe los
avisos de cada compra nueva. Cada comprador debe indicar también su correo.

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

Configurar estas variables en el .env privado del backend (o el entorno del
servicio). No subir contraseñas a Git. Los valores son ejemplos de formato,
no credenciales ni un servidor real:

```dotenv
ORDER_EMAIL_MODE=preview
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

Una vez elegido el servicio de correo, completar los datos SMTP suministrados
por el proveedor. SMTP_FROM debe ser una dirección habilitada para el remitente.
Para el puerto 465 se usa TLS implícito; en otros puertos se exige STARTTLS.
Cambiar ORDER_EMAIL_MODE a smtp únicamente para activar el envío real y reiniciar
la API. El aviso al administrador se dirige al correo comercial guardado en la web.
No se necesita configurar ni exponer una clave de correo en el panel.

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
