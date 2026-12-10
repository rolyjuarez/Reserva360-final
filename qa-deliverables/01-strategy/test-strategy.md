# Estrategia integral de pruebas — Reserva360

## 1. Propósito y objetivos

Validar los flujos de consulta y reserva de Reserva360 en distintos niveles de prueba, con énfasis en la colaboración real entre Booking API e Inventory API, la compatibilidad de sus mensajes, los recorridos de usuario, el comportamiento bajo carga de laboratorio y los Quality Gates automatizados. La suite evalúa la aplicación recibida; no amplía funcionalidades de negocio.

## 2. Sistema y arquitectura observada

- Frontend + Gateway (puerto 3000): publica `public/`, atiende `/api/health` y proxifica rutas a los otros servicios.
- Inventory API (4001): habitaciones, disponibilidad y operación de reserva.
- Booking API (4002): valida datos de reserva, obtiene disponibilidad, solicita reserva a Inventory y registra una reserva confirmada.
- Flujo: UI → Gateway → Booking API → Inventory API; las consultas de catálogo pasan UI → Gateway → Inventory.
- Todas las colecciones son en memoria; reiniciar procesos restaura R101/R102 disponibles y R103 no disponible.
- Rutas observadas en `src/booking.js`, `src/inventory.js` y `src/gateway.js`; UI en `public/index.html` y `public/app.js`.

## 3. Alcance

**Incluye:** reserva válida, disponibilidad, estados 400/404/409/503, consistencia observable entre booking e inventario, contrato de Inventory consumido por Booking, cinco journeys UI, cuatro perfiles k6, reporte y CI.

**Fuera de alcance:** persistencia durable, autenticación, pagos, cancelación/modificación, fechas de estancia, despliegue, objetivos productivos de capacidad y garantías de concurrencia transaccional. No se probarán servicios externos.

## 4. Registro de riesgos

Escala cualitativa: probabilidad e impacto Bajo/Medio/Alto; prioridad alta cuando un fallo bloquea o confirma incorrectamente una reserva.

| ID | Riesgo / modo de fallo | Prob. | Impacto | Prioridad | Mitigación | Verificación |
|---|---|---|---|---|---|---|
| R-01 | Booking confirma sin reserva de inventario o estado inconsistente | Media | Alto | Alta | Validar ambas respuestas y estado de ambos servicios | Integración exitosa y efectos secundarios |
| R-02 | Habitación ya ocupada se vuelve a reservar | Media | Alto | Alta | Validar 409 y un solo booking | Integración 409 + UI disponibilidad |
| R-03 | ID inexistente se transforma en éxito/error opaco | Media | Medio | Media | Comprobar propagación 404 estructurada | Integración y Pact |
| R-04 | Payload inválido alcanza el proveedor o se acepta | Media | Medio | Media | Probar límites y ausencia de llamada | Integración con conteo de llamadas simulado |
| R-05 | Inventory no responde y Booking deja estado confirmado | Media | Alto | Alta | Prueba de dependencia caída; exigir 503 y cero booking | Integración de fallo aislado |
| R-06 | Cambio incompatible en método/ruta/campos rompe consumidor | Media | Alto | Alta | Pact consumer/provider en CI | Pact verification positivo y ejemplo negativo |
| R-07 | UI muestra estado desactualizado o permite selección inválida | Media | Alto | Alta | Assertions sobre selector, mensaje y lista luego de reservar | E2E Playwright |
| R-08 | Carga causa latencia/error por encima del objetivo de laboratorio | Desconocida | Medio | Media | Smoke en PR; perfiles mayores bajo demanda/local | k6 thresholds y análisis |
| R-09 | CI omite suites o usa comandos inválidos | Media | Alto | Alta | Ejecutar scripts package.json y artifacts | Validación local/YAML y ejecución workflow al habilitar Git |
| R-10 | Estado en memoria contamina pruebas/mediciones | Alta | Medio | Alta | Procesos aislados por suite y reinicio entre corridas | Repetición desde estado limpio |
| R-11 | Doble intento/concurrencia crea inconsistencias | Media | Alto | Alta | Registrar como límite; observar doble reserva, sin afirmar atomicidad | Caso exploratorio; defecto si dos confirmaciones |

## 5. Enfoque por nivel

