const { test: base, expect } = require('@playwright/test');
const { spawn } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}
async function waitFor(url, child, label) {
  const deadline = Date.now() + 10000;
  let last;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`${label} terminó al iniciar`);
    try { const response = await fetch(url, { signal: AbortSignal.timeout(500) }); if (response.ok) return; last = response.status; }
    catch (error) { last = error; }
    await new Promise(resolve => setTimeout(resolve, 80));
  }
  throw new Error(`${label} no respondió: ${last}`);
}
async function stop(child) {
  if (!child || child.exitCode !== null) return;
  child.kill('SIGTERM');
  await Promise.race([new Promise(resolve => child.once('exit', resolve)), new Promise(resolve => setTimeout(() => { child.kill('SIGKILL'); resolve(); }, 1000))]);
}
const test = base.extend({
  page: async ({ browser }, use) => {
    const gatewayPort = await freePort();
    const inventoryPort = await freePort();
    const bookingPort = await freePort();
    const env = { ...process.env, PORT: String(gatewayPort), INVENTORY_PORT: String(inventoryPort), BOOKING_PORT: String(bookingPort), INVENTORY_URL: `http://127.0.0.1:${inventoryPort}`, BOOKING_URL: `http://127.0.0.1:${bookingPort}` };
    const children = ['inventory.js', 'booking.js', 'gateway.js'].map(file => spawn(process.execPath, [path.join(root, 'src', file)], { cwd: root, env, stdio: 'ignore' }));
    const baseURL = `http://127.0.0.1:${gatewayPort}`;
    let context;
    try {
      await Promise.all([
        waitFor(`http://127.0.0.1:${inventoryPort}/health`, children[0], 'Inventory API'),
        waitFor(`http://127.0.0.1:${bookingPort}/health`, children[1], 'Booking API'),
        waitFor(`${baseURL}/api/health`, children[2], 'Gateway')
      ]);
      context = await browser.newContext({ baseURL });
      await use(await context.newPage());
    } finally {
      await context?.close();
      await Promise.all(children.map(stop));
    }
  }
});
module.exports = { test, expect };
