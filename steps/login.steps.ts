import { expect } from '@playwright/test';
import { config } from '../src/config';
import { Given, Then, When } from '../src/fixtures';

Given('the user is on the sign-in page', async ({ loginPage }) => {
  await loginPage.open();
});

When('the user signs in as the standard user', async ({ loginPage }) => {
  await loginPage.signIn(config.users.standardUser.username, config.password);
});

Then('the product catalogue is shown', async ({ page, inventoryPage }) => {
  await expect(page, 'the user should land on the product catalogue page').toHaveURL(inventoryPage.urlPattern);
  await expect(inventoryPage.title, 'the product catalogue title should be shown').toHaveText('Products');
});
