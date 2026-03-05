import { test, expect } from '@playwright/test';

test.describe('Chat', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/home');
    await page.waitForLoadState('networkidle');
  });

  test('should display the chat interface', async ({ page }) => {
    // Should see the input area for sending messages
    const input = page.getByPlaceholder('Describe your page...');
    await expect(input).toBeVisible();
  });

  test('should display send button', async ({ page }) => {
    const sendBtn = page.getByRole('button', { name: 'Send' });
    await expect(sendBtn).toBeVisible();
  });

  test('should open sidebar and show chat history', async ({ page }) => {
    // Click the History tab on the left edge to open sidebar
    const historyTab = page.getByRole('button', { name: 'History' });
    await historyTab.click();

    // Sidebar should open and show "Chat History" title
    await expect(page.getByText('Chat History')).toBeVisible();

    // Should have a "+ New Chat" button
    await expect(page.getByText('+ New Chat')).toBeVisible();
  });

  test('should create a new chat from sidebar', async ({ page }) => {
    // Open sidebar first
    const historyTab = page.getByRole('button', { name: 'History' });
    await historyTab.click();
    await page.waitForTimeout(500);

    // Click new chat button
    await page.getByText('+ New Chat').click();
    await page.waitForTimeout(1000);

    // Input should be available
    const input = page.getByPlaceholder('Describe your page...');
    await expect(input).toBeVisible();
  });

  test('should send a message', async ({ page }) => {
    const input = page.getByPlaceholder('Describe your page...');
    await input.fill('Create a simple hello world page');

    await page.getByRole('button', { name: 'Send' }).click();

    // The user message should appear in the chat
    await expect(page.getByText('Create a simple hello world page')).toBeVisible({
      timeout: 5000,
    });
  });
});
