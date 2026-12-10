# Flujos UI/E2E

| ID | Requisito | Acción | Resultado verificable |
|---|---|---|---|
| UI-01 | RQ-04 catálogo | Abrir `/` | Título visible, tres habitaciones y estado operativo |
| UI-02 | RQ-04 no disponible | Revisar R103 | Marca “No disponible”; opción no existe en selector |
| UI-03 | RQ-04 reserva válida | Completar nombre, habitación y noches | Mensaje incluye ID B#### confirmado |
| UI-04 | RQ-04 validación | Enviar formulario con nombre vacío | Validación HTML requerida, no se crea reserva |
| UI-05 | RQ-04 estado posterior | Reservar R101 | R101 deja el selector y la reserva se ve en listado CONFIRMED |

Los selectores usan roles, labels y texto de UI observables. No se usan XPath ni pausas fijas. La configuración levanta tres procesos con puertos dedicados y estado nuevo.
