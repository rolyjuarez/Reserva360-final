const { test, expect } = require('@playwright/test');
const { startStack } = require('./services');

let stack;
test.beforeEach(async ({}, info) => {
  stack = await startStack({ unavailableInventory: info.title.includes('INT-04') || info.title.includes('INT-05') });
});
test.afterEach(async () => stack?.stop());
const booking = (overrides = {}) => ({ customerName: 'Reserva QA', roomId: 'R101', nights: 2, ...overrides });

test('INT-01 reserva válida confirma booking y actualiza inventario', async ({ request }) => {
  expect((await request.get(`${stack.inventoryUrl}/rooms/R101`)).status()).toBe(200);
  const before = await (await request.get(`${stack.inventoryUrl}/rooms/R101`)).json();
  expect(before.data.available).toBe(true);
  const response = await request.post(`${stack.bookingUrl}/bookings`, { data: booking() });
  expect(response.status()).toBe(201);
  const result = await response.json();
  expect(result.data).toMatchObject({ customerName: 'Reserva QA', roomId: 'R101', nights: 2, status: 'CONFIRMED' });
  expect(result.data.id).toMatch(/^B\d{4}$/);
  expect((await (await request.get(`${stack.inventoryUrl}/rooms/R101`)).json()).data.available).toBe(false);
  expect((await (await request.get(`${stack.bookingUrl}/bookings`)).json()).data).toHaveLength(1);
});
test('INT-02 habitación ocupada responde 409 y no crea booking', async ({ request }) => {
  const response = await request.post(`${stack.bookingUrl}/bookings`, { data: booking({ roomId: 'R103' }) });
  expect(response.status()).toBe(409);
  expect(await response.json()).toMatchObject({ error: { code: 'ROOM_UNAVAILABLE', message: expect.any(String) } });
  expect((await (await request.get(`${stack.bookingUrl}/bookings`)).json()).data).toHaveLength(0);
});
test('INT-03 habitación inexistente propaga 404 y no crea booking', async ({ request }) => {
  const response = await request.post(`${stack.bookingUrl}/bookings`, { data: booking({ roomId: 'R999' }) });
  expect(response.status()).toBe(404);
  expect(await response.json()).toMatchObject({ error: { code: 'ROOM_NOT_FOUND', message: expect.any(String) } });
  expect((await (await request.get(`${stack.bookingUrl}/bookings`)).json()).data).toHaveLength(0);
});
test('INT-04 payload inválido se rechaza antes de requerir Inventory', async ({ request }) => {
  const response = await request.post(`${stack.bookingUrl}/bookings`, { data: booking({ nights: 0 }) });
  expect(response.status()).toBe(400);
  expect(await response.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  expect((await (await request.get(`${stack.bookingUrl}/bookings`)).json()).data).toHaveLength(0);
});
test('INT-05 Inventory inaccesible da 503 y no confirma reserva', async ({ request }) => {
  const response = await request.post(`${stack.bookingUrl}/bookings`, { data: booking() });
  expect(response.status()).toBe(503);
  expect(await response.json()).toMatchObject({ error: { code: 'INVENTORY_SERVICE_UNAVAILABLE' } });
  expect((await (await request.get(`${stack.bookingUrl}/bookings`)).json()).data).toHaveLength(0);
});

