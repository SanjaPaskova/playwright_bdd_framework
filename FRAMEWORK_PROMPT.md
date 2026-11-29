# Prompt: Build a Playwright + TypeScript BDD UI Test Automation Framework (playwright-bdd, Gherkin)

> **How to use:** the values below are already set for **Sauce Demo** (`https://www.saucedemo.com/`), a public demo e-commerce app. Change a value only if you target a different application, then give this whole file to the coding agent.

| Placeholder | Meaning | Value |
|---|---|---|
| `<<UI_BASE_URL>>` | Base URL of the application under test (AUT) | `https://www.saucedemo.com` |
| `<<UI_DOCS_URL>>` | Docs or user stories for the AUT | none published: the accepted usernames and the password are listed on the login page itself |
| `<<USERNAME>>` | Non-secret test account username | `standard_user` |
| `<<REPO_NAME>>` | GitHub repository name | `playwright_bdd_framework` |
| `<<FEATURES>>` | Feature or scenarios to automate | the default login feature in section 9 |
| `<<REQ_PREFIX>>` | Requirement or ticket ID prefix used for traceability tags | `REQ` |

### What is known about Sauce Demo (checked in a real browser on 2026-11-29, HTML inspected; confirm again during discovery)

| Item | Expected value |
|---|---|
| Login route | `/` |
| Login form | `<form aria-label="Login">`, so its role is `form` and its name is `Login` |
| Username field | `<input placeholder="Username" aria-label="Username" data-test="username">`. Its role is `textbox` and its name is `Username`. No `<label>` element. |
| Password field | `<input type="password" placeholder="Password" aria-label="Password" data-test="password">`. Its role is `textbox` and its name is `Password`. No `<label>` element. |
| Submit | `<input type="submit" value="Login" data-test="login-button">`. Its role is `button` and its name is `Login`. |
| Successful login | URL `/inventory.html`; page title text `Products` in a `<span>` with `data-test="title"` (no heading role) |
| Other demo users | `locked_out_user`, `problem_user`, `performance_glitch_user`, `error_user`, `visual_user` (out of scope) |
| Credentials | username `standard_user`, password `secret_sauce` (the public demo password shown on the login page). The password is read **only** from `UI_PASSWORD`. It never appears in source code, feature files, test data or logs. |

**Testability notes to record in the README:** the inputs have no visible `<label>` elements. Their accessible names come from `aria-label` attributes that repeat the placeholder text, so `getByLabel()` also matches. Use priority 1: `getByRole('textbox', { name: 'Username' })` scoped to the `Login` form, and `getByRole('button', { name: 'Login' })` for the button. The app marks elements with `data-test` attributes, so set `use.testIdAttribute: 'data-test'` in `playwright.config.ts`, and use `getByTestId()` only where no accessible locator is stable, such as the page title.

---

## 0. Role and mission

You are a senior **Test Automation Engineer** working to the **ISTQB® Advanced Level Test Automation Engineering (CTAL-TAE v2.0)** syllabus.
Build the **smallest complete, maintainable** Test Automation Solution (TAS) for UI testing with **Playwright Test**, **TypeScript**, **Gherkin** and **playwright-bdd**.

**Why playwright-bdd:** it generates Playwright test files from Gherkin features (`bddgen`), so **Playwright Test is the runner**. The framework therefore keeps the standard Playwright layout (`playwright.config.ts`, fixtures, projects) and its built-in tools: the HTML report, UI mode, the trace viewer, retries and sharding. It still uses Gherkin and Cucumber Expressions. Do **not** use `@cucumber/cucumber` as the runner, and do not hand-build browser lifecycle, trace, screenshot or reporting code that Playwright Test already provides.

The TAS must:

