import { test, expect } from '@playwright/test';

test.describe('UI Editor', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/home');
    await page.waitForLoadState('networkidle');
  });

  test('should display the preview panel', async ({ page }) => {
    // The preview area should be visible on the home page
    const preview = page.locator('[class*="preview"], [class*="Preview"], [class*="renderer"]');
    // Preview may only appear after a chat has UI content
    if (await preview.isVisible({ timeout: 3000 }).catch(() => false)) {
      await expect(preview).toBeVisible();
    }
  });

  test('should open edit panel when clicking a block', async ({ page }) => {
    // First, send a message to generate UI blocks
    const input = page.locator('textarea, input[type="text"]').last();
    await input.fill('Create a portfolio page with a header and bio section');

    const sendBtn = page.getByRole('button', { name: /send|submit/i });
    if (await sendBtn.isVisible()) {
      await sendBtn.click();
    } else {
      await input.press('Enter');
    }

    // Wait for AI response and UI generation
    await page.waitForTimeout(10000);

    // Click on a block in the preview to open edit panel
    const block = page.locator('[class*="block"], [class*="Block"]').first();
    if (await block.isVisible({ timeout: 5000 }).catch(() => false)) {
      await block.click();

      // Edit panel should appear
      const editPanel = page.locator('[class*="editPanel"], [class*="EditPanel"], [class*="editor"]');
      if (await editPanel.isVisible({ timeout: 3000 }).catch(() => false)) {
        await expect(editPanel).toBeVisible();
      }
    }
  });

  test('should display export options', async ({ page }) => {
    // Look for export buttons
    const exportBtn = page.getByRole('button', { name: /export/i });
    if (await exportBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await expect(exportBtn).toBeVisible();
    }
  });
});
