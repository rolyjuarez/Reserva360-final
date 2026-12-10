# Informe de atención del Proyecto Final Reserva360

**Documento base:** `docs/Enunciado_Proyecto_Final_Reserva360.docx`  
**Fecha de elaboración:** 10 de diciembre de 2026  
**Propósito:** explicar punto por punto cómo se atendió el enunciado, qué pruebas existen, qué validan, su estado y cómo reproducirlas.

## 1. Resumen ejecutivo

El trabajo se enfocó en asegurar la aplicación distribuida existente, sin ampliar sus funcionalidades de negocio. Se documentó la estrategia, se prepararon pruebas de integración Booking–Inventory, contratos Pact, recorridos UI con Playwright, cuatro perfiles k6 y un workflow GitHub Actions.

Según el informe de ejecución disponible (`qa-deliverables/FINAL-REPORT.md`), integración (5 escenarios obligatorios), Pact consumidor/proveedor, UI (5 recorridos) y los cuatro perfiles k6 aprobaron en local. La prueba adicional de concurrencia falló de forma no determinista y se conserva como hallazgo fuera del gate mínimo. El workflow está preparado, pero no hay evidencia de una ejecución remota en GitHub. Por eso el estado global se considera **READY WITH GAPS**, no una aprobación completa de CI remoto.

## 2. Cómo ejecutar y reproducir

Requisitos: Node.js 20 o superior, npm, Playwright Chromium y k6 para rendimiento.

```bash
npm ci
npx playwright install chromium
```

Las suites funcionales levantan sus procesos/configuración de prueba según los scripts del proyecto:

```bash
npm run test:integration
npm run test:contract
npm run test:ui
npm test
```

Para k6, iniciar primero la aplicación en una terminal y ejecutar un perfil en otra. Reiniciar la aplicación antes de cada perfil restablece las habitaciones en memoria.

```bash
npm start
npm run test:smoke
npm run test:load
npm run test:stress
npm run test:spike
```

Los perfiles de rendimiento deben ejecutarse solo contra localhost o un ambiente de prueba expresamente autorizado. Los comandos de arranque de servicios individuales son `npm run start:gateway`, `npm run start:inventory` y `npm run start:booking`.

Los scripts k6 crean la carpeta `artifacts/` con un helper Node compatible con Windows y Unix. En Windows buscan k6 en el PATH o en `C:\Program Files\k6\k6.exe`. En PowerShell ejecutar el comando sin una barra invertida al final (por ejemplo, `npm run test:smoke`).

## 3. Atención de objetivos y actividades del enunciado

### 3.1 Contexto, arquitectura y alcance (secciones 1 y 4)

Se tomó la aplicación entregada como sistema bajo prueba. El frontend y gateway usan el puerto 3000; Inventory API, 4001; Booking API, 4002. El flujo principal es UI → Gateway → Booking → Inventory; el catálogo consulta Inventory. Los datos se mantienen en memoria: R101 y R102 disponibles, R103 no disponible. Reiniciar los procesos restablece el estado inicial.

El proyecto verifica ese comportamiento distribuido en varios niveles. Persistencia, pagos, autenticación, despliegue y garantías transaccionales de concurrencia quedan fuera del alcance implementado.

### 3.2 Objetivo general y objetivos específicos (secciones 2 y 3)

La estrategia integral se materializa en los artefactos y pruebas descritos en las secciones siguientes. Los riesgos, herramientas, datos, criterios y gates están en `qa-deliverables/01-strategy/test-strategy.md`; la relación requisito-riesgo-evidencia se inicia en `qa-deliverables/00-intake/traceability-matrix.md`. El detalle de resultados ejecutados se consolida en `qa-deliverables/FINAL-REPORT.md` y en los informes de rendimiento.

### 3.3 Test Strategy (sección 5.1)

**Atención:** documentada en `qa-deliverables/01-strategy/test-strategy.md`.

Incluye arquitectura y alcance, exclusiones, once riesgos priorizados con probabilidad/impacto/mitigación, enfoque para integración/contrato/UI/rendimiento/resiliencia, herramientas, ambiente local, datos sintéticos, aislamiento por procesos, criterios de entrada/salida/suspensión/reanudación y Quality Gates con métricas.

**Pruebas:** revisión documental, no es una suite automatizada.  
**Estado:** documento preparado; la revisión es documental.  
**Comando:** no aplica. La estrategia se consulta directamente en el archivo indicado.

