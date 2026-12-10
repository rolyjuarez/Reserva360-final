# Evaluación de resiliencia — Reserva360

## Comportamiento comprobado en código
Booking envía `fetch` a Inventory dentro de un `try/catch`, no configura timeout, retry, backoff, circuit breaker ni bulkhead. Si la conexión falla antes de recibir respuesta, responde 503 `INVENTORY_SERVICE_UNAVAILABLE` y no agrega booking. La aplicación no expone idempotency key. Una pérdida de respuesta después de mutar Inventory podría dejar un resultado ambiguo.

## Matriz segura

| Caso | Hipótesis | Inyección local | Señal esperada | Recuperación/rollback | Estado |
|---|---|---|---|---|---|
| Dependencia caída | Booking falla controladamente y no confirma | Prueba INT-05 apunta a puerto loopback sin listener | HTTP 503 y cero bookings | Detener Booking; levantar Inventory limpio y repetir flujo de éxito | Implementado; NOT RUN |
| Input inválido con dependencia caída | La validación precede la llamada a Inventory | INT-04 usa URL inaccesible y nights=0 | HTTP 400, no 503; cero bookings | No hay estado de proveedor que recuperar | Implementado; NOT RUN |
| Timeout de proveedor lento | No hay timeout explícito; request puede quedar esperando la plataforma | No automatizar hasta acordar límite aceptable; usar mock local con respuesta retrasada | Medir duración y límite Node/runtime | Terminar mock/proceso; no reintentar POST | No implementado; brecha |
| Error HTTP 5xx del proveedor | Booking actualmente parsea JSON y propaga status si response no-ok | No existe ruta 5xx en Inventory; servidor simulado local se puede añadir | Status/body podrían propagarse; verificar antes de definir aceptación | Sustituir mock y verificar salud de negocio | No implementado |
| Reintentos/circuit breaker | No hay mecanismos existentes | No aplica | No afirmar protección; retry de POST arriesga doble efecto | No hacer retries automáticos | Brecha de producto, fuera de modificación |
| Recuperación | Al restaurar Inventory, nueva reserva debe funcionar | Reiniciar Inventory y Booking con estado limpio; repetir INT-01 | 201, una reserva, habitación held | Reiniciar procesos | Por ejecutar |

La prueba de fallo queda restringida a procesos locales propios y un puerto efímero; no aplica fallos a ningún sistema compartido. Health confirma disponibilidad básica, no el flujo completo.
