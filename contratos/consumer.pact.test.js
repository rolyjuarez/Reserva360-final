const { PactV3, MatchersV3 } = require('@pact-foundation/pact');
const path = require('node:path');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { startBookingAgainst } = require('./booking-process');

const { like } = MatchersV3;
const pact = new PactV3({ consumer: 'BookingApi', provider: 'InventoryApi', dir: path.join(__dirname, 'pacts'), spec: 3, logLevel: 'warn' });
const error = code => ({ error: { code: like(code), message: like('mensaje del proveedor') } });

pact.addInteraction({
  state: 'R101 disponible y luego reservada', uponReceiving: 'Booking consulta disponibilidad y reserva R101',
  withRequest: { method: 'GET', path: '/rooms/R101/availability' },
  willRespondWith: { status: 200, headers: { 'Content-Type': 'application/json' }, body: { roomId: like('R101'), available: like(true), checkedAt: like('2026-12-01T12:00:00.000Z') } }
});
pact.addInteraction({
  state: 'R101 disponible y luego reservada', uponReceiving: 'Booking solicita reservar R101',
  withRequest: { method: 'POST', path: '/rooms/R101/reserve' },
  willRespondWith: { status: 200, headers: { 'Content-Type': 'application/json' }, body: { roomId: like('R101'), reserved: like(true), status: like('HELD') } }
});
pact.addInteraction({
  state: 'R999 no existe', uponReceiving: 'Booking consulta habitación inexistente',
  withRequest: { method: 'GET', path: '/rooms/R999/availability' },
  willRespondWith: { status: 404, headers: { 'Content-Type': 'application/json' }, body: error('ROOM_NOT_FOUND') }
});
pact.addInteraction({
  state: 'R103 existe y está ocupada', uponReceiving: 'Booking consulta habitación ocupada',
  withRequest: { method: 'GET', path: '/rooms/R103/availability' },
  willRespondWith: { status: 200, headers: { 'Content-Type': 'application/json' }, body: { roomId: like('R103'), available: like(false), checkedAt: like('2026-12-01T12:00:00.000Z') } }
});

test('PACT consumer: Booking API usa los contratos de disponibilidad y reserva', async () => {
  await pact.executeTest(async mockServer => {
    const booking = await startBookingAgainst(mockServer.url);
    try {
      const post = roomId => fetch(`${booking.url}/bookings`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ customerName: 'Pact QA', roomId, nights: 2 }) });
      const success = await post('R101');
      assert.equal(success.status, 201);
      assert.equal((await success.json()).data.status, 'CONFIRMED');
      const missing = await post('R999');
      assert.equal(missing.status, 404);
      assert.equal((await missing.json()).error.code, 'ROOM_NOT_FOUND');
      const unavailable = await post('R103');
      assert.equal(unavailable.status, 409);
      assert.equal((await unavailable.json()).error.code, 'ROOM_UNAVAILABLE');
    } finally { await booking.stop(); }
  });
});
