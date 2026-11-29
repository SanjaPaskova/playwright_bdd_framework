import type { Locator, Page } from '@playwright/test';
import { BasePage } from './base.page';

/** Product catalogue (`/inventory.html`), the landing page after a successful sign-in. */
export class InventoryPage extends BasePage {
  protected override readonly path = '/inventory.html';
  readonly urlPattern = /\/inventory\.html$/;

  /** The title is a plain `<span>` with no heading role, so a test ID is the stable option. */
  readonly title: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.getByTestId('title');
  }
}
