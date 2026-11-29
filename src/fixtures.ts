import { test as base, createBdd } from 'playwright-bdd';
import { InventoryPage } from './pages/inventory.page';
import { LoginPage } from './pages/login.page';

/** Page objects as test-scoped fixtures: a fresh instance per scenario, bound to its own page. */
export const test = base.extend<{ loginPage: LoginPage; inventoryPage: InventoryPage }>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
});

export const { Given, When, Then } = createBdd(test);