### 3.4 Pruebas de integración, mínimo cinco (sección 5.2)

**Implementación:** `integracion/booking-inventory.integration.spec.js`; servicios y configuración en `integracion/services.js` y `playwright.integration.config.js`. Playwright ejerce Booking e Inventory en procesos locales aislados. Se simula únicamente la caída de proveedor en un puerto loopback sin listener.

| ID / prueba | Qué valida y resultado esperado | Estado reportado |
|---|---|---|
| INT-01 Reserva exitosa | Booking consulta Inventory, confirma R101 con HTTP 201 y el inventario queda reservado; verifica el booking y el efecto en ambas APIs. | PASS |
| INT-02 Habitación no disponible | Reservar R103 devuelve HTTP 409 `ROOM_UNAVAILABLE`; no se confirma una reserva. | PASS |
| INT-03 Habitación inexistente | Reservar R999 propaga HTTP 404 `ROOM_NOT_FOUND` de forma controlada; no se crea booking. | PASS |
| INT-04 Datos inválidos | `nights=0` devuelve HTTP 400 `VALIDATION_ERROR`; con Inventory inaccesible comprueba que la validación evita la dependencia y no crea booking. | PASS |
| INT-05 Inventory inaccesible | Sin proveedor en el puerto configurado, Booking responde HTTP 503 `INVENTORY_SERVICE_UNAVAILABLE` y no crea reserva confirmada. | PASS |
| INT-06 Concurrencia (adicional exploratoria) | Dos intentos simultáneos por R101; se esperaba una confirmación y un conflicto. Se observaron dos HTTP 404 en una corrida, frente a 201/409 en una ejecución anterior. | FAIL no determinista; hallazgo abierto, no gate mínimo |

**Comando de ejecución:**

```bash
npm run test:integration
```

El plan y resultados por caso están en `qa-deliverables/02-integration/integration-test-plan.md`; el análisis de INT-06 está en `qa-deliverables/02-integration/concurrency-exploratory.md`. La concurrencia indica una carrera potencial entre consultar disponibilidad y reservar; no se afirma atomicidad.

### 3.5 Pruebas de contrato, mínimo cinco (sección 5.3)

**Implementación:** consumer Pact en `contratos/consumer.pact.test.js`, verificación del proveedor en `contratos/provider.verify.js`, interacción versionada en `contratos/pacts/BookingApi-InventoryApi.json`.

| Verificación | Qué valida | Estado reportado |
|---|---|---|
| PACT-01 disponibilidad 200 | `GET /rooms/R101/availability`, estructura de habitación, disponibilidad y `checkedAt`. | PASS |
| PACT-02 habitación inexistente 404 | Estructura de error y código `ROOM_NOT_FOUND`. | PASS |
| PACT-03 disponibilidad falsa 200 | `GET` para R103 devuelve `available=false` con campos esperados. | PASS |
| PACT-04 reserva de inventario 200 | `POST /rooms/R101/reserve`, respuesta `reserved=true`, estado `HELD`. | PASS |
| PACT-05 error estable 404 | Verifica la forma estable del error de recurso inexistente. | PASS según reporte consolidado |
| PACT-06 conflicto 409 proveedor | Verificación del proveedor: reserva ocupada produce `ROOM_UNAVAILABLE`. | PASS según reporte consolidado |

La documentación contabiliza cuatro interacciones Pact consumidor y verificaciones de proveedor para 404/409. El criterio del proyecto pide cinco verificaciones; el informe de ejecución consolidado reporta el requisito como aprobado considerando los chequeos consumer/provider. Conviene distinguir ese conteo: son cinco o más verificaciones combinadas, aunque no todas son interacciones Pact consumer independientes. El proveedor comprueba la estructura real además de que exista JSON.

**Comando:**

```bash
npm run test:contract
```

El detalle de método, ruta, request/response y estados está en `qa-deliverables/03-contract/contract-map.md`. El script se ejecuta tanto localmente como en el workflow preparado.

### 3.6 Pruebas de UI, mínimo cinco (sección 5.4)

**Implementación:** `ui/reserva360.ui.spec.js`, configuración y fixtures en `ui/playwright.config.js` y `ui/fixtures.js`. Se usan aserciones visibles y locators mantenibles, sin pausas fijas declaradas en el plan.

