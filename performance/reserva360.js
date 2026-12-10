import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const BASE_URL = (__ENV.BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
const conflicts = new Counter('reservation_conflicts');
const stages = (__ENV.STRESS_TARGET || '10,20,40,60,60').split(',').map(value => Number(value));
const stressStageDuration = __ENV.STRESS_STAGE_DURATION || '2m';
const selectedScenario = __ENV.K6_SCENARIO || 'smoke';
const scenarioDefinitions = {
  smoke: { executor: 'constant-vus', vus: 1, duration: __ENV.SMOKE_DURATION || '1m', exec: 'reservationFlow' },
  load: { executor: 'ramping-vus', startVUs: 1, stages: [{ duration: '1m', target: 5 }, { duration: '3m', target: 20 }, { duration: '1m', target: 20 }, { duration: '1m', target: 0 }], exec: 'reservationFlow' },
  stress: { executor: 'ramping-vus', startVUs: 1, stages: stages.map(target => ({ duration: stressStageDuration, target })), exec: 'reservationFlow' },
  spike: { executor: 'ramping-vus', startVUs: 1, stages: [{ duration: '30s', target: 5 }, { duration: '10s', target: 40 }, { duration: '2m', target: 40 }, { duration: '20s', target: 0 }], exec: 'reservationFlow' }
};
if (!scenarioDefinitions[selectedScenario]) throw new Error(`Escenario desconocido: ${selectedScenario}`);
export const options = {
  scenarios: { [selectedScenario]: scenarioDefinitions[selectedScenario] },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{operation:rooms}': ['p(95)<800'],
    'http_req_duration{operation:booking}': ['p(95)<1500'],
    checks: ['rate>0.99']
  }
};
export function reservationFlow() {
  http.setResponseCallback(http.expectedStatuses(200, 201, 409));
  const health = http.get(`${BASE_URL}/api/health`, { tags: { operation: 'health' } });
  check(health, { 'gateway health HTTP 200': response => response.status === 200 });
  const roomsResponse = http.get(`${BASE_URL}/api/inventory/rooms`, { tags: { operation: 'rooms' } });
  let rooms;
  try { rooms = roomsResponse.json('data'); } catch { rooms = null; }
  const roomsOk = check(roomsResponse, {
    'listado HTTP 200': response => response.status === 200,
    'listado contiene habitaciones': () => Array.isArray(rooms) && rooms.length >= 3
  });
  if (!roomsOk) return;
  const room = rooms.find(item => item.available) || rooms.find(item => item.id === 'R103');
  const response = http.post(`${BASE_URL}/api/bookings/bookings`, JSON.stringify({ customerName: `k6-${__VU}-${__ITER}`, roomId: room.id, nights: 1 }), {
    headers: { 'Content-Type': 'application/json' }, tags: { operation: 'booking' }
  });
  const valid = check(response, {
    'reserva 201 o conflicto de negocio 409': res => res.status === 201 || res.status === 409,
    '201 devuelve CONFIRMED': res => res.status !== 201 || res.json('data.status') === 'CONFIRMED',
    '409 devuelve ROOM_UNAVAILABLE': res => res.status !== 409 || res.json('error.code') === 'ROOM_UNAVAILABLE'
  });
  if (response.status === 409) conflicts.add(1);
  if (!valid) console.error(`Respuesta inesperada HTTP ${response.status}`);
  sleep(1);
}
