# Matriz de trazabilidad — Reserva360

| Requisito | Riesgo | Nivel | Artefacto previsto | Evidencia requerida | Estado |
|---|---|---|---|---|---|
| RQ-01 Estrategia | Todos | Plan | `qa-deliverables/01-strategy/test-strategy.md` | Riesgos, criterios, cobertura y gates documentados | Pendiente |
| RQ-02.a Reserva exitosa | R-01 | Integración real | `integracion/*.spec.js` | 201 + booking confirmado + habitación no disponible | PASS |
| RQ-02.b No disponible | R-02 | Integración real | `integracion/*.spec.js` | 409 `ROOM_UNAVAILABLE`, sin booking | PASS |
| RQ-02.c No encontrada | R-03 | Integración real | `integracion/*.spec.js` | 404 `ROOM_NOT_FOUND`, sin booking | PASS |
| RQ-02.d Datos inválidos | R-04 | Integración | `integracion/*.spec.js` | 400 y no se consume Inventory | PASS |
| RQ-02.e Inventory caído | R-05 | Integración + fallo simulado | `integracion/*.spec.js` | 503 y no booking confirmado | PASS |
| RQ-03 contratos (5) | R-06 | Contract/Pact | `qa-deliverables/03-contract/` + tests | Pact consumer y provider verificados | Pendiente |
| RQ-04 UI (5) | R-07 | UI/E2E | `ui/*.spec.js` | Flujos visibles y aislados | PASS |
| RQ-05 k6 (4 escenarios) | R-08 | Rendimiento | `performance/`, `qa-deliverables/05-performance/results/` | Cuatro perfiles, thresholds y resúmenes | PASS |
| RQ-06 CI/CD | R-09 | Automatización | `.github/workflows/` | Gates rojos ante fallo y artifacts | Preparado; no remoto |
| RQ-07 README/demo | R-10 | Documentación | `README.md`, deliverables | Comandos reproducibles y brechas | Actualizado |
| RQ-08 evidencia real | R-11 | Revisión | `qa-deliverables/FINAL-REPORT.md` | Comandos y estado PASS/FAIL/NOT RUN | Actualizado |
