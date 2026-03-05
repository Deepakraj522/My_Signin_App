import { test, expect } from '@playwright/test';

test.describe('Logout', () => {
  test('should logout, redirect to landing page, and clear session', async ({ page }) => {
    // Navigate to profile page (authenticated via storageState)
    await page.goto('/profile');

    // Click the logout button
    await page.getByRole('button', { name: 'Logout' }).click();

    // Should redirect to landing page
    await page.waitForURL('/', { timeout: 10000 });
    await expect(page).toHaveURL('/');

    // Trying to access /home should redirect away (session is cleared)
    await page.goto('/home');
    await page.waitForTimeout(3000);
    const url = page.url();
    expect(url).not.toContain('/home');
  });
});
