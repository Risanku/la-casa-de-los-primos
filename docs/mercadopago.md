# Checkout Pro con Orders API (Uruguay)

Este PR no activa Mercado Pago ni modifica los precios. El total UYU sale del
backend, sin el descuento del 10% por transferencia. Solo retiro en local.
No solicitamos ni almacenamos datos de tarjetas.

## Cuenta y configuración

En https://www.mercadopago.com.uy/developers/es, Camila debe crear una aplicación
Checkout Pro con Orders en la cuenta **del negocio** de Uruguay (no una cuenta
de Gastón ni una integración marketplace). La acreditación corresponde a esa
cuenta. Los fondos, costos y plazos de liquidación se administran en Mercado Pago.

Configurar exclusivamente credenciales de prueba para el ambiente de desarrollo:
`MP_ACCESS_TOKEN`, `MP_SELLER_ID` (ID numérico del vendedor de esa cuenta y
entorno), `MP_WEBHOOK_SECRET` (firma del webhook), `MP_RETURN_BASE_URL`
(origen HTTPS de la web de pruebas sin path, query ni fragmento; en producción
puede quedar vacío y usa PUBLIC_SITE_URL). No imprimir, compartir ni versionar
credenciales. Habilitar el backend y la web de prueba con
`ENABLE_MERCADOPAGO_CHECKOUT=true` y `NEXT_PUBLIC_ENABLE_MERCADOPAGO_CHECKOUT=true`.
No usar producción para el retorno o el webhook de prueba.

En Webhooks seleccionar las notificaciones de Orders de Checkout Pro, y apuntar
al HTTPS de prueba + `/api/checkout/webhook`. Verificar que proxy preserve los
headers x-signature/x-request-id y query data.id. El entorno de prueba debe
enrutar exactamente el retorno /checkout/resultado y el webhook a la instancia
local, sin publicar la base de datos ni las rutas administrativas.

Referencias oficiales:
- https://www.mercadopago.com.uy/developers/es/docs/checkout-pro-orders/create-order
- https://www.mercadopago.com.uy/developers/es/docs/checkout-pro-orders/notifications
- https://www.mercadopago.com.uy/developers/es/reference/online-payments/checkout-pro/cancel-order/post

## Pruebas previas a merge

Desde la raíz, con Node 22 y dependencias instaladas:
```sh
npx --no-install tsx --test tests/checkout-policy.test.ts tests/mercadopago-policy.test.ts
npm run db:generate
# Solo con DATABASE_URL de una base local aislada y respaldo:
npx --no-install prisma migrate deploy
npm run build
npm audit --omit=dev
```
Mantener ORDER_EMAIL_MODE=preview localmente. Primero verificar las transferencias
y los límites del PR #5, incluyendo una reserva pendiente por contacto entre los
dos métodos. Después con comprador y medios de pago del sandbox:
- Cotización MP usa precio publicado UYU, sin descuento. Manipular el total da
  409 sin reserva. El stock se decrementa antes de redirigir, una sola vez.
- Abrir enlace en Mercado Pago; repetir el mismo pedido, incluso después de
  perder la respuesta, no debe generar otra order ni descontar stock.
- Confirmar un pago simulado; volver a la web no debe probar pago. La API debe
  verificar cuenta, referencia, moneda, total, importe pagado y acreditación
  desde GET /v1/orders/{id}. El pedido pasa a PAID y genera dos PREVIEW.
- Reenviar la notificación firmada varias veces; sin duplicar mensajes ni stock.
  Sin firma o con firma alterada, 401. Rutas privadas sin JWT, 401.
- Abandonar el enlace, esperar expiración o cancelar una order impaga desde el
  panel. Solo devolver stock cuando API remota confirma estado canceled/expired
  y total_paid_amount cero, o monto omitido con detalle terminal explícito, sin registros de transacciones o solo pagos canceled/canceled_transaction sin importe pagado ni capturado. No duplicar con reconciliación o cancelación repetida.
- Probar pagos rechazados, pendientes, reembolsos, contracargos, errores de red,
  búsqueda de order por referencia, carreras webhook/cancelación y reintentos.
  Verificar que no se pueda preparar un pago dudoso. Atención especial al formato
  real de campos, firma y códigos de sandbox; no se ha validado con cuenta real.
- Probar las dos banderas por separado; las transferencias deben seguir
  funcionando cuando Mercado Pago esté apagado.

## Operación y fallos

La reserva está en PostgreSQL (Serializable), la solicitud remota se guarda con
la misma clave de idempotencia. Un intento ambiguo se puede reenviar durante diez
minutos, y el reconciliador consulta los pedidos pendientes y busca por referencia
durante los primeros 29 días. El resultado de una búsqueda vacía **no** autoriza
liberar stock. Si no se recupera la order, un administrador debe revisar con
Mercado Pago; no manipular stock manualmente sin confirmar que no existe cobro.
La expiración se solicita a 30 minutos; esto no equivale a una liberación local
programada, y un pago offline o en procesamiento puede mantener la reserva más
tiempo. Cancelaciones con transacciones activas, reembolsadas, cobradas o datos contradictorios, rechazos/reembolsos/contracargos quedan en revisión; no se automatiza
reembolso ni devolución de stock posterior al pago. Los avisos se generan solo
al acreditarse, y el panel vuelve a consultar el pago antes de preparar/entregar.
Limitar acceso a los logs y respaldar DB antes de migrar.

## Producción (solo después de aprobación y auditoría)

Aplicar migración aditiva en el despliegue oficial del servidor; verificar que la
configuración externa de doas app propague las variables de API y el ARG web
NEXT_PUBLIC_ENABLE_MERCADOPAGO_CHECKOUT. Mantener ambas banderas false mientras se
prueba el despliegue. Configurar credenciales de producción de la cuenta del
negocio vía archivo privado, nunca en chat ni Git. Webhook HTTPS definitivo:
https://lacasadelosprimos.com.uy/api/checkout/webhook. Confirmar SMTP/contacto real.
Rebuild al habilitar la bandera web. Las transferencias siguen independientes.
Si hay incidente, desactivar nuevas compras MP sin quitar credenciales del
reconciliador; no desactivar la recepción de webhooks para pedidos ya creados.
No hacer pedidos ficticios ni pagos reales de prueba en producción.
