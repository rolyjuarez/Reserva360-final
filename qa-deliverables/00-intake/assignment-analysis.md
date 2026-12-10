# Análisis inicial — Reserva360

## Resumen
El proyecto académico solicita una estrategia integral de QA para la aplicación distribuida Reserva360. El objetivo es probar la aplicación base, no ampliar sus funcionalidades de negocio. Requisitos y cantidades obligatorias están transcritos desde `docs/enunciado-proyecto-final.md`, convertido de `docs/Enunciado_Proyecto_Final_Reserva360.docx` según `docs/Uso_ia_qa.docx`.

## Requisitos y aceptación

| ID | Requisito | Aceptación del enunciado |
|---|---|---|
| RQ-01 | Test Strategy | Arquitectura, alcance, ≥5 riesgos priorizados, niveles, herramientas, ambiente/datos, entry/exit/suspensión/reanudación, gates y métricas. |
| RQ-02 | Integración | ≥5 escenarios diferenciados para Booking→Inventory: éxito, no disponible, inexistente, inválido sin llamada, inventario caído sin booking confirmado. Playwright solicitado; pruebas organizadas en carpeta `integracion`. |
| RQ-03 | Contrato | ≥5 verificaciones Booking consumidor / Inventory proveedor: availability 200, not found 404, conflict 409, reserve 200, error estable; Pact solicitado e integrado al pipeline. |
| RQ-04 | UI | ≥5 E2E: catálogo, no disponible no elegible, reserva válida, validación comprensible, estado actualizado después de reservar. Playwright; carpeta `ui`. |
| RQ-05 | Rendimiento | ≥4 escenarios k6: smoke, load, stress, spike o soak; métricas `http_req_duration`, `http_req_failed`, `http_reqs`, checks; thresholds, resultado/análisis y recomendaciones. Carga solo local/autorizada. |
| RQ-06 | CI/CD | GitHub Actions en PR a main y push a main; Node, instalación/build, integración, contrato, UI, smoke perf gate, reportes/artifacts. Sin deploy por defecto. |
| RQ-07 | Documentación/demo | README reproducible, trazabilidad, comandos y evidencia; presentación/demo. |
| RQ-08 | Calidad de pruebas | Aserciones reales, aislamiento, independencia, trazabilidad y resultados no inventados. |

## Inventario comprobado en fuente

| Componente | Puerto | Responsabilidad / interfaz observada |
|---|---:|---|
| Frontend + Gateway | 3000 | Sirve `public/`; `/api/inventory/rooms...` proxifica a Inventory; `/api/bookings/bookings` proxifica a Booking; `/api/health`. |
| Inventory API | 4001 | `GET /health`, `GET /rooms`, `GET /rooms/:id`, `GET /rooms/:id/availability`, `POST /rooms/:id/reserve`. |
| Booking API | 4002 | `GET /health`, `GET /bookings`, `POST /bookings`. Valida customerName no vacío, roomId string, nights entero 1–30; consulta disponibilidad y luego reserva en Inventory. |

El frontend llama a Gateway; Booking consume directamente Inventory usando `INVENTORY_URL`. Inventory y Booking guardan datos en memoria. Datos: R101 y R102 disponibles; R103 no disponible. La aplicación se inicia con `npm start` (tres procesos).

## Baseline del repositorio
- Aplicación Node/Express CommonJS; `package.json` exige Node >=20.
- No se encontraron pruebas automatizadas, workflow, lockfile, OpenAPI ni contrato versionado en la carpeta actual al inicio.
- La carpeta inicial `.git` está vacía/no válida como repositorio Git.
- Se encontraron las nueve Agent Skills en el proyecto hermano original y se copiaron solo sus instrucciones a `.github/skills/` en este workspace.
- Comandos de ejecución inicial: inspección estática; no se ejecutaron pruebas porque aún no existían.

## Riesgos y decisiones iniciales
- RQ-02 falla de dependencia debe ser aislado con servidor simulado, mientras las rutas normales de integración usarán los servicios reales.
- Reserva modifica estado de inventario en memoria: cada prueba debe reiniciar procesos o usar IDs/datos separados.
- Sin API de reset, la opción segura para suites es iniciar servicios nuevos por suite/proceso.
- La especificación de error del inventario y booking en error 404/409 se deriva del código actual y debe comprobarse en ejecución.
- El requisito de caso adicional de concurrencia es valorado, no obligatorio; no se afirmará atomicidad dado que el flujo availability+reserve no es transaccional.
- El contrato error estable solicitado no define un endpoint 5xx específico; la disponibilidad caida solo produce un error 503 propio de Booking, no de Inventory. Se documentará como error de dependencia simulado.

## Preguntas abiertas
- Ninguna bloquea avanzar con la aplicación tal como está. Se marcarán como supuestos los thresholds de laboratorio y la falta de reset de datos.
