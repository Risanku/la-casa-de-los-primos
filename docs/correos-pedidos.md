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

## Protecciones para habilitar compras por transferencia

- Confirmación de pedidos: cinco solicitudes por IP cada 15 minutos; la sexta responde 429. Cotización y login conservan sus límites independientes.
- Hasta 10 unidades por pedido y 5 de una misma variante (incluidas líneas repetidas). Para cantidades mayores, coordinar por WhatsApp.
- Un pedido de transferencia pendiente por correo o teléfono normalizado. Las reservas se verifican en una transacción Serializable antes de descontar stock. Un reintento idempotente conserva el pedido previo, sujeto al límite de IP.
- No se cancelan pedidos automáticamente; el administrador debe confirmar el pago o cancelar y liberar el stock. Estos controles reducen el abuso; no verifican la propiedad del correo o teléfono ni impiden completamente el abuso distribuido. Los contadores de IP son locales al proceso.
- En modo SMTP, la API rechaza la creación si faltan las instrucciones de transferencia reales o los datos bancarios requeridos. El modo preview local sigue permitiendo pruebas.
- Verificar que el destinatario comercial, el banco, el titular, la cuenta, el retiro y las instrucciones reales sean correctos antes de habilitar compras. Mantener Mercado Pago y envío a domicilio sin confirmación automática hasta su integración.

Pruebas unitarias (desde la raíz, con dependencias instaladas):

```sh
npx --no-install tsx --test tests/checkout-policy.test.ts
```

En una base local aislada, con ORDER_EMAIL_MODE=preview y el checkout habilitado localmente, probar: cotizar 10 unidades de dos variantes (éxito), 6 de una variante o 11 en total (400); enviar un pedido válido y repetir la misma clave (mismo pedido sin reservar dos veces); intentar otra compra con el mismo correo o teléfono (409 sin cambio en stock); cancelar la primera desde administración (restaura stock y permite comprar de nuevo); tras reiniciar la API local, con seis solicitudes inválidas al endpoint de confirmación, la sexta debe responder 429 y las cinco previas 400. No hacer pedidos de prueba en producción.
