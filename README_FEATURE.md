# FinTrack Pro — Project Evaluation 2

FinTrack Pro extends the original React personal-finance tracker with additional routes and features mapped to the Evaluation 2 syllabus.

## Added features

- **Bills & Subscriptions** (`/subscriptions`): create, edit, delete, search, filter, and sort recurring bills. Includes frequency-based monthly estimate, upcoming payment count, validation, confirmation prompts, and toast-style feedback.
- **Financial Goals** (`/financial-goals`): manage savings goals, set a target and deadline, add contributions, and track progress toward each target.
- **Currency Converter** (`/currency`): fetch exchange rates from the public ExchangeRate-API endpoint, show loading and error states, retry requests, and swap currency pairs. Requires an internet connection. Rates are informational and not guaranteed bank rates.
- **Transaction upgrades** (`/transactions`): search transactions, filter by type/month, sort by date or amount, and paginate results.
- **Shared state and persistence**: subscriptions and financial goals are managed in FinanceContext and persisted to Local Storage, alongside existing transaction data.
- **Responsive styling** for the new screens and tables.

## Run locally

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). To create a production build:

```bash
npm run build
npm run preview
```

## Data and API notes

- This is a front-end educational project. User-entered records are stored in the browser's Local Storage; they are not synced to a server.
- Clearing browser storage or using a different browser/profile can remove or separate saved data. Use Settings' existing backup options where applicable.
- Currency conversion calls `https://open.er-api.com/v6/latest/{BASE_CURRENCY}` when the user requests a rate. A network connection is required.
- No bank, payment, authentication, or financial account integration is included.

## Evaluation topics demonstrated

React Router SPA navigation; Context API/global state; local UI state; reusable modal/form patterns; validation; CRUD; search/filter/sort; pagination; asynchronous fetch; loading/error/retry states; and Local Storage persistence.
