# playwright-bdd-framework

A small, maintainable UI test automation solution (TAS) built with **Playwright Test**, **TypeScript**, **Gherkin** and **playwright-bdd**, following the ISTQB® CTAL-TAE v2.0 generic Test Automation Architecture (gTAA).

**Application under test (AUT):** [Sauce Demo](https://www.saucedemo.com/), a public demo e-commerce app. No documentation is published; the accepted usernames and the password are listed on the login page itself.

**Current scope:** one `@smoke` scenario: the standard user signs in and sees the product catalogue. Chromium only.

---

## 1. How it works

playwright-bdd turns Gherkin features into Playwright test files, so **Playwright Test is the runner** (HTML report, UI mode, trace viewer, retries, sharding all work as usual).

```text
features/*.feature ──┐
steps/*.ts ──────────┼──► bddgen ──► .features-gen/**/*.spec.js ──► playwright test ──► reports/ + test-results/
src/fixtures.ts ─────┘   (fails on missing steps)   (generated, git-ignored)
```

Every `test*` npm script runs `bddgen` first, so generated specs always match the features.

## 2. Architecture

### gTAA layer mapping

| gTAA layer | Responsibility | Files |
|---|---|---|
| Test generation | Scenarios, examples, traceability tags; generated specs | `features/*.feature`, `test-data/`, `.features-gen/` (generated) |
| Test definition | Executable specification and glue | `features/*.feature`, `steps/*.ts` |
| Test execution | Run, select, parallelize, set up and tear down, report | `playwright.config.ts`, CI workflow (`.github/workflows/playwright.yml`) |
| Test adaptation | Interface to the system under test (SUT) through the UI | `src/pages/*.ts`, `src/fixtures.ts`, Playwright |
| Configuration management | Environments, secrets, versions | `src/config.ts`, `.env.example`, `package-lock.json` |

### Dependency direction

```text
features  ──►  steps  ──►  fixtures + page objects  ──►  Playwright
```

Dependencies point one way. Page objects never import `playwright-bdd`. Steps never contain locators.

## 3. Folder structure

```text
.
├── README.md
├── FRAMEWORK_PROMPT.md               # the specification this framework was built from
├── package.json / package-lock.json
├── tsconfig.json
├── eslint.config.mjs
├── playwright.config.ts              # defineBddConfig + Playwright Test config
├── .env.example                      # variable names and safe values only
├── .gitignore
├── .github/workflows/playwright.yml  # the single CI workflow
├── test-data/users.json              # non-secret test identities
├── src/
│   ├── config.ts                     # typed, validated environment config (fail fast)
│   ├── fixtures.ts                   # page objects as fixtures + Given/When/Then from createBdd
│   └── pages/
│       ├── base.page.ts
│       ├── login.page.ts
│       └── inventory.page.ts         # post-login landing page (success checks)
├── features/login.feature
└── steps/login.steps.ts
```

Generated and git-ignored: `.features-gen/`, `reports/`, `test-results/`, `node_modules/`, and your local `.env`.

## 4. Quick start

Requires **Node.js 22 or later** (for `process.loadEnvFile`).

```bash
npm ci
npx playwright install chromium     # CI uses: npx playwright install --with-deps chromium
cp .env.example .env
npm test
```

## 5. npm scripts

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

Extra Playwright flags go after `--`, e.g. `npm test -- --repeat-each=3 --workers=4`.

**Two tag filters work together:**

1. **Generation time** (`tags: 'not @wip and not @quarantine'` in `defineBddConfig`): excluded scenarios are never generated.
2. **Run time** (`--grep @tag`): selects among the generated tests.

Because excluded scenarios are never generated, `--grep` cannot bring them back (a scenario tagged `@wip` is not found by `--grep @login`).

## 6. Configuration and precedence

`src/config.ts` is the single source of configuration. It loads `.env` once if it exists (`process.loadEnvFile`), never overwrites variables that are already set, and exports a typed, frozen `config` object plus `assertRequiredEnv()`.

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `UI_BASE_URL` | no | `https://www.saucedemo.com` | Base URL of the AUT (an empty value falls back to the default) |
| `UI_PASSWORD` | **yes** | none | Password of the test user. Read only from the environment. |

Precedence, highest first: **CLI options** (e.g. `--timeout`, `--workers`) → **process environment** (inline or CI) → **`.env`** → **defaults in `src/config.ts`**.

Timeouts (in `config.timeouts`): test 30 s, action 10 s, navigation 15 s, expect 5 s.

`playwright.config.ts` calls `assertRequiredEnv()` first, so a missing `UI_PASSWORD` stops the run (including `bddgen` and `--list`) before any browser starts:

```text
Missing UI_PASSWORD. Copy .env.example to .env or set UI_PASSWORD as an environment variable / CI secret.
```

**Sauce Demo exception:** the demo password is public (shown on the login page), so `.env.example` contains it deliberately. For a real application `.env.example` would leave the value empty.

**CI:** set the repository **secret** `UI_PASSWORD` and, optionally, the repository **variable** `UI_BASE_URL` (Settings → Secrets and variables → Actions).

**Fork pull requests:** GitHub does not pass secrets to workflows triggered from forks, so those runs stop at `assertRequiredEnv()` with the `Missing UI_PASSWORD` message. This is intended: the failure is visible, and no traces containing secrets are produced. Do not work around it with `pull_request_target`.

> **Trace and secret warning:** Playwright traces and screenshots can capture typed values, including the password. Use a dedicated, low-privilege test account, keep CI artifact retention short (7 days, as configured), and never upload artifacts from public forks.

## 7. BDD conventions and tagging

- **Declarative** Gherkin in business language: describe *what* the user achieves, never "click", "type", "locator" or "wait".
- One scenario, one business rule or outcome; about 3–7 steps. Group related scenarios with `Rule:`.
- **Given** sets context, **When** is the single behavior, **Then** contains observable outcomes only.
- Third person ("the user …"), consistent across features.
- `Background` only for short, truly shared setup, never with a `When`.
- Use `Scenario Outline` + `Examples` for future data-driven variations; never copy and paste scenarios.
- No secrets, selectors or test data values in feature files.
- Scenarios are independent and runnable in any order or in parallel.

| Tag | Purpose |
|---|---|
| `@smoke` | Critical-path checks run on every push |
| `@regression` | Full regression set (optional, if more features exist) |
| `@login` (`@<feature>`) | Functional area |
| `@REQ-<id>` | **Traceability** to a requirement or user story (e.g. `@REQ-101`) |
| `@wip` | Work in progress, excluded at generation time |
| `@quarantine` | Known flaky scenario under investigation, excluded at generation time and listed in the [Quarantine](#13-quarantine) table |
| `@retries:1` | playwright-bdd special tag: one retry, **only** for known infrastructure flakiness, with an issue link in this README |

Feature tags become Playwright tags and appear in the reports. Select suites with tags, never by duplicating feature files.

## 8. Page objects, fixtures and locators

- `src/pages/base.page.ts` holds the `Page` and `open()` (navigates to the page's route relative to `baseURL`). No assertions, no scenario logic, no playwright-bdd imports.
- `src/pages/login.page.ts` (`/`) and `src/pages/inventory.page.ts` (`/inventory.html`, plus `urlPattern` for `toHaveURL`) own their route, their `readonly` locators (built in the constructor) and intention-revealing actions such as `signIn(username, password)`. They hold **only** the locators a current scenario uses.
- `src/fixtures.ts` exposes the page objects as **test-scoped** fixtures and exports `Given`/`When`/`Then` from `createBdd(test)`. Steps import from here, never from `playwright-bdd` directly.
- Steps are thin glue: they call page-object methods and make the web-first assertions (`expect` from `@playwright/test`). No locators, no sleeps, no branching.

**Locator priority:** `getByRole` (scoped to a stable container such as the `Login` form) → `getByLabel` / `getByPlaceholder` → scoped `getByText` → `getByTestId` (`data-test`, only where accessible options are not stable) → CSS. XPath, generated classes, `nth-child` and positional selectors are forbidden, as are `waitForTimeout`, sleeps, polling loops and `{ force: true }`.

## 9. Reports and traces

| Output | Content |
|---|---|
| Terminal | `list` reporter locally, `github` annotations in CI |
| `reports/html/` | Playwright HTML report: passed/failed/flaky/skipped counts, steps, durations, tags, failure screenshot and trace. Open with `npm run report`. |
| `reports/cucumber-report.html` | Gherkin-style report for business readers |
| `test-results/<test>/` | `trace.zip` and `test-failed-1.png` for each failure |

Open a trace:

```bash
npx playwright show-trace test-results/<test-folder>/trace.zip
```

## 10. Debugging

- `npm run test:ui`: UI mode (watch, time-travel through steps)
- `npm run test:debug`: Playwright Inspector
- `npm run test:headed`: visible browser, one worker
- `DEBUG=pw:api npm test`: low-level Playwright API logging

## 11. How to add a scenario

1. Write the Gherkin in `features/` (declarative, tagged with area, `@REQ-<id>` and suite tags).
2. Review it with the three amigos (business, development, test).
3. Run `npm run test:dry`: generation fails with "Missing step definitions" and prints snippets for new steps.
4. Add or extend the page object in `src/pages/` (locators + intention-revealing actions); register a fixture in `src/fixtures.ts` if the page object is new.
5. Implement the steps in `steps/` with thin glue and web-first assertions.
6. Run the quality gates: `npm run lint`, `npm run typecheck`, `npm run test:dry`, `npm test`, `npx playwright test --repeat-each=3 --workers=4`, and check that the new scenario fails when its expected value is wrong.

## 12. Known testability issues and scenarios not automated

**Known testability issues** (observed in a real browser during discovery):

| Issue | Impact | Approach |
|---|---|---|
| The login inputs have no `<label>` element. Their accessible names (`Username`, `Password`) come from `aria-label` attributes, which duplicate the placeholders. | Names depend on `aria-label`/placeholder text rather than visible labels. | `getByRole('textbox', { name: … })` scoped to the form named `Login` (the form itself is named by `aria-label="Login"`). |
| The submit control is an `<input type="submit" value="Login">`. | None; its accessible name is `Login`. | `getByRole('button', { name: 'Login' })` scoped to the form. |
| The `Products` page title is a plain `<span data-test="title">` with no heading role. | No accessible role-based locator for the title. | `getByTestId('title')` with `testIdAttribute: 'data-test'`. |

**Not automated, and why** (automation suitability check):

| Scenario | Reason |
|---|---|
| Negative sign-in (locked-out user, wrong credentials, missing fields) | Out of the requested scope (one positive smoke scenario). Repeatable and deterministic, so good candidates when requested. |
| Other demo users (`problem_user`, `performance_glitch_user`, `error_user`, `visual_user`) | Out of scope; they are designed to show deliberate defects or delays and need agreed expected results first. |
| Inventory, cart and checkout flows | Out of the requested scope. |

## 13. Quarantine

| Scenario | Tag added | Owner | Issue | Due date |
|---|---|---|---|---|
| _none_ | | | | |

Scenarios using `@retries:1` (known infrastructure flakiness only) are also listed here with an issue link. Currently none.

## 14. Maintenance

- `npx bddgen export` lists every step definition, to spot near-duplicate phrasings and unused steps.
- Watch the **flaky** count in the HTML report; root-cause order: locator stability → missing wait on state → test data collision → environment.
- Fix or delete quarantined scenarios within the agreed time.
- Refactoring: keep steps thin and reusable across features; move UI knowledge into page objects; add locators only together with the scenario that uses them; prefer composition over deeper inheritance than `BasePage` → page; keep `npm run lint` and `npm run typecheck` clean.

## 15. ISTQB CTAL-TAE traceability

| CTAL-TAE topic | How this framework meets it |
|---|---|
| Objectives and suitability of automation | Suitability check; non-automated scenarios listed with reasons (section 12) |
| Preparing for automation (testability, environment) | Discovery step; testability issues logged (section 12); config per environment via `UI_BASE_URL` |
| gTAA layers | Layer-to-file mapping; one-way dependencies (section 2) |
| Design principles and patterns (abstraction, SRP, POM) | Thin steps, page objects as fixtures, no assertions in page objects |
| Scripting approach: BDD | Declarative Gherkin, typed test data (`test-data/users.json` via `resolveJsonModule`); Scenario Outlines reserved for future data-driven cases |
| Deployment and CI/CD integration | Single CI workflow, quality gates (lint, typecheck, `test:dry`), artifacts, concurrency control |
| Configuration management of testware | Lockfile, pinned (`--save-exact`) versions, env precedence, no secrets in git (`.env` git-ignored) |
| Reporting and logging | Playwright and Cucumber HTML reports (counts, flaky, durations, tags), traces, screenshots, CI annotations |
| Verifying the TAS | Lint, typecheck, missing-step check, repeat-each in parallel, false-negative check |
| Continuous improvement | `bddgen export`, quarantine process, flaky count in the report, refactoring guidance |
