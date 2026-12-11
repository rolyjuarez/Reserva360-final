# Resultados de rendimiento — Reserva360

## Resumen de ejecución

Se ejecutó k6 v1.8.3 contra `http://127.0.0.1:3000`, con la aplicación local reiniciada antes de cada perfil para restaurar el inventario inicial. No se realizaron llamadas a producción ni servicios externos. Smoke, load, stress y spike completaron y los thresholds finalizaron aprobados.

## Resultados observados

| Perfil | VUs máximos | Duración | Solicitudes HTTP | Iteraciones | Conflictos esperados 409 | p95 GET rooms | p95 booking | Errores HTTP | Checks | Resultado |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Smoke | 1 | 1 min | 177 | 59 | 57 | 6.93 ms | 15.83 ms | 0.00% | 100% (354/354) | PASS |
| Load | 20 | 6 min | 12,273 | 4,091 | 4,089 | 6.92 ms | 11.46 ms | 0.00% | 100% (24,546/24,546) | PASS |
| Stress | 60 | 10 min | 56,406 | 18,802 | 18,800 | 6.70 ms | 10.27 ms | 0.00% | 100% (112,812/112,812) | PASS |
| Spike | 40 | 3 min | 16,317 | 5,439 | 5,437 | 9.23 ms | 13.43 ms | 0.00% | 100% (32,634/32,634) | PASS |

**Thresholds comparados:** `http_req_failed <1%`; p95 de GET rooms `<800 ms`; p95 booking `<1500 ms`; `checks >99%`. Los cuatro perfiles cumplieron todos los thresholds observados en la salida final de k6.
   
## Interpretación

- En el ambiente local medido, el tiempo de respuesta p95 se mantuvo muy por debajo de los umbrales académicos: el máximo p95 GET fue 9.23 ms y el máximo p95 booking fue 15.83 ms.
- No se observaron errores HTTP de transporte. Los checks funcionales pasaron todos.
- Cada perfil produjo casi una reserva por iteración, pero después de reservar R101 y R102 el inventario queda agotado. Por eso se observaron 57, 4,089, 18,800 y 5,437 respuestas 409, respectivamente. Estas son respuestas de negocio esperadas, no reservas exitosas ni errores del servidor.
- El alto número de VUs midió principalmente lectura del catálogo y rechazo de reservas sobre inventario agotado. No demuestra capacidad de reservas exitosas sostenidas ni permite inferir capacidad productiva.
- No se detectó cuello de botella en estos perfiles locales. La máquina, carga de fondo y red local pueden hacer que estos valores no se reproduzcan en otros entornos.

## Limitaciones y recomendaciones

1. El sistema solo trae dos habitaciones disponibles, guarda datos en memoria y no tiene endpoint de reset. Para futuros perfiles, reiniciar procesos antes de cada prueba y distinguir reservas confirmadas de conflictos.
2. Las mediciones son de loopback en una ejecución académica; no representan un SLA ni capacidad productiva.
3. Para medir un flujo prolongado de reservas exitosas, preparar un ambiente de pruebas con datos renovables o un mecanismo de datos controlado, aprobado y aislado.
4. Repetir cada perfil en el mismo hardware y bajo condiciones similares antes de comparar cambios.
5. Mantener stress y spike manuales/locales; CI conserva smoke como gate de bajo volumen.

## Evidencias

- `results/k6-smoke-summary.json`
- `results/k6-load-summary.json`
- `results/k6-stress-summary.json`
- `results/k6-spike-summary.json`

Las métricas p95 y los umbrales se interpretaron de la salida de consola de k6. En JSON exportado, el campo `thresholds` booleano `false` señala que la condición asociada no fue incumplida; contrastar con los valores `p(95)`, `checks.value` y `http_req_failed.value`.
