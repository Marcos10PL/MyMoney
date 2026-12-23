import { expect, test, type Page } from '@playwright/test'

// each test continues from the previous one
test.describe.configure({ mode: 'serial' })

const ACCOUNT = 'Konto E2E'

const modal = (page: Page) => page.getByRole('dialog')
const accountCard = (page: Page) =>
  page.getByRole('group', { name: ACCOUNT, exact: true })

test('adds an account and its opening balance', async ({ page }) => {
  await page.goto('/accounts')
  await page.getByRole('button', { name: 'Dodaj konto' }).first().click()

  const form = modal(page)
  await form.getByLabel('Nazwa').fill(ACCOUNT)
  await form.getByRole('button', { name: 'Dodaj', exact: true }).click()

  await expect(form.getByLabel('Saldo rzeczywiste')).toBeVisible()
  await page.waitForTimeout(800)
  await expect(form.getByText('Pole jest wymagane')).toBeHidden()
  await form.getByLabel('Saldo rzeczywiste').fill('1000')
  await form.getByRole('button', { name: 'Wyrównaj', exact: true }).click()

  await expect(form).toBeHidden()
  await expect(accountCard(page)).toContainText('1000,00 zł')

  await accountCard(page).click()
  await expect(form.getByLabel('Nazwa')).toHaveValue(ACCOUNT)
  await page.keyboard.press('Escape')
  await expect(form).toBeHidden()
})

test('books an expense that lowers the balance', async ({ page }) => {
  await page.request.post('/api/categories', {
    data: { name: 'Zakupy', type: 'expense' },
  })
  await page.goto('/transactions')
  await page.getByRole('button', { name: 'Dodaj transakcję' }).first().click()

  const form = modal(page)
  await form.getByRole('button', { name: 'Wydatek' }).click()
  await form.getByLabel('Kwota').fill('50')
  await form.getByLabel('Nazwa').fill('Zakupy spożywcze')
  // a chip hides its checkbox under the label: click what the user sees
  await form.getByText(ACCOUNT, { exact: true }).click()
  await form.getByText('Zakupy', { exact: true }).click()
  await form.getByRole('button', { name: 'Dodaj', exact: true }).click()

  await expect(form).toBeHidden()
  await expect(page.getByRole('table')).toContainText('Zakupy spożywcze')
  await page.goto('/accounts')
  await expect(accountCard(page)).toContainText('950,00 zł')
})

test('reconciles the account to the real balance', async ({ page }) => {
  await page.goto('/accounts')
  await accountCard(page)
    .getByRole('button', { name: 'Wyrównaj saldo' })
    .click()

  const form = modal(page)
  await expect(form.getByText('950,00')).toBeVisible()
  await form.getByLabel('Saldo rzeczywiste').fill('900')
  await form.getByRole('button', { name: 'Wyrównaj', exact: true }).click()

  await expect(form).toBeHidden()
  await expect(accountCard(page)).toContainText('900,00 zł')
  await page.goto('/transactions')
  await expect(page.getByRole('table')).toContainText('Wyrównanie salda')
})

test('puts the account into a portfolio', async ({ page }) => {
  await page.goto('/portfolios')
  await page.getByRole('button', { name: 'Dodaj portfel' }).first().click()
  const form = modal(page)
  await form.getByLabel('Nazwa').fill('Poduszka')
  await form.getByRole('button', { name: 'Dodaj', exact: true }).click()
  await expect(form).toBeHidden()

  await page.getByText('Poduszka', { exact: true }).click()
  await expect(page).toHaveURL(/\/portfolios\/.+/)
  await page.getByRole('button', { name: 'Dodaj do portfela' }).first().click()
  await page.getByRole('menuitem', { name: 'Konto lub aktywo' }).click()
  await form.getByRole('button', { name: 'Konto', exact: true }).click()
  await form.getByText(ACCOUNT, { exact: true }).click()
  await form.getByRole('button', { name: 'Dodaj', exact: true }).click()

  await expect(form).toBeHidden()
  await expect(page.getByText(ACCOUNT).first()).toBeVisible()
  await expect(page.getByText('900,00 zł').first()).toBeVisible()
})
