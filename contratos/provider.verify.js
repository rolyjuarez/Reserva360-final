const { spawn } = require('node:child_process');
const path = require('node:path');
const { Verifier } = require('@pact-foundation/pact');
const { freePort } = require('./booking-process');
const root = path.resolve(__dirname, '..');
const pactFile = path.join(__dirname, 'pacts', 'BookingApi-InventoryApi.json');

(async () => {
  const port = await freePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [path.join(root, 'src/inventory.js')], {
    cwd: root, env: { ...process.env, INVENTORY_PORT: String(port) }, stdio: ['ignore', 'ignore', 'inherit']
  });
  try {
    const deadline = Date.now() + 8000;
    let ready = false;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) throw new Error('Inventory API terminó antes de iniciar');
      try { if ((await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(400) })).ok) { ready = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 80));
    }
    if (!ready) throw new Error('Inventory API no quedó lista');
    const verifier = new Verifier({
      provider: 'InventoryApi', providerBaseUrl: baseUrl, pactUrls: [pactFile], providerVersion: 'local', logLevel: 'warn',
      stateHandlers: {
        'R101 disponible y luego reservada': async () => {
          // Provider verifier procesa una interacción por estado; un proceso recién iniciado restaura R101.
        },
        'R999 no existe': async () => {},
        'R103 existe y está ocupada': async () => {},
        'R102 se ocupó después de consultar disponibilidad': async () => {
          const response = await fetch(`${baseUrl}/rooms/R102/reserve`, { method: 'POST' });
          if (response.status !== 200) throw new Error(`No se pudo preparar R102 ocupada: HTTP ${response.status}`);
        }
      }
    });
    await verifier.verifyProvider();
    const held = await fetch(`${baseUrl}/rooms/R102/reserve`, { method: 'POST' });
    if (held.status !== 200) throw new Error(`No se pudo preparar el contrato 409: HTTP ${held.status}`);
    const conflict = await fetch(`${baseUrl}/rooms/R102/reserve`, { method: 'POST' });
    if (conflict.status !== 409 || (await conflict.json()).error?.code !== 'ROOM_UNAVAILABLE') {
      throw new Error(`Contrato 409 no coincide: HTTP ${conflict.status}`);
    }
    console.log('Pact provider verification + provider 409 contract: PASS');
  } finally {
    if (child.exitCode === null) {
      child.kill('SIGTERM');
      await Promise.race([new Promise(resolve => child.once('exit', resolve)), new Promise(resolve => setTimeout(() => { child.kill('SIGKILL'); resolve(); }, 1000))]);
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
