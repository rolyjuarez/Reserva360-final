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
function launch(script, env) {
  const child = spawn(process.execPath, [path.join(root, 'src', script)], {
    cwd: root, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe']
  });
  let output = '';
  child.stdout.on('data', chunk => { output += chunk; });
  child.stderr.on('data', chunk => { output += chunk; });
  child.outputText = () => output;
  return child;
}
async function ready(url, child, name) {
  const deadline = Date.now() + 8000;
  let last;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`${name} terminó al iniciar:\n${child.outputText()}`);
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(500) });
      if (response.ok) return;
      last = new Error(`HTTP ${response.status}`);
    } catch (error) { last = error; }
    await new Promise(resolve => setTimeout(resolve, 80));
  }
  throw new Error(`${name} no respondió en ${url}: ${last}\n${child.outputText()}`);
}
async function stop(child) {
  if (!child || child.exitCode !== null) return;
  child.kill('SIGTERM');
  await Promise.race([
    new Promise(resolve => child.once('exit', resolve)),
    new Promise(resolve => setTimeout(() => { child.kill('SIGKILL'); resolve(); }, 1000))
  ]);
}
async function startStack({ unavailableInventory = false } = {}) {
  const children = [];
  const bookingPort = await freePort();
  let inventoryUrl;
  if (unavailableInventory) inventoryUrl = `http://127.0.0.1:${await freePort()}`;
  else {
    const inventoryPort = await freePort();
    inventoryUrl = `http://127.0.0.1:${inventoryPort}`;
    const inventory = launch('inventory.js', { INVENTORY_PORT: String(inventoryPort) });
    children.push(inventory);
    await ready(`${inventoryUrl}/health`, inventory, 'Inventory API');
  }
  const bookingUrl = `http://127.0.0.1:${bookingPort}`;
  const booking = launch('booking.js', { BOOKING_PORT: String(bookingPort), INVENTORY_URL: inventoryUrl });
  children.push(booking);
  try { await ready(`${bookingUrl}/health`, booking, 'Booking API'); }
  catch (error) { await Promise.all(children.map(stop)); throw error; }
  return { inventoryUrl, bookingUrl, async stop() { await Promise.all(children.map(stop)); } };
}
module.exports = { startStack };
