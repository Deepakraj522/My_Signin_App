import { test as setup, expect } from '@playwright/test';
import path from 'path';

const authFile = path.join(__dirname, '../../playwright/.auth/user.json');

const TEST_USER = {
  username: 'pw_testuser',
  email: 'pw_testuser@test.com',
  password: 'TestPass123',
};

const API_BASE = 'http://deepak-1.com:5000';

setup('authenticate', async ({ request, page }) => {
  // Step 1: Sign up via API (faster than going through the UI)
  await request.post(`${API_BASE}/api/signup`, {
    data: {
      username: TEST_USER.username,
      email: TEST_USER.email,
      password: TEST_USER.password,
    },
  });
  // Signup may fail if user already exists — that's fine

  // Step 2: Verify the user directly via API (bypass email verification)
  await request.post(`${API_BASE}/api/test/verify-user`, {
    data: { username: TEST_USER.username },
  });

  // Step 3: Login via the UI
  await page.goto('/signin');
  await page.locator('#username').fill(TEST_USER.username);
  await page.locator('#password').fill(TEST_USER.password);
  await page.getByRole('button', { name: 'Sign In' }).click();

  // Step 4: Wait for redirect to /home
  await page.waitForURL('**/home', { timeout: 30000 });
  await expect(page).toHaveURL(/\/home/);

  // Step 5: Save the authenticated state
  await page.context().storageState({ path: authFile });
});
