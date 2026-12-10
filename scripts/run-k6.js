const { existsSync, mkdirSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const scenario = process.argv[2];
const summaries = {
  smoke: 'k6-smoke-summary.json',
  load: 'k6-load-summary.json',
  stress: 'k6-stress-summary.json',
  spike: 'k6-spike-summary.json'
};

if (!Object.hasOwn(summaries, scenario)) {
  console.error('Uso: node scripts/run-k6.js <smoke|load|stress|spike>');
  process.exit(2);
}

mkdirSync('artifacts', { recursive: true });
const defaultWindowsK6 = 'C:\\Program Files\\k6\\k6.exe';
const k6Command = process.env.K6_BIN || (
  process.platform === 'win32' && existsSync(defaultWindowsK6) ? defaultWindowsK6 : 'k6'
);
const result = spawnSync(k6Command, [
  'run',
  '-e', `K6_SCENARIO=${scenario}`,
  `--summary-export=${path.join('artifacts', summaries[scenario])}`,
  'performance/reserva360.js'
], { stdio: 'inherit' });

if (result.error) {
  console.error(`No se pudo iniciar k6: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
