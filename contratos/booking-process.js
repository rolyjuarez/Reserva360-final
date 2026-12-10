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
async function startBookingAgainst(inventoryUrl) {
  const port = await freePort();
  const child = spawn(process.execPath, [path.join(root, 'src/booking.js')], {
    cwd: root, env: { ...process.env, BOOKING_PORT: String(port), INVENTORY_URL: inventoryUrl },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  let stderr = '';
  child.stderr.on('data', chunk => { stderr += chunk; });
  const url = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Booking API terminó: ${stderr}`);
    try { if ((await fetch(`${url}/health`, { signal: AbortSignal.timeout(400) })).ok) break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 80));
  }
  return {
    url,
    async stop() {
      if (child.exitCode !== null) return;
      child.kill('SIGTERM');
      await Promise.race([new Promise(resolve => child.once('exit', resolve)), new Promise(resolve => setTimeout(() => { child.kill('SIGKILL'); resolve(); }, 1000))]);
    }
  };
}
module.exports = { freePort, startBookingAgainst };
