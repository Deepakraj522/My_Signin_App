import { test, expect } from '@playwright/test';
import { TEST_USER, selectors } from '../fixtures/test-data';

test.describe('Sign In Page', () => {
  test.use({ storageState: { cookies: [], origins: [] } }); // unauthenticated

  test.beforeEach(async ({ page }) => {
    await page.goto('/signin');
  });

  test('should display signin form', async ({ page }) => {
    await expect(page.locator(selectors.signIn.username)).toBeVisible();
    await expect(page.locator(selectors.signIn.password)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
  });

  test('should show validation error for empty fields', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText(/username is required/i)).toBeVisible();
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.locator(selectors.signIn.username).fill('nonexistentuser');
    await page.locator(selectors.signIn.password).fill('WrongPass123');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page.getByText(/invalid username or password/i)).toBeVisible({ timeout: 10000 });
  });

  test('should show error for wrong password', async ({ page }) => {
    await page.locator(selectors.signIn.username).fill(TEST_USER.username);
    await page.locator(selectors.signIn.password).fill('WrongPassword123');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page.getByText(/invalid username or password/i)).toBeVisible({ timeout: 10000 });
  });

  test('should login successfully with valid credentials', async ({ page }) => {
    await page.locator(selectors.signIn.username).fill(TEST_USER.username);
    await page.locator(selectors.signIn.password).fill(TEST_USER.password);
    await page.getByRole('button', { name: 'Sign In' }).click();

    await page.waitForURL('**/home', { timeout: 15000 });
    await expect(page).toHaveURL(/\/home/);
  });

  test('should navigate to sign up page', async ({ page }) => {
    await page.getByText('Sign Up', { exact: false }).last().click();
    await expect(page).toHaveURL(/\/signup/);
  });
});
