import { expect, test as setup } from '@playwright/test'
import { AUTH_STATE, E2E_USER } from './user'

setup('log in', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login/)

  await page.getByLabel('Login').fill(E2E_USER.login)
  await page.getByLabel('Hasło', { exact: true }).fill('wrong-password')
  await page.getByRole('button', { name: 'Zaloguj się' }).click()
  await expect(
    page.getByText('Nieprawidłowy login lub hasło').first()
  ).toBeVisible()

  await page.getByLabel('Hasło', { exact: true }).fill(E2E_USER.password)
  await page.getByRole('button', { name: 'Zaloguj się' }).click()
  await expect(page).toHaveURL('/')

  await page.context().storageState({ path: AUTH_STATE })
})
