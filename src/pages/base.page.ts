import type { Page } from '@playwright/test';

/** Shared navigation for all page objects. No assertions, no scenario logic. */
export abstract class BasePage {
  /** Route relative to `baseURL`. */
  protected abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto(this.path);
  }
}
