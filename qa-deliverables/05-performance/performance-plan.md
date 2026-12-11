# Rendimiento k6 — Reserva360
  
## Escenarios  

| Perfil | Carga propuesta | Duración | Ejecución |
|---|---:|---:|---|
| Smoke | 1 VU | 1 min (configurable) | `npm run test:smoke` |
| Load | rampa 1→5→20 VUs | 6 min | `npm run test:load` |
| Stress | incrementos hasta 60 VUs | 10 min en cinco escalones de 2 min | `npm run test:stress` |
| Spike | 1→5→40 VUs, sostenido y baja | 3 min | `npm run test:spike` |

Los valores son de laboratorio. El stress se puede acotar con `STRESS_TARGET=10,20,40,60,60`; cada etapa dura `STRESS_STAGE_DURATION` (2m por defecto).

## Resultados ejecutados

Los cuatro perfiles se ejecutaron contra `127.0.0.1:3000` con k6 v1.8.3. Todos pasaron los thresholds configurados. Tabla comparativa y análisis: `performance-results.md`; JSON de cada ejecución: `results/`.

| Perfil | VUs máx. | Duración | Solicitudes | p95 GET | p95 Booking | Errores HTTP | Checks |
|---|---:|---:|---:|---:|---:|---:|---:|
| Smoke | 1 | 1 min | 177 | 6.93 ms | 15.83 ms | 0% | 100% |
| Load | 20 | 6 min | 12,273 | 6.92 ms | 11.46 ms | 0% | 100% |
| Stress | 60 | 10 min | 56,406 | 6.70 ms | 10.27 ms | 0% | 100% |
| Spike | 40 | 3 min | 16,317 | 9.23 ms | 13.43 ms | 0% | 100% |

Los conflictos 409 registrados en cada corrida fueron esperados al agotarse R101/R102. Las reservas posteriores verifican el rechazo funcional; no representan 409 transport errors.

## Métricas y thresholds

Se registran `http_req_duration`, `http_req_failed`, `http_reqs`, `checks` y contador `reservation_conflicts`. En load/smoke se proponen del enunciado: error de transporte <1%, p95 consultas de habitaciones <800 ms, p95 solicitudes de reserva <1500 ms y checks >99%. Son gates provisionales académicos, no objetivos de producción.

Los 409 por agotamiento de las dos habitaciones disponibles son resultados funcionales previstos, se miden aparte y no se cuentan como error HTTP gracias a checks de negocio. Otras respuestas no previstas fallan el check.

## Datos, ambiente y límites

Ejecutar únicamente sobre `127.0.0.1:3000` o un entorno de prueba autorizado; nunca producción. Booking e Inventory mantienen estado en memoria y no tienen reset; iniciar `npm start` antes de cada corrida restaura fixtures. La suite mide lectura y transacción de reserva real, pero después de dos reservas mide conflictos funcionales. Para analizar capacidad sostenida se recomienda reiniciar el entorno entre corridas y considerar que este modelo limita la proporción de reservas exitosas.

Resultados medidos y análisis: `performance-results.md`. Resúmenes JSON reproducibles: `results/k6-smoke-summary.json`, `results/k6-load-summary.json`, `results/k6-stress-summary.json` y `results/k6-spike-summary.json`.
