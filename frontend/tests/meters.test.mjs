import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright-core'

test('the palette exposes the progress bar and legacy circular gauges remain interactive', async t => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge' })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1366, height: 850 } })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => localStorage.setItem('terminal-language', 'ru'))
  // A tab can receive new components while its backend still serves the v1 gauge manifest.
  await page.route('**/api/state', async route => {
    const response = await route.fetch()
    const state = await response.json()
    const gauge = state.elements.find(e => e.id === 'circular-gauge')
    for (const key of ['available', 'unit', 'readOnly']) delete gauge.properties[key]
    await route.fulfill({ response, json: state })
  })
  await page.goto(process.env.TERMINAL_UI_URL || 'http://localhost:5173')
  await page.getByRole('button', { name: 'Создать виджет', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Поиск элементов').fill('прогресс бар')
  await dialog.locator('.palette').getByRole('button', { name: 'Прогресс-бар (сегментная шкала)' }).click()
  const inspector = dialog.locator('.inspector')
  for (const [label, value] of [['Минимум', '-20'], ['Максимум', '80'], ['Количество делений', '20'], ['Значение', '95']]) {
    await inspector.getByLabel(label, { exact: true }).fill(value)
  }
  const meter = dialog.getByRole('meter')
  assert.equal(await meter.getAttribute('aria-valuetext'), '95%')
  const track = await meter.locator('svg').boundingBox()
  const fill = await meter.locator('.segmented-level').boundingBox()
  assert.ok(Math.abs(fill.width / track.width - 1.15) < .01)
  await inspector.getByLabel('Значение', { exact: true }).fill('-30')
  assert.equal(await meter.getAttribute('aria-valuetext'), '-20%')
  assert.equal(await meter.locator('.segmented-level').getAttribute('width'), '0')

  page.once('dialog', d => d.accept())
  await dialog.getByLabel('Открыть проект').selectOption('gauge-lab')
  await dialog.locator('[data-element="dial"] svg text').filter({ hasText: /^25$/ }).waitFor()
  await dialog.getByRole('button', { name: 'Предпросмотр', exact: true }).click()
  await dialog.getByRole('button', { name: 'Уровень · 25', exact: true }).click()
  const advanced = dialog.getByRole('button', { name: 'Уровень · 35', exact: true })
  await advanced.waitFor()
  assert.equal(await advanced.locator('circle').last().getAttribute('stroke-dasharray'), '35 100')
  assert.deepEqual(errors, [])
})
