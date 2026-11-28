# Repository Guidelines

## Project Structure & Module Organization

This is a CommonJS Node.js and Express application. `server.js` mounts the API routers and serves the browser app. Keep HTTP handlers in `routes/`, business logic in `lib/`, and shop, tax, coupon, and inventory defaults in `config.js`. The browser UI is in `public/` (`index.html`, `js/app.js`, and `css/style.css`). Find application data in `data/db.json`, tests in `test/`, and the architecture diagram in `docs/architecture.svg`.

## Build, Test, and Development Commands

- `npm start` — starts the local server with `node server.js` (default port 3000; `PORT` can override it).
- `node --test` — runs the test suite. The `npm test` script is still a placeholder.

There is no build, lint, or formatting script configured. Do not run the server against important data: order and settlement routes write directly to `data/db.json`.

## Coding Style & Naming Conventions

Match the existing JavaScript style: CommonJS `require`/`module.exports`, two-space indentation, semicolons, single-quoted strings, and `camelCase` functions and variables. Use descriptive lowercase filenames such as `pricing.js` or `orders.js`. Keep route handlers focused on request/response handling and place reusable calculations or state changes in `lib/`. Preserve the existing JSON data shape unless a change includes a deliberate migration.

## Testing Guidelines

Use Node's built-in test runner and add focused regression tests in `test/*.test.js`. Use in-memory fixtures for order and settlement checks so tests leave `data/db.json` intact. Report the checks you ran with each change.

## Commit & Pull Request Guidelines

Recent history uses short, lowercase, descriptive commit subjects (for example, `customer khata credit ledger and order cancellation`); no stricter convention is evident. Keep commits focused. Pull requests should explain the user-visible behavior and data impact, list checks performed, link related issues when available, and include screenshots for UI changes. Call out any changes to tax, pricing, or persisted data explicitly.

## Security & Configuration

Review `config.js` before deployment: it contains application settings and a hard-coded admin key. Do not add real credentials or customer data to commits. Treat `data/db.json` as mutable application state and preserve a backup before intentional manual edits.
