# Contributing to The Tower Run Tracker

Thank you for your interest in contributing! Your help is appreciated. Please follow these guidelines to ensure a smooth contribution process.

## How to Contribute

1. **Fork the repository** and create your branch from `main`.
2. **Make your changes** in a logically named branch (e.g., `feature/add-dark-mode` or `fix/typo-in-readme`).
3. **Test your changes** locally before submitting.
4. **Lint your code** using ESLint to maintain code quality:
    ```bash
    npm run lint
    ```
5. **Submit a Pull Request** with a clear description of your changes and why they are needed.

## Coding Standards

- Use [ESLint](https://eslint.org/) for JavaScript/React code. The project uses a strict ESLint config (`eslint.config.js`).
- Use [Prettier](https://prettier.io/) or a compatible code formatter for consistent style.
- Use functional React components and hooks.
- Prefer descriptive variable and function names.
- Write clear, concise commit messages.

## Project Structure

- **Frontend:** React components are in `src/components/` and pages in `src/pages/`.
- **API/Backend:** Cloudflare Pages Functions are in `functions/api/`.
- **Database:** D1 schema and queries are in the API functions.

## Testing

- Manual testing is expected for UI and API changes.
- If you add or change API endpoints, please provide example requests in your PR description.
- Automated tests are not required but are welcome.

## Issues & Feature Requests

- Use [GitHub Issues](../../issues) to report bugs or request features.
- Please check for existing issues before opening a new one.

## Commit Messages

- Use clear, descriptive commit messages.
- Reference related issues or PRs when applicable (e.g., `Fixes #42`).

## Code of Conduct

Be respectful and constructive. Harassment or abusive behavior will not be tolerated.

---

Thank you for helping make The Tower Run Tracker better!