# Manual del panel de tu tienda

Entra en **tudominio.es/admin** desde el móvil o el ordenador con tu email y tu contraseña.
Consejo: en el móvil, abre esa dirección y usa «Añadir a pantalla de inicio» para tenerlo como una app.

---

## Publicar una pieza (1 minuto)

1. Pulsa **Nueva pieza** (en Inicio o en Productos).
2. **Fotos:** pulsa «Hacer fotos o elegir de la galería». Puedes subir hasta 8. La primera es la
   principal; para cambiarla, pulsa la ⭐ de otra foto. Se comprimen solas.
3. **Título:** qué pieza es + marca + modelo. Ejemplo: *Faro delantero izquierdo Seat Ibiza 6J*.
   Así te encuentran en Google y en el buscador de la tienda.
4. **Precio** (con IVA) y **unidades** (normalmente 1).
5. **Estado:** Nuevo, Usado o Reacondicionado. Si tiene algún detalle, escríbelo en *Observaciones*.
6. **Categoría**, **tamaño del paquete** (peso) y **medidas del paquete** ya embalado: elige un tamaño
   rápido (Pequeño 40×30×20, Mediano 80×40×20, Grande 120×50×30, Largo 200×30×20 para lips y taloneras,
   Muy grande 190×60×50 para paragolpes) o **Medidas exactas**. La agencia cobra por volumen: con las
   medidas el cliente paga el envío real. Debajo verás cuánto «pesa» la pieza para la agencia.
7. *(Recomendado)* Abre **Más detalles**: referencia de la pieza, marca, modelo, compatibilidad y descripción.
8. Pulsa **Publicar pieza**. Aparece en la tienda en unos minutos.

**Duplicar:** si tienes piezas parecidas, abre una y pulsa **Duplicar pieza**.
**Ocultar sin borrar:** desmarca *Visible en la tienda*.
**Cuando se vende la última unidad**, la pieza aparece como «Vendido» automáticamente.

## Cuando llega un pedido

Recibirás un email «🛒 Nuevo pedido». En el panel, **Pedidos → Por preparar**:

1. Abre el pedido. Verás los productos, la dirección y el teléfono del cliente.
   - **Copiar dirección:** para pegarla en GLS.
   - **Hoja de pedido:** para imprimir y meter en el paquete.
2. Pulsa **Marcar como «Preparando»** mientras lo empaquetas (opcional).
3. Haz el envío con GLS **como lo haces siempre**.
4. Pega el **número de seguimiento** de GLS y pulsa **Marcar como enviado**.
   El cliente recibe un email con el seguimiento.
5. Cuando se entregue, pulsa **Marcar como entregado**.

## Cancelar o devolver dinero

En el pedido → **Cancelar pedido**. Puedes elegir:
- **Reembolsar** el importe al cliente (se hace automáticamente con Stripe).
- **Devolver las unidades al stock** (la pieza vuelve a estar a la venta).

Si un cliente **desiste** de la compra (tiene 14 días), verás un aviso rojo en el pedido y te llegará
un email. Organiza con él la devolución y, cuando recibas la pieza, cancela el pedido con reembolso.

## Ajustes

- **Tienda:** nombre, tus datos (obligatorios por ley: aparecen en el aviso legal), teléfono,
  WhatsApp, email donde recibir los avisos.
- **Envíos:** lo que cobras por el envío según el peso, desde qué importe es gratis, el divisor del
  peso volumétrico que te aplica GLS, el recargo por pieza voluminosa y la medida máxima que envías.
- **Venta:** desactiva *Aceptar pedidos* si te vas de vacaciones (la tienda se sigue viendo, pero no se puede pagar).

## Estadísticas

Ventas, pedidos, visitas, productos más vistos, más añadidos al carrito y más vendidos.
No usan cookies ni guardan datos de los visitantes.

## Dudas frecuentes

- **He cambiado un precio y no lo veo en la tienda:** espera unos minutos (caché). Al pagar, el
  precio y el stock siempre se comprueban en tiempo real.
- **Un producto pone «Reservado temporalmente»:** alguien está pagándolo. Si no termina, vuelve a
  estar disponible en unos 30 minutos.
- **Olvidé la contraseña:** en la pantalla de acceso, «He olvidado mi contraseña».
- **El cobro llega a tu cuenta** desde Stripe (panel de Stripe → Saldos), según el calendario de pagos de Stripe.

## Códigos promocionales

En **Ajustes → Promociones** escribe el código que compartirás con el cliente (por ejemplo, `ALERONES15`), el porcentaje y el alcance: todos los productos, sólo las categorías marcadas, o todas excepto las marcadas. Puedes editarlo, desactivarlo/reactivarlo o eliminarlo. Los códigos no distinguen mayúsculas y minúsculas, y sólo se admite uno por pedido. El descuento se aplica al precio de los productos, no al envío. No hace falta configurar Stripe manualmente: el servidor verifica el código y calcula el importe definitivo antes de reservar stock. Si modificas/desactivas un código antes de que el cliente inicie el pago, el cliente tendrá que volver a aplicarlo. Un pedido ya creado conserva su importe y descuento; no se cambia a posteriori.
