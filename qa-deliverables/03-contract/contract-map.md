# Mapa de contratos Booking API → Inventory API

| ID | Consumidor | Proveedor | Request | Respuesta esperada | Artefacto |
|---|---|---|---|---|---|
| PACT-01 | Booking API | Inventory API | GET `/rooms/R101/availability` | 200: roomId, available=true, checkedAt | `contratos/consumer.pact.test.js` |
| PACT-02 | Booking API | Inventory API | GET `/rooms/R999/availability` | 404: `error.code=ROOM_NOT_FOUND`, message | Igual |
| PACT-03 | Booking API | Inventory API | GET `/rooms/R103/availability` | 200: roomId, available=false, checkedAt | Igual |
| PACT-04 | Booking API | Inventory API | POST `/rooms/R101/reserve`, sin body | 200: roomId, reserved=true, status=HELD | Igual |
| PACT-05 | Booking API | Inventory API | GET `/rooms/R404/availability` | Error estable 404 `ROOM_NOT_FOUND` | consumer Pact |
| PACT-06 | Cliente de contrato | Inventory API | POST `/rooms/R102/reserve` en estado ocupado | 409 `ROOM_UNAVAILABLE` | provider contract check en `provider.verify.js` |

Pact genera `contratos/pacts/BookingApi-InventoryApi.json` al ejecutar consumer; `contratos/provider.verify.js` verifica el proveedor real. El POST 409 se modela como carrera con estado proveedor ocupado; el Booking actual evita el POST si la consulta previa ya indicó no disponible.

**Contexto:** `BookingApi` no envía POST a `/reserve` cuando la consulta previa retorna `available=false`; el contrato 409 corresponde a una carrera entre consulta y reserva. Pact lo verifica con un estado del proveedor ocupado, sin asumir que ese intercambio ocurra en el flujo normal.
