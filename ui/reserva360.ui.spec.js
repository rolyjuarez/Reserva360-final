const { test, expect } = require('./fixtures');

test('UI-01 catálogo carga tres habitaciones y servicios operativos', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Habitaciones disponibles' })).toBeVisible();
  await expect(page.locator('#system-status')).toHaveText('Servicios operativos');
  await expect(page.getByRole('article')).toHaveCount(3);
  await expect(page.getByLabel('Habitación').locator('option')).toHaveCount(3);
});
test('UI-02 habitación no disponible no se puede seleccionar', async ({ page }) => {
  await page.goto('/');
  const room = page.getByRole('article').filter({ hasText: 'R103' });
  await expect(room.getByText('No disponible')).toBeVisible();
  await expect(page.getByLabel('Habitación').locator('option[value="R103"]')).toHaveCount(0);
});
test('UI-03 reserva válida muestra confirmación', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Nombre del huésped').fill('Ana UI');
  await page.getByLabel('Habitación').selectOption('R102');
  await page.getByLabel('Noches').fill('3');
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  await expect(page.getByRole('status')).toContainText(/Reserva B\d{4} confirmada correctamente/);
});
test('UI-04 envío vacío presenta validación nativa del campo requerido', async ({ page }) => {
  await page.goto('/');
  const name = page.getByLabel('Nombre del huésped');
  await name.fill('');
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  const validity = await name.evaluate(el => ({ missing: el.validity.valueMissing, message: el.validationMessage }));
  expect(validity.missing).toBe(true);
  expect(validity.message).not.toBe('');
  await expect(page.locator('#booking-list')).toContainText('Todavía no hay reservas.');
});
test('UI-05 reserva confirmada desaparece de disponibles y aparece en el historial', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Nombre del huésped').fill('Luis UI');
  await page.getByLabel('Habitación').selectOption('R101');
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  await expect(page.getByLabel('Habitación').locator('option[value="R101"]')).toHaveCount(0);
  await expect(page.locator('#booking-list')).toContainText('Luis UI · R101');
  await expect(page.locator('#booking-list')).toContainText('CONFIRMED');
});
