# Reserva360 — Proyecto final de QA

Aplicación académica para consultar disponibilidad de habitaciones y registrar reservas. Este workspace conserva la aplicación base y añade suites y entregables de aseguramiento de calidad.

## Arquitectura observada

- Frontend + Gateway: `http://localhost:3000`
- Inventory API: `http://localhost:4001`
- Booking API: `http://localhost:4002`
- Booking API consume Inventory API por HTTP para validar disponibilidad y reservar.
- Las habitaciones y reservas se almacenan en memoria y se reinician al iniciar de nuevo los procesos.

## Requisitos

- Node.js 20 o superior y npm.
- Playwright Chromium para pruebas de navegador.
- k6 para pruebas de rendimiento.

## Instalar y arrancar

```bash
npm install
npx playwright install chromium
npm start
```

Abrir `http://localhost:3000`. `npm start` inicia Gateway, Inventory y Booking. Detener con Ctrl+C. Los servicios usan puertos 3000, 4001 y 4002 por defecto.

## Suites

Cada comando inicia procesos/datos aislados salvo k6:

```bash
npm run test:integration
npm run test:contract
npm run test:ui
```

- `integracion/`: Playwright Test contra procesos reales Booking e Inventory; el fallo de dependencia usa un puerto loopback no servido.
- `contratos/`: Pact consumer contract y verificación del proveedor Inventory.
- `ui/`: cinco recorridos navegador por Gateway.
- Los reportes se escriben bajo `artifacts/`.

## Rendimiento k6

Primero iniciar la aplicación en una terminal (`npm start`) y en otra:

```bash
npm run test:smoke
npm run test:load
npm run test:stress
npm run test:spike
```

Los scripts crean `artifacts/` mediante Node.js para funcionar tanto en Windows como en Linux/macOS. En Windows buscan k6 en el PATH o en `C:\Program Files\k6\k6.exe`. En PowerShell escribe el comando sin una barra invertida final: `npm run test:smoke`.

Las pruebas apuntan por defecto a loopback. Para un ambiente aislado autorizado se puede definir `BASE_URL`. Smoke es el único perfil que CI ejecuta automáticamente. Los resultados locales de los cuatro perfiles están en `qa-deliverables/05-performance/performance-results.md` y sus JSON de resumen en `qa-deliverables/05-performance/results/`. Los umbrales son objetivos académicos provisionales. El estado in-memory ofrece solo dos habitaciones disponibles, por lo que las reservas posteriores se convierten en conflictos esperados; reiniciar la app antes de cada corrida.

## GitHub Actions

`.github/workflows/qa.yml` se activa en pull requests hacia `main` y push a `main`. Ejecuta validación, integración, Pact, UI y smoke k6; cualquier fallo bloquea el job y reportes se adjuntan como artifacts. No despliega. El workflow está preparado localmente; todavía requiere validación de una ejecución real en GitHub.

## Documentación de QA

- Enunciado legible: `docs/enunciado-proyecto-final.md` (derivado del DOCX original, que se conserva).
- Intake, trazabilidad, estrategia, plan y evidencias: `qa-deliverables/`.
- Skills especializadas: `.github/skills/`.

## Estado de ejecución en este workspace

Las suites obligatorias de integración, Pact y UI pasan con `npm ci && npm test`. Los cuatro perfiles k6 se ejecutaron localmente y aprobaron los thresholds; el análisis y los resúmenes están en `qa-deliverables/05-performance/`. El workflow remoto sigue pendiente de ejecución.