| ID / prueba | Qué valida | Estado reportado |
|---|---|---|
| UI-01 Catálogo | La pantalla carga, presenta título, habitaciones y estado del servicio. | PASS |
| UI-02 No disponible | R103 aparece como no disponible y no se ofrece para selección. | PASS |
| UI-03 Reserva válida | Completa el formulario y ve confirmación con identificador de booking. | PASS |
| UI-04 Validación | Envío sin nombre activa validación comprensible y no registra reserva. | PASS |
| UI-05 Estado después de reservar | R101 deja de estar disponible en selector y la reserva confirmada aparece en el listado. | PASS |

**Comando:**

```bash
npm run test:ui
```

La descripción de escenarios está en `qa-deliverables/04-ui-e2e/ui-journeys.md`.

### 3.7 Rendimiento k6 (sección 5.5)

**Implementación:** `performance/reserva360.js`; plan en `qa-deliverables/05-performance/performance-plan.md`; resultados en `qa-deliverables/05-performance/performance-results.md`; resúmenes JSON en `qa-deliverables/05-performance/results/`.

| Perfil | Carga reportada | Detalle/propósito | Estado y resultados listados |
|---|---:|---|---|
| Smoke | 1 VU, 1 min | Comprobar escenario y endpoints. | PASS; 177 solicitudes, p95 GET 6.93 ms, p95 booking 15.83 ms, 0% errores, checks 100%. |
| Load | hasta 20 VUs, 6 min | Carga esperada y estabilidad. | PASS; 12,273 solicitudes, p95 GET 6.92 ms, p95 booking 11.46 ms, 0% errores, checks 100%. |
| Stress | hasta 60 VUs, 10 min | Explorar límites y degradación. | PASS; 56,406 solicitudes, p95 GET 6.70 ms, p95 booking 10.27 ms, 0% errores, checks 100%. |
| Spike | hasta 40 VUs, 3 min | Respuesta ante subida brusca y descenso. | PASS; 16,317 solicitudes, p95 GET 9.23 ms, p95 booking 13.43 ms, 0% errores, checks 100%. |

Thresholds reportados: `http_req_failed <1%`, p95 GET <800 ms, p95 reserva <1500 ms y checks >99%. Se registran `http_req_duration`, `http_req_failed`, `http_reqs`, checks y conflictos 409. Los conflictos tras agotar las dos habitaciones disponibles son resultados funcionales esperados; los reportes advierten que estas corridas no demuestran capacidad sostenida de reservas exitosas. Son mediciones locales, no un SLA productivo.

**Comandos:** con la aplicación local iniciada (`npm start`) y reiniciada antes de cada perfil:

```bash
npm run test:smoke
npm run test:load
npm run test:stress
npm run test:spike
```

JSON por perfil: `k6-smoke-summary.json`, `k6-load-summary.json`, `k6-stress-summary.json`, `k6-spike-summary.json` dentro de `qa-deliverables/05-performance/results/`. Resultados tabulados y análisis: `qa-deliverables/05-performance/performance-results.md`.

### 3.8 Pipeline CI/CD (sección 5.6)

**Implementación:** `.github/workflows/qa.yml`. Se configura para pull request hacia `main` y push a `main`; usa Node 20 y `npm ci`, instala Chromium, valida sintaxis, ejecuta integración, Pact, UI y k6 smoke. Un fallo de suite o threshold detiene el job. Se configura publicación de reportes como artifacts. No se configura despliegue.

**Estado:** workflow preparado, https://github.com/rolyjuarez/Reserva360-final/

**Comando de verificación local equivalente:**

```bash
npm ci
npx playwright install chromium
npm run test:integration
npm run test:contract
npm run test:ui
npm start
npm run test:smoke
```

El diseño del pipeline está descrito en `qa-deliverables/06-cicd/pipeline.md`. Los perfiles load/stress/spike no se ejecutan por defecto en PR.

### 3.9 Entregables finales y trazabilidad (secciones 6 y 7)

| Entregable solicitado | Ubicación/estado |
|---|---|
| Repositorio con aplicación y pruebas | Workspace actual; aplicación bajo `src/`, pruebas en `integracion/`, `contratos/`, `ui/` y `performance/`. |
| Test Strategy | `qa-deliverables/01-strategy/test-strategy.md`. |
| Suites de integración, contrato y UI | Carpetas indicadas; resultados consolidados en `qa-deliverables/FINAL-REPORT.md`. |
| Scripts k6 y análisis | `performance/reserva360.js` y `qa-deliverables/05-performance/`. |
| Pipeline y evidencias | `.github/workflows/qa.yml` preparado; ejecución remota pendiente. |
| README reproducible | `README.md`, incluye arquitectura, dependencias y comandos. |
| Presentación/demostración | No se encontró presentación como archivo en el inventario revisado; puede realizarse con las suites y el reporte como recorrido técnico. |
| Trazabilidad | `qa-deliverables/00-intake/traceability-matrix.md`; tener en cuenta la nota de discrepancias de estados abajo. |

