# Plan de pruebas de integración

| ID | Requisito | Setup y pasos | Resultado esperado | Resultado observado |
|---|---|---|---|---|
| INT-01 | RQ-02 éxito | Iniciar Booking+Inventory aislados; reservar R101; consultar ambos estados | HTTP 201, CONFIRMED, inventario no disponible, un booking | NOT RUN (dependencias no instaladas) |
| INT-02 | RQ-02 no disponible | Reservar R103 | HTTP 409 `ROOM_UNAVAILABLE`, cero bookings | NOT RUN |
| INT-03 | RQ-02 inexistente | Reservar R999 | HTTP 404 `ROOM_NOT_FOUND`, cero bookings | NOT RUN |
| INT-04 | RQ-02 inválido | Iniciar Booking con Inventory inaccesible; enviar nights=0 | HTTP 400 `VALIDATION_ERROR`, cero bookings (no llega a llamar inventario) | NOT RUN |
| INT-05 | RQ-02 dependencia | Iniciar Booking con URL local sin proveedor; reservar R101 | HTTP 503 `INVENTORY_SERVICE_UNAVAILABLE`, cero bookings | NOT RUN |
| INT-06 exploratoria | Caso adicional valorado | Dos POST concurrentes para R101 | Un booking confirmado y un conflicto; ejecución observada fue no determinista con HTTP 404 | FAIL — detalle en `concurrency-exploratory.md`; excluido del gate mínimo |

Cada caso inicia procesos con puertos efímeros y estado en memoria limpio. Solo INT-04/05 aíslan Inventory deliberadamente; el éxito y los errores funcionales usan Inventory real.