| Nivel | Qué valida | Herramienta | Criterio de aceptación |
|---|---|---|---|
| Integración | Interacción real Booking→Inventory y efectos en ambos servicios | Playwright Test como runner/API client, servicios reales en puertos locales; servidor aislado para fallo de dependencia | Cinco escenarios diferenciados con códigos, estructura, side effects y aislamiento |
| Contrato | Expectativas explícitas del consumidor Booking para Inventory: método, ruta, status y payload | Pact JS | Cinco interacciones mínimas, consumer tests y provider verification ejecutables en CI |
| UI/E2E | Recorrido navegador/Gateway/Booking/Inventory y resultados visibles | Playwright | Cinco escenarios mínimos, locators por role/label, sin sleeps fijos, estado reiniciado |
| Rendimiento | Latencia/errores/checks en rutas representativas | k6 | Smoke obligatorio; objetivos de laboratorio p95 GET <800ms, reserva <1500ms, error <1%; load/stress/spike o soak documentados |
| Resiliencia | Caída/recuperación de dependencia y límites del comportamiento actual | Playwright/API con proveedor simulado local | Error controlado 503 y cero booking; no atribuir reintentos/circuit breaker que no existen |
| Unitarias | No hay lógica modular expuesta ni suite base | No incluida inicialmente | Reevaluar si se extrae lógica pura; no sustituye las pruebas obligatorias |
| Seguridad | No hay requisitos/autenticación en alcance | Revisión estática básica; no afirmar auditoría | Sin secretos en artefactos; riesgos de XSS por interpolación deben registrarse como observación |

**Distinción:** integración observa el comportamiento conjunto de servicios en ejecución. Pact prueba compatibilidad verificable entre expectativas consumidor/proveedor; una llamada HTTP con una aserción genérica no basta.

## 6. Datos, ambientes y aislamiento

- Node.js 20+; ambiente local, puertos 3000/4001/4002.
- Datos sintéticos exclusivamente.
- Servicios reiniciados por suite para recuperar fixtures in-memory. No se agregará endpoint reset a la aplicación.
- Las pruebas que reservan R101/R102 correrán de forma serial o en procesos independientes.
- El escenario de caída usa un proveedor simulado en loopback y puertos efímeros; nunca toca servicios externos.
- k6: solo localhost. Perfil smoke por defecto; stress/soak manuales y bajo demanda. IDs reservables se acotan mediante reinicio del servicio para evitar estado creciente.

## 7. Entrada, salida, suspensión y reanudación

**Entrada:** Node >=20, dependencias instaladas, puertos disponibles, suites configuradas y ambiente local identificado.

**Salida:** todas las suites requeridas pasan; Pact provider verification pasa; smoke satisface thresholds; artifacts se generan; no hay defectos críticos/altos abiertos sin aceptación documentada.

**Suspensión:** detener pruebas si el destino no es loopback/autorizado, si los servicios comparten un ambiente, si el consumo supera la carga definida, si hay estado contaminado o fallos de disponibilidad que impiden interpretar resultados.

**Reanudación:** limpiar/reiniciar procesos, confirmar URLs y fixtures, verificar readiness y repetir primero smoke antes de suites mayores.

## 8. Quality Gates y métricas

1. Formato/validación de configuración sin errores.
2. Integración: 5/5 escenarios pasan; fallo bloquea.
3. Contrato: 5 interacciones cubiertas y provider verification verde; cambio incompatible bloquea.
4. UI: 5/5 escenarios pasan en Chromium headless.
5. k6 smoke: error rate <1%, p95 GET <800 ms, p95 reserva <1500 ms. Son umbrales académicos del enunciado, no SLA productivo.
6. Resultados y reportes se publican como artifacts en CI.
7. Métricas: cobertura por requisitos/riesgos, tasa de éxito por suite, defectos por severidad, p90/p95/p99, `http_req_failed`, `http_reqs`, checks y número de defectos escapados.

## 9. Suspensiones conocidas y supuestos

- El enunciado llama “servicios REST independientes” a Booking e Inventory; el código confirma procesos y puertos separados y llamada HTTP directa.
- Booking no implementa timeout explícito, reintentos, backoff, circuit breaker ni idempotency key. No se espera ni se afirmará ese comportamiento.
- La operación `POST /rooms/:id/reserve` no recibe body y muta estado. Si una respuesta se pierde después de reservar, una repetición puede ser ambigua.
- El escenario exigido como “error del proveedor” no está definido con detalle en el brief; se modelará como proveedor inaccesible y respuesta 503 del consumidor.
- Thresholds k6 se toman del enunciado para load smoke/gate; los perfiles más exigentes son exploratorios.
- Repo Git vacío al iniciar: el workflow se entrega, pero disparadores remotos y evidencia de Actions requieren conectar este directorio a un repositorio.