### 3.10 Rúbrica de evaluación (sección 8)

La estrategia y riesgos se documentan; integración cubre cinco casos obligatorios; los contratos y pruebas UI se implementan; k6 cubre cuatro perfiles con thresholds/resultados; CI está definido pero no ejecutado remotamente; la documentación está en README y entregables. La evidencia de concurrencia es un fallo exploratorio que conviene exponer, y no ocultar, al presentar.

### 3.11 Criterios de calidad (sección 9)

Las pruebas usan validaciones de estados, payloads o efectos observables, no solo mensajes de consola. Los casos de integración/UI aíslan el estado en memoria mediante procesos nuevos y el rendimiento reinicia la aplicación antes de cada perfil. La limitación principal de calidad abierta es la concurrencia no determinista; también falta observar la ejecución real de los Quality Gates en GitHub Actions.

### 3.12 Aplicación base y requisitos de ejecución (sección 10)

El `package.json` declara Node `>=20`; el README indica instalación con npm, arranque mediante `npm start` y acceso a `http://localhost:3000`. Inventory y Booking exponen sus puertos locales 4001 y 4002. Reiniciar servicios restablece los datos de memoria.

**Comandos de uso básico:**

```bash
npm ci
npm start
```

Abrir `http://localhost:3000` en el navegador. Las pruebas y datos son académicos; no usar datos reales ni ejecutar carga contra producción.

## 4. Resultado global y pendientes conocidos

- **PASS reportado:** cinco pruebas mínimas de integración, suites de contrato consumidor/proveedor, cinco escenarios UI, y smoke/load/stress/spike k6 con los resultados descritos.
- **FAIL exploratorio:** concurrencia INT-06; resultado no determinista, detallado en `qa-deliverables/02-integration/concurrency-exploratory.md`.
- **NOT RUN:** workflow remoto de GitHub Actions; falta evidencia de ejecución en el repositorio remoto.
- **Limitación de rendimiento:** el inventario solo tiene dos habitaciones disponibles y el resto de iteraciones generan conflictos esperados; no concluir capacidad de reservas exitosas sostenidas.
- **Resiliencia:** no se implementan timeout, retry, backoff ni circuit breaker; se documentan como brechas del comportamiento, no como funcionalidades verificadas.

### Nota de consistencia documental

Algunos documentos previos no reflejan la última ejecución consolidada: `qa-deliverables/02-integration/integration-test-plan.md` y `qa-deliverables/07-resilience/resilience-matrix.md` todavía tienen `NOT RUN`, mientras `qa-deliverables/FINAL-REPORT.md` reporta las suites obligatorias aprobadas. La matriz `qa-deliverables/00-intake/traceability-matrix.md` deja RQ-01 y RQ-03 como pendientes pese a que el informe final describe estrategia y Pact ejecutado. Este informe utiliza el reporte final como fuente del estado consolidado y conserva la discrepancia de forma explícita; para auditoría formal, se deben sincronizar esas tablas con los logs originales de ejecución.

## 5. Índice de evidencias

- Enunciado legible: `docs/enunciado-proyecto-final.md`.
- Informe final de corridas: `qa-deliverables/FINAL-REPORT.md`.
- Matriz de trazabilidad: `qa-deliverables/00-intake/traceability-matrix.md`.
- Estrategia: `qa-deliverables/01-strategy/test-strategy.md`.
- Integración: `integracion/booking-inventory.integration.spec.js` y `qa-deliverables/02-integration/`.
- Pact: `contratos/consumer.pact.test.js`, `contratos/provider.verify.js`, `contratos/pacts/` y `qa-deliverables/03-contract/`.
- UI: `ui/reserva360.ui.spec.js` y `qa-deliverables/04-ui-e2e/ui-journeys.md`.
- Rendimiento: `performance/reserva360.js`, `qa-deliverables/05-performance/performance-results.md` y `qa-deliverables/05-performance/results/`.
- CI: `.github/workflows/qa.yml` y `qa-deliverables/06-cicd/pipeline.md`.
- Resiliencia: `qa-deliverables/07-resilience/resilience-matrix.md`.
