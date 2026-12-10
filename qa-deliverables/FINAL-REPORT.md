# Informe final de QA — Reserva360

## Estado general: READY WITH GAPS

Se prepararon artefactos para la estrategia y suites exigidas: integración, contratos Pact, Playwright UI, k6, CI y resiliencia. Las dependencias se instalaron con acceso npm y el lockfile permite `npm ci`. Las suites obligatorias de integración, Pact y UI pasaron. La prueba exploratoria de concurrencia falló de forma no determinista y queda documentada como hallazgo. Se ejecutaron smoke, load, stress y spike con k6 v1.8.3 en loopback; los cuatro perfiles aprobaron sus thresholds.

## Cobertura de requisitos

| Requisito | Artefacto | Estado/evidencia |
|---|---|---|
| RQ-01 Estrategia y riesgos | `01-strategy/test-strategy.md` | Preparado; revisión documental, no ejecución |
| RQ-02 Integración ≥5 | `integracion/booking-inventory.integration.spec.js` | 5/5 PASS; exploratorio de concurrencia FAIL (hallazgo, documentado) |
| RQ-03 Contratos ≥5 | `contratos/consumer.pact.test.js`, `contratos/provider.verify.js` | PASS: 4 interacciones consumer Pact + verificación provider 409 + provider verification |
| RQ-04 UI ≥5 | `ui/reserva360.ui.spec.js` | 5/5 PASS |
| RQ-05 k6 ≥4 escenarios | `performance/reserva360.js`, `05-performance/performance-results.md`, `05-performance/results/` | Smoke/load/stress/spike PASS; JSON de evidencia guardados |
| RQ-06 pipeline CI/CD | `.github/workflows/qa.yml` | Workflow preparado; sin ejecución remota |
| RQ-07 docs/demo | README y `docs/enunciado-proyecto-final.md` | Enunciado convertido; README actualizado |
| RQ-08 trazabilidad/evidencia | `00-intake/traceability-matrix.md` y este informe | Trazabilidad preparada; estados honestos |

## Comandos ejecutados

| Comando | Estado |
|---|---|
| `node --check` en servicios, suites JS y script k6 | PASS (validación sintáctica solamente) |
| `npm install --no-audit --no-fund` | PASS; 173 paquetes instalados |
| `npm ci --ignore-scripts --no-audit --no-fund` | PASS; 173 paquetes instalados desde lockfile |
| `npm install --offline --ignore-scripts` | FAIL: cache npm sin metadata de `@pact-foundation/pact` |
| `git ls-remote git@github.com:rolyjuarez/Reserva360-final.git HEAD` | BLOCKED: no se pudo resolver `github.com` por DNS |
| `npm ci && npm test` | PASS: integración 5/5, Pact consumer/provider + 409 PASS, UI 5/5 |
| k6 v1.8.3 smoke/load/stress/spike en loopback | PASS: cuatro perfiles y thresholds; JSON archivados bajo `05-performance/results/` |
| GitHub Actions remoto | NOT RUN; no se creó commit/push |

## Hallazgos y correcciones pendientes priorizadas

1. **Alta — Workflow sin ejecución remota:** validar la rama `main` y los artifacts cuando GitHub esté accesible.
2. **Media — Rendimiento de reservas:** el inventario ofrece dos habitaciones disponibles y no tiene reset; la mayoría de las solicitudes de reserva son conflictos tras agotarlas. Los resultados no demuestran capacidad de reservas exitosas sostenidas.
3. **Alta — Carrera concurrente:** una prueba exploratoria devolvió HTTP 404 en ambos POST simultáneos para R101, en lugar de la combinación esperada 201/409. Definir y estabilizar el comportamiento antes de promoverlo a gate.
4. **Media — Resiliencia:** Booking no implementa timeout, retry, backoff ni circuit breaker. No agregar reintentos ciegos a POST por el efecto lateral.


## Discrepancias del código frente a expectativas

- El sistema usa tres procesos HTTP separados como describe el enunciado.
- Inventario 404 y error 409 tienen objeto `{error:{code,message}}`.
- Inventory `POST /rooms/:id/reserve` devuelve 200 `HELD` o 409 `ROOM_UNAVAILABLE`; Booking primero consulta availability y normalmente produce su propio 409 sin invocar reserve cuando ve `available=false`.
- Datos in-memory; no endpoint de reset en la aplicación base.

## Cómo reproducir

1. `npm ci`
2. `npx playwright install chromium`
3. `npm run test:integration`
4. `npm run test:contract`
5. `npm run test:ui`
6. En terminal aparte, `npm start`; luego `npm run test:smoke`, `npm run test:load`, `npm run test:stress` o `npm run test:spike`
7. Limitar todos los perfiles al entorno local o un ambiente expresamente autorizado.

No se realizó deploy, commit ni push. El remoto solicitado no respondió a `git ls-remote` por DNS; el directorio `.git` local tampoco es un repositorio inicializado, así que no se pudo comprobar la rama `main` ni publicar el workflow.