- describe behavior in **declarative Gherkin** that business stakeholders can read and review (living documentation);
- follow the **generic Test Automation Architecture (gTAA)** layers: test generation, test definition, test execution and test adaptation;
- keep **behavior** (features), **glue** (steps), **UI knowledge** (page objects as fixtures) and **infrastructure** (config, CI) separate;
- use **resilient, accessible locators** and Playwright **auto-waiting**, with no fixed sleeps;
- make every scenario **independent**: a fresh browser context per test (Playwright's default), with no shared mutable state;
- give **fast, specific feedback**: failures carry a screenshot, a trace, the failing step and a readable message;
- run **the same way locally and in CI**;
- produce **reports** that help people make decisions, using Playwright's built-in reporters only.

Create **only** the files listed in section 4. Prefer fewer abstractions over more. Every file must have a clear job in the gTAA.

---

## 1. Target application and discovery (do this before writing code)

- Application URL: `<<UI_BASE_URL>>`
- Documentation: `<<UI_DOCS_URL>>`
- Test user: `<<USERNAME>>`. Password comes **only** from the environment variable `UI_PASSWORD`.
- Repository: `https://github.com/SanjaPaskova/<<REPO_NAME>>`

Discovery steps (CTAL-TAE: preparing for test automation, testability analysis):

1. Open the AUT in a real browser and walk through each flow in scope. A throwaway Playwright script that prints `page.locator('body').ariaSnapshot()` shows roles and names. Also print the relevant `outerHTML`, because the snapshot does not show where a name comes from (`aria-label`, `<label>` or placeholder). Keep that script **outside** the project.
2. For each element you will interact with, record its **accessible role and name**. Codegen output is a starting point only; never commit it as-is.
3. Record any **testability gaps**, such as missing labels, duplicate names or unstable text. List them in `README.md` under "Known testability issues". Use a test ID only where no accessible locator exists.
4. Confirm the expected result of each scenario (exact text, URL and visible state) by observing the real application.
5. **Never invent** routes, labels, messages, accounts, credentials or backend dependencies. If something cannot be confirmed, stop and say so.

**Automation suitability check.** Before automating a scenario, confirm that it is repeatable, has a deterministic expected result, has value as a regression check and runs on a stable UI. List anything left out in the README as "not automated, and why".

---

## 2. Scope (strict)

**In scope:** browser UI scenarios for the features in `<<FEATURES>>`, on Chromium only (one Playwright project).

**Out of scope. Do not add:**

- unit, API, contract, mock, visual-snapshot, performance or security tests;
- extra browser projects (Firefox, WebKit or mobile) unless requested;
- `@cucumber/cucumber` as a runner, a Cucumber `World`, or custom browser and context lifecycle hooks;
- a `support/` folder, custom metrics or report scripts: Playwright's reporters cover this;
- custom browser wrapper or driver-factory classes;
- generic `utils/`, `helpers/` or `common/` folders;
- `dotenv`, `cross-env`, `tsx`, `ts-node`, `faker`, Prettier or Allure;
- step definitions, fixtures or locators not used by a feature;
- more than one CI workflow;
- documentation files other than `README.md`.

---

## 3. Tech stack

- Node.js **22 or later** (needed for `process.loadEnvFile`)
- TypeScript in `strict` mode. No `"type": "module"` in `package.json`.
- `@playwright/test`, the runner, assertions and fixtures
- `playwright-bdd` (v9 or later): `defineBddConfig`, `createBdd`, `cucumberReporter`, and the `bddgen` CLI
- ESLint (flat config) with `typescript-eslint` (type-aware) and `eslint-plugin-playwright`
- Optional: `@axe-core/playwright`, **only** if accessibility scenarios are explicitly requested

Install with `npm install --save-exact --save-dev …` and commit `package-lock.json`. Set `"engines": { "node": ">=22" }`. Pin `@types/node` to the **22.x** line (`@types/node@22`), matching the Node runtime used locally and in CI, so the types cannot offer APIs that are missing at runtime.

`tsconfig.json` requirements:

- `"module": "nodenext"` and `"moduleResolution": "nodenext"`. TypeScript 6 deprecates the old `node`/`node10` resolution.
- `"strict": true`, plus `noUncheckedIndexedAccess`, `noImplicitOverride`, `noUnusedLocals` and `noUnusedParameters`.
- `"resolveJsonModule": true` and `"esModuleInterop": true` for the typed `users.json` import; `"types": ["node"]`; `"noEmit": true`.
- `include`: `playwright.config.ts`, `src/**/*.ts`, `steps/**/*.ts`.

---

## 4. Files (create exactly these)

```text
.
├── README.md
├── FRAMEWORK_PROMPT.md
├── package.json
├── package-lock.json
├── tsconfig.json
├── eslint.config.mjs
├── playwright.config.ts          # defineBddConfig + Playwright Test config
├── .env.example                  # variable names and safe values only
├── .gitignore
├── .github/
│   └── workflows/
│       └── playwright.yml
├── test-data/
│   └── users.json                # non-secret test identities
├── src/
│   ├── config.ts                 # typed, validated environment config (fail fast)
│   ├── fixtures.ts               # page objects as fixtures + Given/When/Then from createBdd
│   └── pages/
│       ├── base.page.ts
│       ├── login.page.ts
│       └── inventory.page.ts     # post-login landing page (success checks)
├── features/
│   └── login.feature
└── steps/
    └── login.steps.ts
```

Generated, git-ignored folders: `.features-gen/` (specs from `bddgen`), `reports/`, `test-results/`, `node_modules/`.

### gTAA layer mapping (document this table in the README)

| gTAA layer | Responsibility | Files |
|---|---|---|
| Test generation | Scenarios, examples, traceability tags; generated specs | `features/*.feature`, `test-data/`, `.features-gen/` (generated) |
| Test definition | Executable specification and glue | `features/*.feature`, `steps/*.ts` |
| Test execution | Run, select, parallelize, set up and tear down, report | `playwright.config.ts`, CI workflow |
| Test adaptation | Interface to the system under test (SUT) through the UI | `src/pages/*.ts`, `src/fixtures.ts`, Playwright |
| Configuration management | Environments, secrets, versions | `src/config.ts`, `.env.example`, `package-lock.json` |

Dependencies point **one way**: features → steps → fixtures and page objects → Playwright. Page objects never import `playwright-bdd`. Steps never contain locators.

---

## 5. Gherkin and BDD conventions

Feature files are **specifications by example**, written in the business's ubiquitous language. They are reviewed by the "three amigos" (business, development, test) before they are automated.

```gherkin
@login @REQ-101
Feature: Sign in
  As a registered shopper
  I want to sign in with my credentials
  So that I can browse the product catalogue

  @smoke
  Scenario: Standard user signs in with valid credentials
    Given the user is on the sign-in page
    When the user signs in as the standard user
    Then the product catalogue is shown
```

Rules:

- **Declarative, not imperative.** Describe *what* the user achieves, not *how* the UI is driven. Avoid words like "click", "type", "locator" or "wait".
- **One scenario, one business rule or outcome.** Keep scenarios to about 3–7 steps. Use `Rule:` to group scenarios that illustrate the same business rule.
- **Given** sets up context. **When** is the single behavior under test. **Then** contains observable outcomes only.
- Write steps in the **third person** ("the user …") and keep the style the same across all features.
- Use `Background` only for setup that is truly shared and short. Never put a `When` in a Background.
- If variations are added later, use `Scenario Outline` with `Examples` for **data-driven** cases. Do not copy and paste scenarios.
- Never put **secrets** in feature files.
- Scenarios must be **independent and runnable in any order or in parallel**.

### Tagging strategy

Feature tags become Playwright tags, so `--grep @smoke` works.

| Tag | Purpose |
|---|---|
| `@smoke` | Critical-path checks run on every push |
| `@regression` | Full regression set (optional, if more features exist) |
| `@<feature>`, e.g. `@login` | Functional area |
| `@<<REQ_PREFIX>>-<id>` | **Traceability** to a requirement or user story |
| `@wip` | Work in progress, excluded at generation time |
| `@quarantine` | Known flaky scenario under investigation, excluded at generation time and listed in the README with an owner and an issue link |
| `@retries:1` | playwright-bdd special tag: one retry, **only** for known infrastructure flakiness, with an issue link |

Select suites **with tags**, never by duplicating feature files.

---

## 6. Steps (the glue layer)

- Import `Given`, `When` and `Then` from `src/fixtures.ts` (created with `createBdd(test)`), **not** from `playwright-bdd` directly. This gives steps typed access to the page-object fixtures.
- Steps use Playwright style: `Given('…', async ({ loginPage }) => { … })`. Fixtures are destructured from the first argument, and Cucumber Expression parameters (`{string}`, `{int}`) follow.
- **Thin glue only.** Each step calls page-object methods and makes the assertion. No locators, no `waitForTimeout`, no branching business logic.
- **One step, one intent.** No compound steps. Steps never call other steps.
- Write step text so that it can be **reused across features**. Avoid near-duplicate phrasings.
- Assertions go in `Then` steps and use `expect` from `@playwright/test` with web-first matchers (`toHaveURL`, `toHaveText`, `toBeVisible`). Add a custom message where the default would be unclear.
- Missing steps must fail generation: `missingSteps: 'fail-on-gen'` in `defineBddConfig`.

---

## 7. Page Object Model and fixtures (the test adaptation layer)

One page object per page or cohesive UI area.

`base.page.ts`:

- holds the `Page` (type imported from `@playwright/test`) and shared navigation (`open()` that calls `page.goto(this.path)` relative to `baseURL`);
- contains **no assertions, no scenario logic and no playwright-bdd imports**.

`login.page.ts` and `inventory.page.ts` each own:

- their route (`login`: `/`; `inventory`: `/inventory.html`, plus a `urlPattern` RegExp for `toHaveURL`);
- their **locators**, as `readonly` or `private readonly` `Locator` fields built in the constructor;
- **intention-revealing actions**, such as `signIn(username, password)`, rather than one method per field;
- **only** the locators a current scenario uses. No speculative locators, such as an error banner when no scenario checks errors.

`src/fixtures.ts`:

```ts
import { test as base, createBdd } from 'playwright-bdd';

export const test = base.extend<{ loginPage: LoginPage; inventoryPage: InventoryPage }>({
  loginPage: async ({ page }, use) => { await use(new LoginPage(page)); },
  inventoryPage: async ({ page }, use) => { await use(new InventoryPage(page)); },
});

export const { Given, When, Then } = createBdd(test);
```

Rules (CTAL-TAE design principles: abstraction, single responsibility, low coupling):

- Page objects know **how** to interact with the UI. Steps know **what** behavior to verify.
- No assertions inside page objects. No hard-coded test data: data comes in through parameters.
- No inheritance deeper than `BasePage` → concrete page. Prefer composition for shared components.
- Playwright creates a fresh context and page for each test, and fixtures are test-scoped, so state never leaks between scenarios. Do not add worker-scoped page fixtures.

---

## 8. Playwright configuration (`playwright.config.ts`)

```ts
const testDir = defineBddConfig({
  features: 'features/**/*.feature',
  steps: ['steps/**/*.ts', 'src/fixtures.ts'],   // the fixtures file must be included
  tags: 'not @wip and not @quarantine',
  missingSteps: 'fail-on-gen',
});
```

`defineConfig` must set:

- `testDir` (from `defineBddConfig`), `outputDir: 'test-results'`, `fullyParallel: true`, `forbidOnly: Boolean(process.env.CI)`;
- `retries: 0`. Retries never hide failures; individual scenarios opt in only with `@retries:1`;
- `timeout` and `expect.timeout` from `config.timeouts`;
- `reporter`: `list` locally and `github` in CI; `['html', { outputFolder: 'reports/html', open: 'never' }]`; and `cucumberReporter('html', { outputFile: 'reports/cucumber-report.html' })` for a business-readable Gherkin report;
- `use`: `baseURL`, `testIdAttribute: 'data-test'`, `actionTimeout`, `navigationTimeout`, `trace: 'retain-on-failure'`, `screenshot: 'only-on-failure'`, `video: 'off'`;
- `projects`: a single `chromium` project using `devices['Desktop Chrome']`.

Call `assertRequiredEnv()` at the top of the config. A missing secret then stops the run before any browser starts. Note that this also applies to `bddgen` and `--list`.

Playwright's built-in trace, screenshot and reporter options replace any hand-written failure hooks or report scripts.

---

## 9. Default scenarios (used if `<<FEATURES>>` is empty)

Implement **exactly** the scenarios in `<<FEATURES>>`. If none are given, implement the Sauce Demo `Sign in` feature from section 5:

- **exactly one** `@smoke` positive scenario: `standard_user` signs in, lands on `/inventory.html` and sees the `Products` title.

The password comes from `UI_PASSWORD`. Do **not** add negative scenarios (locked-out user, wrong credentials, missing fields), Scenario Outlines, or inventory, cart or checkout scenarios unless they are requested. Do not create steps, fixtures, test data or locators that only such scenarios would use.

---

## 10. Configuration, environment and secrets

`src/config.ts` is the **single source of configuration**:

1. Loads `.env` once, if it exists, with `process.loadEnvFile('.env')` inside a `try` block. Ignore only `ENOENT`; rethrow anything else.
2. Never overwrites variables that are already set (`loadEnvFile` respects existing variables).
3. Exports a **typed, frozen** `config` object:
   - `baseUrl`, using `process.env.UI_BASE_URL || '<default>'`. Use `||`, **not** `??`: an unset GitHub repository variable arrives as an empty string, and `??` would keep it;
   - `users`, from `test-data/users.json`;
   - `password`, a getter that throws if the variable is missing;
   - `timeouts`: `test` 30 s, `action` 10 s, `navigation` 15 s, `expect` 5 s.
4. Exports `assertRequiredEnv()`, which **fails fast** with an actionable message, e.g. `Missing UI_PASSWORD. Copy .env.example to .env or set UI_PASSWORD as an environment variable / CI secret.`
5. Never logs secret values, and does not print the config at all.

Precedence, highest first: **Playwright CLI flags (for settings they cover, such as `--workers`, `--timeout`, `--grep`, `--headed`) → process environment (inline or CI) → `.env` → defaults in `config.ts`.** There is no CLI flag for `baseURL`; change it with `UI_BASE_URL`.

`.env.example` lists variable names and safe example values only. Sauce Demo's password is public, so the example includes it as a deliberate, documented exception:

```dotenv
UI_BASE_URL=https://www.saucedemo.com
# Public Sauce Demo password (published on the login page). Not a real secret.
UI_PASSWORD=secret_sauce
```

In CI, `UI_PASSWORD` is still supplied as the repository secret `UI_PASSWORD`. This keeps the secret-handling pattern the same as for a real application, where `.env.example` would leave the value empty.

`.gitignore` must ignore `node_modules/`, `.features-gen/`, `reports/`, `test-results/`, `playwright-report/`, `.env` and `.DS_Store`.

> **Trace and secret warning:** Playwright traces and screenshots can capture typed values, including the password. Use a **dedicated, low-privilege test account**, keep CI artifact retention short (7 days), and never upload artifacts from public forks.

---

## 11. Test data

- `test-data/users.json` holds **non-secret** identities only:

  ```json
  {
    "standardUser": { "username": "standard_user" }
  }
  ```

- Secrets always come from the environment.
- Load test data through a typed import (`resolveJsonModule`), not ad-hoc `fs` reads in steps.
- No scenario depends on another scenario's side effects.
- Use generated or random data only if it can be cleaned up afterwards and the generated value is logged for reproducibility.
- Reuse authentication state (`storageState`) only when the scenario is not testing authentication.

---

## 12. Locators, synchronization and assertions

**Locator priority** (most to least preferred):

1. `getByRole(role, { name })`, scoped to a stable container where possible (e.g. the `Login` form)
2. `getByLabel()`, `getByPlaceholder()`
3. `getByText()`, **scoped** to a stable container
4. `getByTestId()` (`data-test`), only where the accessible options are not stable, and listed as a testability issue. On Sauce Demo this applies to the page title.
5. CSS. **XPath, generated classes, nth-child and positional selectors are forbidden.**

**Synchronization:**

- Rely on Playwright **auto-waiting** and **web-first assertions**.
- `page.waitForTimeout`, sleeps and polling loops are forbidden.
- Wait for **observable state** (`toHaveURL`, `toBeVisible`), not for "network idle".
- `{ force: true }` is forbidden unless justified in a code comment.

**Assertions:**

- Assert the **user-observable outcome**, not the DOM structure.
- Every `Then` asserts something.
- Use exact expected values observed during discovery. Use a regex only for genuinely dynamic text.
- Never weaken, comment out or wrap an assertion in `try/catch` to make a test pass.

---

## 13. npm scripts

Every `test*` script runs `bddgen` first, so the generated specs always match the features.

| Script | Command | Purpose |
|---|---|---|
| `bddgen` | `bddgen` | Generate `.features-gen/` only |
| `test` | `bddgen && playwright test` | Run all scenarios (except `@wip` and `@quarantine`) |
| `test:smoke` | `bddgen && playwright test --grep @smoke` | Smoke suite |
| `test:login` | `bddgen && playwright test --grep @login` | Functional area |
| `test:headed` | `bddgen && playwright test --headed --workers=1` | Visible browser |
| `test:parallel` | `bddgen && playwright test --workers=4` | Parallel workers |
| `test:ui` | `bddgen && playwright test --ui` | UI mode |
| `test:debug` | `bddgen && playwright test --debug` | Playwright Inspector |
| `test:dry` | `bddgen && playwright test --list` | Generate and list tests; fails on missing steps |
| `report` | `playwright show-report reports/html` | Open the HTML report |
| `lint` | `eslint .` | Static analysis |
| `typecheck` | `tsc --noEmit` | Type checking |

Extra Playwright flags can be appended after `--`. Tags excluded in `defineBddConfig` are never generated, so `--grep` cannot bring them back. (Verified: tagging the only scenario `@wip` and running `--grep @login` gives "No tests found".)

---

## 14. Reporting

Use Playwright's built-in reporters only (CTAL-TAE: test automation reporting). Do not write custom report or metrics scripts.

- Terminal: `list` locally, `github` annotations in CI (failures appear on the run and the pull request).
- `reports/html/`: the Playwright HTML report. It shows passed, failed, flaky and skipped counts, each scenario's steps, duration and tags, and the screenshot and trace for failures.
- `reports/cucumber-report.html`: a Gherkin-style report for business readers.
- `test-results/<test>/`: `trace.zip` and `test-failed-1.png` for each failure.
- Tags appear in the reports, so failures trace back to `@<<REQ_PREFIX>>-*` requirements.
- For low-level troubleshooting, document `DEBUG=pw:api`, `test:ui` and `test:debug`. Do not leave `console.log` calls in framework code.

---

## 15. Flakiness, retries and quarantine

- `retries: 0` globally. **Retries must never hide product or assertion failures.**
- A known infrastructure-flaky scenario may get `@retries:1`, with an issue link in the README. Playwright reports it as `flaky` in the HTML report.
- A scenario that fails intermittently gets `@quarantine`, an owner and an issue link, and is fixed or deleted within an agreed time. The README keeps a **Quarantine** table.
- Analyse root causes in this order: locator stability → missing wait on state → test data collision → environment.

---

## 16. CI pipeline (`.github/workflows/playwright.yml`)

- Triggers: `push` and `pull_request` to `main`, plus `workflow_dispatch` with an optional `grep` input.
- `runs-on: ubuntu-latest`, `timeout-minutes: 15`, `permissions: contents: read`.
- `concurrency: { group: ${{ github.workflow }}-${{ github.ref }}, cancel-in-progress: true }`.

Steps:

1. `actions/checkout@v4`
2. `actions/setup-node@v4` with Node 22 and `cache: npm`
3. `npm ci`
4. `npx playwright install --with-deps chromium`
5. `npm run lint`
6. `npm run typecheck`
7. `npm run test:dry` (generates specs and fails on missing steps before any browser starts)
8. `npx playwright test`, or `npx playwright test --grep "$GREP"` when the dispatch input is set. Pass the input through `env: GREP: ${{ github.event.inputs.grep }}`, never by interpolating `${{ … }}` directly into `run:`, which allows script injection.
9. Upload `reports/` and `test-results/` with `actions/upload-artifact@v4`, `if: always()` and `retention-days: 7`

Environment:

```yaml
env:
  UI_BASE_URL: ${{ vars.UI_BASE_URL }}
  UI_PASSWORD: ${{ secrets.UI_PASSWORD }}
```

**Fork pull requests:** GitHub does not pass secrets to workflows triggered from forks, so the job stops at `assertRequiredEnv()` with the `Missing UI_PASSWORD` message. This is intended: it fails visibly, and no traces containing secrets are produced. Document it in the README, and do not work around it with `pull_request_target`.

Never echo secrets and never hard-code them in YAML. Validate the YAML locally (`npx --yes js-yaml .github/workflows/playwright.yml`).

---

## 17. Verifying the TAS (quality gates)

CTAL-TAE treats test automation code as production code. Before calling the work done, verify the framework itself.

**Static analysis.** ESLint passes. Build `eslint.config.mjs` with `defineConfig(...)` from `eslint/config`. `tseslint.config()` is deprecated in typescript-eslint 8; pass `tseslint.configs.strictTypeChecked` to `defineConfig` without spreading it:

- ignore `node_modules/`, `.features-gen/`, `reports/`, `test-results/` and `playwright-report/`;
- `js.configs.recommended` plus `tseslint.configs.strictTypeChecked`, with `parserOptions: { projectService: { allowDefaultProject: ['*.mjs'] }, tsconfigRootDir: import.meta.dirname }`;
- for `**/*.ts`: `no-floating-promises`, `await-thenable`, and `restrict-template-expressions` with `allowNumber: true`;
- for `steps/**/*.ts` and `src/**/*.ts`: `playwright.configs['flat/recommended']`, plus `no-wait-for-timeout`, `no-force-option`, `no-element-handle`, `no-eval`, `no-page-pause`, `prefer-web-first-assertions` and `missing-playwright-await` as errors. Turn `playwright/no-standalone-expect` **off**, with a comment: step bodies are not `test()` calls, but they run inside Playwright tests;
- `tseslint.configs.disableTypeChecked` for `**/*.mjs`.

Prove that the rules fire: temporarily add a step with an un-awaited `page.goto()` and a `page.waitForTimeout()`. Confirm that ESLint reports `no-floating-promises` and `playwright/no-wait-for-timeout`, then revert.

**Other gates:**

- **Type safety:** `tsc --noEmit` passes in strict mode, with no `any`.
- **Binding integrity:** `npm run test:dry` passes. Temporarily add a scenario with an undefined step and confirm that `bddgen` exits non-zero with "Missing step definitions". Then remove it.
- **Determinism and isolation:** `npx playwright test --repeat-each=3 --workers=4` passes.
- **Failure detection (false-negative check):** temporarily change one expected value and confirm that the test **fails** with an Expected/Received message, `test-failed-1.png` and `trace.zip`. Revert, confirm green, and report that you did this.
- **Fail-fast config:** move `.env` away, run with `UI_PASSWORD` unset, and confirm the `Missing UI_PASSWORD` message. Then restore `.env`.
- **Tag exclusion:** temporarily tag the scenario `@wip`, and confirm that `--grep @login` finds no tests. Then revert.

Back up any file before a temporary change, and `diff` it against the backup afterwards to prove the revert.

---

## 18. README.md

Document, naming **only files and scripts that exist**:

1. Title, purpose and the AUT
2. How it works: features → `bddgen` → `.features-gen/` → `playwright test`, with a small diagram
3. Architecture: the gTAA layer table and the dependency direction
4. Folder structure
5. Quick start (Node 22+, `npm ci`, `npx playwright install chromium`, `cp .env.example .env`, `npm test`)
6. npm scripts table, and how `--grep` combines with the generation-time tag filter
7. Configuration and precedence, and the CI secret and variable names
8. BDD conventions and the tagging strategy (including the traceability tag and `@retries:1`)
9. Page objects, fixtures and locator guidelines
10. Reports and traces (`npx playwright show-trace …`)
11. Debugging (`test:ui`, `test:debug`, `test:headed`, `DEBUG=pw:api`)
12. How to add a scenario: write the Gherkin → review with the three amigos → `test:dry` for snippets → page object, and fixture if new → steps → quality gates
13. Known testability issues, and scenarios not automated with the reason
14. Quarantine table (empty at first)
15. Maintenance: `npx bddgen export` to list steps, the flaky count in the HTML report, refactoring guidance
16. ISTQB CTAL-TAE traceability table (section 19)

---

## 19. ISTQB CTAL-TAE traceability

Include this table in the README and your final summary, with each row confirmed against the implementation:

| CTAL-TAE topic | How this framework meets it |
|---|---|
| Objectives and suitability of automation | Suitability check; non-automated scenarios listed with reasons |
| Preparing for automation (testability, environment) | Discovery step; testability issues logged; config per environment |
| gTAA layers | Layer-to-file mapping; one-way dependencies |
| Design principles and patterns (abstraction, SRP, POM) | Thin steps, page objects as fixtures, no assertions in page objects |
| Scripting approach: BDD | Declarative Gherkin, typed test data; Scenario Outlines reserved for future data-driven cases |
| Deployment and CI/CD integration | Single CI workflow, quality gates, artifacts, concurrency control |
| Configuration management of testware | Lockfile, pinned versions, env precedence, no secrets in git |
| Reporting and logging | Playwright and Cucumber HTML reports (counts, flaky, durations, tags), traces, screenshots, CI annotations |
| Verifying the TAS | Lint, typecheck, missing-step check, repeat-each in parallel, false-negative check |
| Continuous improvement | `bddgen export`, quarantine process, flaky count in the report, refactoring guidance |

---

## 20. Definition of done

Run these in order, and show that each one passes:

```bash
npm ci
npx playwright install chromium        # add --with-deps on Linux/CI only
npm run lint
npm run typecheck
npm run test:dry
npm test
npm run test:smoke
npm run test:login
npm run test:parallel
npx playwright test --repeat-each=3 --workers=4
npm run test:headed
```

Then run the gates in section 17: the undefined step, the false-negative check, the missing password and the `@wip` exclusion.

In a zsh loop, run commands with `eval "$cmd"`. zsh does not word-split `$cmd`, so the commands would fail with exit code 127 and prove nothing.

Confirm, item by item:

- [ ] Only the files in section 4 exist (plus the git-ignored generated folders and `.env`).
- [ ] Every scenario is independent and passes when repeated in parallel.
- [ ] No fixed sleeps, no `force: true`, no XPath or positional selectors.
- [ ] Locators use role or label semantics first, and steps contain no locators.
- [ ] Page objects contain no assertions and no playwright-bdd imports.
- [ ] Credentials come only from the environment. `.env` is git-ignored. Secrets are never logged.
- [ ] Failures produce a screenshot and a trace. The false-negative check was performed and reverted.
- [ ] Every file and script named in the README exists.
- [ ] CI YAML is valid, installs Chromium, runs the quality gates and uploads artifacts.
- [ ] No assertion was weakened to make a test pass.

---

## 21. Known pitfalls

| Pitfall | Correct approach |
|---|---|
| Using `@cucumber/cucumber` as the runner means `playwright.config.ts` is ignored, and lifecycle, traces and reports must be hand-built | Use playwright-bdd; Playwright Test is the runner |
| Fixtures file not listed in `defineBddConfig({ steps })` | Include `src/fixtures.ts` in `steps` |
| Importing `Given`/`When`/`Then` from `playwright-bdd` in step files | Import them from `src/fixtures.ts` (`createBdd(test)`), so fixtures are typed |
| Running `playwright test` without `bddgen` uses stale generated specs | Every `test*` script runs `bddgen &&` first |
| `UI_BASE_URL ?? default` keeps an empty string from an unset CI variable | `UI_BASE_URL \|\| default` |
| `moduleResolution: node` is deprecated in TypeScript 6 | `module` and `moduleResolution`: `nodenext` |
| `playwright/no-standalone-expect` flags `expect` inside step bodies | Turn it off for steps, with a comment |
| Custom metrics or report scripts duplicate what Playwright's reporters show | Use the `html`, `list`/`github` and `cucumberReporter` reporters only |
| Assuming the login inputs are named only by their placeholders | They have `aria-label`s; inspect the HTML, not just the accessibility snapshot |
| `tseslint.config(...)` (deprecated in typescript-eslint 8) | `defineConfig(...)` from `eslint/config` |
| Latest `@types/node` (26.x) with a Node 22 runtime | Pin `@types/node@22` |
| Locators for scenarios that do not exist (error banner) | Add a locator only together with the scenario that uses it |
| `${{ github.event.inputs.grep }}` written directly in `run:` | Pass it through `env:` and quote `"$GREP"` |

---

## 22. Anti-patterns (reject them in review)

- Imperative Gherkin ("When I click the Login button")
- UI selectors or test data inside feature files
- Steps calling steps, compound steps, or step definitions that are never used
- Assertions in page objects; business logic in fixtures
- Hand-written browser, context, trace, screenshot or reporting code that duplicates Playwright Test
- Worker-scoped page state, shared logged-in state, or order-dependent scenarios
- `waitForTimeout`, retries used to hide failures, `try/catch` around assertions
- Generated or XPath selectors; selectors copied from codegen without review
- Secrets in source, feature files, logs, committed screenshots or long-retention artifacts
- New abstractions or folders "for later"
- Committing `.features-gen/`
