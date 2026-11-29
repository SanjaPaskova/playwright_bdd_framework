import type { Locator, Page } from '@playwright/test';
import { BasePage } from './base.page';

/** Sign-in page (`/`). */
export class LoginPage extends BasePage {
  protected override readonly path = '/';

  private readonly form: Locator;
  private readonly usernameInput: Locator;
  private readonly passwordInput: Locator;
  private readonly signInButton: Locator;

  constructor(page: Page) {
    super(page);
    this.form = page.getByRole('form', { name: 'Login' });
    this.usernameInput = this.form.getByRole('textbox', { name: 'Username' });
    this.passwordInput = this.form.getByRole('textbox', { name: 'Password' });
    this.signInButton = this.form.getByRole('button', { name: 'Login' });
  }

  async signIn(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
  }
}
