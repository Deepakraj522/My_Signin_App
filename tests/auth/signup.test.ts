import { test, expect } from '@playwright/test';
import { selectors } from '../fixtures/test-data';

test.describe('Sign Up Page', () => {
  test.use({ storageState: { cookies: [], origins: [] } }); // unauthenticated

  test.beforeEach(async ({ page }) => {
    await page.goto('/signup');
  });

  test('should display signup form', async ({ page }) => {
    await expect(page.locator(selectors.signUp.username)).toBeVisible();
    await expect(page.locator(selectors.signUp.email)).toBeVisible();
    await expect(page.locator(selectors.signUp.password)).toBeVisible();
    await expect(page.locator(selectors.signUp.confirmPassword)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign Up' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
  });

  test('should show validation error for empty fields', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign Up' }).click();
    // react-hook-form should show required field errors
    await expect(page.getByText(/username is required/i)).toBeVisible();
  });

  test('should show error for short username', async ({ page }) => {
    await page.locator(selectors.signUp.username).fill('ab');
    await page.locator(selectors.signUp.email).fill('test@test.com');
    await page.locator(selectors.signUp.password).fill('TestPass123');
    await page.locator(selectors.signUp.confirmPassword).fill('TestPass123');
    await page.getByRole('button', { name: 'Sign Up' }).click();

    await expect(page.getByText(/at least 3 characters/i)).toBeVisible();
  });

  test('should show error for invalid email', async ({ page }) => {
    await page.locator(selectors.signUp.username).fill('validuser');
    // Use a value that passes native HTML5 type="email" validation
    // but fails react-hook-form's regex (no TLD)
    await page.locator(selectors.signUp.email).fill('test@test');
    await page.locator(selectors.signUp.password).fill('TestPass123');
    await page.locator(selectors.signUp.confirmPassword).fill('TestPass123');
    await page.getByRole('button', { name: 'Sign Up' }).click();

    await expect(page.getByText(/valid email/i)).toBeVisible();
  });

  test('should show error for weak password', async ({ page }) => {
    await page.locator(selectors.signUp.username).fill('validuser');
    await page.locator(selectors.signUp.email).fill('valid@test.com');
    await page.locator(selectors.signUp.password).fill('weak');
    await page.locator(selectors.signUp.confirmPassword).fill('weak');
    await page.getByRole('button', { name: 'Sign Up' }).click();

    await expect(page.getByText(/8 characters/i)).toBeVisible();
  });

  test('should show error for password mismatch', async ({ page }) => {
    await page.locator(selectors.signUp.username).fill('validuser');
    await page.locator(selectors.signUp.email).fill('valid@test.com');
    await page.locator(selectors.signUp.password).fill('TestPass123');
    await page.locator(selectors.signUp.confirmPassword).fill('DifferentPass123');
    await page.getByRole('button', { name: 'Sign Up' }).click();

    await expect(page.getByText(/passwords do not match/i)).toBeVisible();
  });

  test('should show error for special characters in username', async ({ page }) => {
    await page.locator(selectors.signUp.username).fill('invalid@user!');
    await page.locator(selectors.signUp.email).fill('valid@test.com');
    await page.locator(selectors.signUp.password).fill('TestPass123');
    await page.locator(selectors.signUp.confirmPassword).fill('TestPass123');
    await page.getByRole('button', { name: 'Sign Up' }).click();

    await expect(page.getByText(/letters, numbers, and underscores/i)).toBeVisible();
  });

  test('should navigate to sign in page', async ({ page }) => {
    await page.getByText('Sign In', { exact: false }).last().click();
    await expect(page).toHaveURL(/\/signin/);
  });
});
