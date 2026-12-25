import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('CoreSync Demo Portal Smoke & A11y', () => {
  test('renders cleanly with zero runtime errors and supports theme, role switch, and navigation', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');

    const header = page.locator('header').first();
    const sidebar = page.locator('aside').first();
    await expect(header).toBeVisible();
    await expect(sidebar).toBeVisible();

    // Theme toggle persists via Zustand + data-theme attribute
    await page.getByRole('button', { name: /switch to light mode/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByRole('button', { name: /switch to dark mode/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // Role switcher between NovaMed Client View and CoreSync Admin
    const clientBtn = sidebar.getByRole('button', { name: 'NovaMed View', exact: true });
    const adminBtn = sidebar.getByRole('button', { name: 'CoreSync Admin', exact: true });
    if (await clientBtn.isVisible()) {
      await clientBtn.click();
      await expect(header).toContainText(/novamed/i);
      await adminBtn.click();
      await expect(header).toContainText(/coresync admin/i);
    }

    // Sidebar tab switching works cleanly
    await sidebar.getByRole('button', { name: /shipments & fedex/i }).click();
    await expect(page.getByRole('heading', { name: /shipments/i }).first()).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('passes automated axe accessibility scan with zero serious or critical violations', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('header').first()).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();
    const blocking = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );

    if (blocking.length > 0) {
      const summary = blocking
        .map((v) => `${v.id} (${v.impact}): ${v.description} [${v.nodes.length} nodes]`)
        .join('\n');
      expect(blocking, `Accessibility violations found:\n${summary}`).toEqual([]);
    }
  });
});
