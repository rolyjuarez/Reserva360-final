# Pipeline CI/CD y Quality Gates

El workflow `.github/workflows/qa.yml` se ejecuta en pull request hacia `main` y en push a `main`. Instala Node 20 con `npm ci`, Chromium para Playwright, verifica sintaxis, ejecuta integración, Pact consumer/provider, UI y k6 smoke. Cada suite obligatoria o threshold fallido bloquea el job. Los resultados disponibles se publican incluso ante fallo.

No hay despliegue automático. No se requieren secretos ni variables de repositorio. La instalación usa `package-lock.json`.

## Esquema

`checkout → Node/deps → sintaxis → integración → Pact → UI → k6 smoke → artifacts`

Load, stress, spike y soak quedan bajo demanda, según el enunciado. El workflow no debe considerarse verificado hasta ejecutarse en el repositorio remoto.
