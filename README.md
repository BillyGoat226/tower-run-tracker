# 📊 The Tower Run Tracker

A web application for tracking and analyzing "The Tower - Idle Tower Defense" game runs, allowing multiple users to upload and view their data, complete with detailed statistics.

## Table of Contents

* [About the Project](#about-the-project)
* [Features](#features)
* [Live Demo](#live-demo)
* [Technologies Used](#technologies-used)
* [Getting Started](#getting-started)
    * [Prerequisites](#prerequisites)
    * [Installation](#installation)
    * [Local Development](#local-development)
    * [Deployment](#deployment)
* [API Documentation](#api-documentation)
* [Data Schema](#data-schema)
* [Contributing](./CONTRIBUTING.md)
* [License](#license)

## About the Project

This project provides a comprehensive frontend solution for "The Tower - Idle Tower Defense" game enthusiasts to log and analyze their in-game "runs". It serves as a central hub where multiple users can upload their run data via a flexible API, and the data is then visualized and broken down into insightful statistics. The entire application is built on Cloudflare's serverless platform, ensuring fast and scalable performance globally.

## Features

* **View All Runs:** Browse a paginated list of all recorded game runs from all users.
* **Detailed Run View:** Click on any run to see its full details.
* **User-Specific Runs:** Click on a username from any run card or use a direct URL (`/runs/user/:username`) to view all runs for a particular player.
* **Comprehensive Statistics:**
    * Overall averages for Coins/Hour, Cells/Hour, Dice/Hour, and Waves reached.
    * Breakdown of these averages by game Tier, visualized with interactive charts.
    * Filter statistics by a specific username directly on the page or via URL query parameters (`/statistics?username=exampleuser`).
* **Screenshot Data Extraction:** Upload a screenshot of your end-of-run screen to auto-extract run details using Google Gemini AI.
* **API for 3rd Party Apps:** A dedicated and open API endpoint for external applications to programmatically upload run data from Screenshot Directory.
* **Edit & Delete Runs:** Authenticated users can update or delete their own runs via the API.
* **Dark Mode:** Toggle between light and dark themes for comfortable viewing.
* **Responsive Design:** Optimized for various screen sizes, from mobile to desktop.

## Live Demo

You can view the live deployed application here:
[https://<YOUR_PAGES_DOMAIN>.pages.dev/](https://cc681363.tower-run-tracker.pages.dev/)
*(Replace `<YOUR_PAGES_DOMAIN>` with your actual Cloudflare Pages subdomain, e.g., `cc681363.tower-run-tracker.pages.dev`)*

## Technologies Used

* **Frontend:**
    * [React](https://react.dev/): A JavaScript library for building user interfaces.
    * [Vite](https://vitejs.dev/): A fast build tool that provides a lightning-fast development experience for modern web projects.
    * [Tailwind CSS](https://tailwindcss.com/): A utility-first CSS framework for rapidly building custom designs.
    * [React Router DOM](https://reactrouter.com/): For declarative routing in your React applications.
    * [Chart.js](https://www.chartjs.org/) & [React-Chartjs-2](https://react-chartjs-2.js.org/): For interactive data visualization.
    * [Heroicons](https://heroicons.com/): Beautiful hand-crafted SVG icons.
* **Backend / API:**
    * [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/): Serverless functions built on Cloudflare Workers, providing API endpoints directly from your Pages project.
    * [Google Gemini API](https://cloud.google.com/vertex-ai/generative-ai/docs/): Used for extracting run data from uploaded screenshots.
    * [JOSE](https://github.com/panva/jose): For JWT authentication and verification.
* **Database:**
    * [Cloudflare D1](https://developers.cloudflare.com/d1/): A serverless SQLite database on Cloudflare's global network, connected to Pages Functions.
* **Deployment:**
    * [Cloudflare Pages](https://developers.cloudflare.com/pages/): A JAMstack platform for ultrafast static site and dynamic application deployment.

## Getting Started

Follow these instructions to get a copy of the project up and running on your local machine for development and testing purposes.

### Prerequisites

* [Node.js](https://nodejs.org/en/download/) (LTS version recommended)
* [npm](https://www.npmjs.com/) (comes with Node.js) or [Yarn](https://yarnpkg.com/)
* [Git](https://git-scm.com/book/en/v2/Getting-Started-Installing-Git)
* A [Cloudflare Account](https://dash.cloudflare.com/sign-up) (for deployment and D1 database)
* [Wrangler](https://developers.cloudflare.com/workers/wrangler/install-update/) (Cloudflare's CLI tool, recommended for local D1 interaction): `npm install -g wrangler`

### Installation

1.  **Clone the repository:**
```bash
    git clone git@github.com:Joseph-Liput/tower-run-tracker.git
    cd tower-run-tracker
```
2.  **Install frontend dependencies:**
```bash
    npm install
    # or yarn install
```
### Local Development

To run the full application (frontend + API + D1 database) locally, you'll use Cloudflare Wrangler. This setup uses a **local D1 database instance**, which is separate from your live production data.

1.  **Prepare your `wrangler.toml`:**
    Ensure your `wrangler.toml` file in the project root defines your live D1 database. This file is used by `wrangler pages dev` to understand your D1 binding, even for local development.
```toml
# wrangler.toml
name = "tower-run-tracker-pages" # Name of your Pages project, or arbitrary for local dev
main = "functions/_worker.js" # Standard entry point for Pages Functions
compatibility_date = "2025-06-27" # Use today's date or a recent one

# Live D1 Database Binding (Wrangler uses this for deployment and to know about your D1 locally)
[[d1_databases]]
binding = "DB" # This MUST match 'DB' (uppercase) from env.DB in your Pages Functions
database_id = "b943fbd4-acb3-4aa0-a2d4-d6f7aa9e68f2" # YOUR ACTUAL LIVE CLOUDFLARE D1 DATABASE ID
    database_name = "tower-run-tracker" # Your D1 database's friendly name in Cloudflare
```
2.  **Start the Local Development Server:**
    Open your terminal in the project root (`tower-run-tracker`). Run the following command. This will start your frontend server and initialize your local D1 database file (if it doesn't exist).
```bash
    npm start
```
   * This command will run your frontend build (`vite build`), start a local server (usually `http://127.0.0.1:8788`), and set up your Pages Functions locally.
   * **Keep this terminal window open and running.** You will initially see "no such table" errors in the terminal and a blank page in the browser because the local D1 is still empty. This is expected.

3.  **Initialize Your Local D1 Database Schema:**
    While the server from Step 2 is running, **open a *NEW* terminal window** in the same project root. Run this command to create the `game_runs` table in your *local* D1 instance:
```bash
wrangler d1 execute tower-run-tracker --local --command "
CREATE TABLE IF NOT EXISTS game_runs (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    realTime TEXT,
    tier TEXT,
    wave INTEGER,
    killedBy TEXT,
    coinsEarned REAL,
    cellsEarned INTEGER,
    diceEarned INTEGER,
    runDate TEXT NOT NULL,
        displayTime TEXT,
        entryTime TEXT NOT NULL DEFAULT (strftime('%H:%M:%S', 'now')),
        entryDate TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d', 'now'))
    );
    "
```    
   * **Important:** Replace `tower-run-tracker` with the `database_name` defined in your `wrangler.toml`. The `--local` flag ensures this command operates on your local D1 instance.

4.  **Seed Your Local D1 Database with Test Data (Optional):**
    In the *same new terminal window* as Step 3, you can add some sample data to your local D1:
```bash
wrangler d1 execute tower-run-tracker --local --command "
INSERT INTO game_runs (id, username, realTime, tier, wave, killedBy, coinsEarned, cellsEarned, diceEarned, runDate, displayTime, entryTime, entryDate)
VALUES (
    'local-test-1', 'LocalUser1', '01:00:00', 'T1', 100, 'Boss', 100000.0, 10, 1, '2025-06-27', '01:00', '10:00:00', '2025-06-27'
);
INSERT INTO game_runs (id, username, realTime, tier, wave, killedBy, coinsEarned, cellsEarned, diceEarned, runDate, displayTime, entryTime, entryDate)
    VALUES (
        'local-test-2', 'LocalUser2', '00:30:00', 'T2', 200, 'Fast', 200000.0, 20, 2, '2025-06-26', '00:30', '11:00:00', '2025-06-26'
    );
    "
```    
   * **Important:** Replace `tower-run-tracker` with your `database_name` from `wrangler.toml`.

5.  **Refresh Your Browser:**
    Go back to your browser tab running `http://127.0.0.1:8788`. Perform a **hard refresh (Ctrl+F5 or Cmd+Shift+R)**. Your site should now load and display the data from your local D1 database.

### Deployment

The project is designed for seamless deployment with Cloudflare Pages via Git integration.

1.  **Create a Git repository:** Push your local code to a GitHub or GitLab repository.
2.  **Connect to Cloudflare Pages:**
    * Go to your Cloudflare Dashboard > Workers & Pages > Pages.
    * Click "Create application" and select "Connect to Git".
    * Choose your repository.
3.  **Configure Build Settings:**
    * **Framework preset:** `React`
    * **Build command:** `npm run build`
    * **Build output directory:** `dist`
    * **Root directory:** `/`
4.  **Add D1 Database Binding:**
    * In your Pages project settings, go to "Functions" > "D1 database bindings".
    * Click "Add binding".
    * **Variable name:** `DB`
    * **D1 database:** Select your D1 database (e.g., `the-tower-runs-db`).
    * Add this binding for both "Production" and "Preview" environments.
5.  **Deploy:** Cloudflare Pages will automatically build and deploy your application. Subsequent pushes to your Git repository will trigger new deployments.

## API Documentation

This application exposes an API endpoint for external applications to upload run data.

* **Endpoint:** `https://<YOUR_PAGES_DOMAIN>.pages.dev/api/runs`
* **Method:** `POST`
* **Request Headers:** `Content-Type: application/json`

* **Request Body (JSON Object):**

    | Field Name    | Data Type          | Required | Description                                                    | Example Value                   |
    | :------------ | :-------------     | :------- | :------------------------------------------------------------- | :------------------------------ |
    | `id`          | `TEXT` (string)    | **YES**  | A unique identifier for this run. Generate a UUID (e.g., `uuid.uuid4()` in Python) or similar unique string. | `"run-abcdef12-3456-7890abcd"`    |
    | `username`    | `TEXT` (string)    | **YES**  | The unique identifier for the player uploading the run.        | `"PlayerOne"`                   |
    | `realTime`    | `TEXT` (string)    | **YES**  | Duration of the run in HH:MM:SS format.                        | `"01:25:30"`                    |
    | `tier`        | `TEXT` (string)    | **YES**  | Tier of the run (e.g., "1", "2").                              | `"1"`                           |
    | `wave`        | `INTEGER` (number) | **YES**  | Highest wave reached in the run.                               | `250`                           |
    | `killedBy`    | `TEXT` (string)    | **YES**  | What entity killed the tower.                                  | `"Goblin Boss"`                 |
    | `coinsEarned` | `REAL` (number)    | **YES**  | Total coins earned (as a raw number, e.g., `1200000`).         | `1200000`                       |
    | `cellsEarned` | `INTEGER` (number) | **YES**  | Total cells earned.                                            | `500`                           |
    | `diceEarned`  | `INTEGER` (number) | **YES**  | Total dice earned.                                             | `10`                            |
    | `runDate`     | `TEXT` (string)    | **YES**  | Date of Game Run (as `YYYY-MM-DD`)                             | `2020-01-30`                    |
    | `notes`       | `TEXT` (string)    | **NO**   | Notes about the Game Run                                       | `Chain Lightning Added`         |
    | `tags`        | `TEXT` (string)    | **NO**   | Tags for the Game Run (comma-seperated values)                 | `farming, overnight`            |

* **Security Note:** The API endpoint for uploading runs is currently **unauthenticated**. However, editing and deleting runs via `/api/runs/:id` requires JWT authentication and ownership of the run.

* **Example `cURL` Request:**
```bash
curl -X POST \
  -H "Content-Type: application/json" \
  -d '{
    "id": "unique-run-id-from-app-1",
    "username": "ExternalBot",
    "realTime": "00:45:00",
    "tier": "2",
    "wave": 280,
    "killedBy": "Boss",
    "coinsEarned": 950000,
    "cellsEarned": 400,
    "diceEarned": 7,
    "runDate": "2025-06-18"
  }' \
  https://<YOUR_PAGES_DOMAIN>.pages.dev/api/runs
```

## Data Schema

The `game_runs` table in Cloudflare D1 has the following structure:
```sql
CREATE TABLE game_runs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    realTime TEXT,
    tier TEXT,
    wave INTEGER,
    killedBy TEXT,
    coinsEarned REAL,
    cellsEarned INTEGER,
    diceEarned INTEGER,
    runDate TEXT,
    displayTime TEXT,
    entryTime TEXT,
    entryDate TEXT,
    notes TEXT,
    tags TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```
The `users` table in Cloudflare D1 has the following structure:
```sql
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    email TEXT,
    password_reset_token TEXT,
    password_reset TEXT,
    mfa_secret TEXT,
    mfa_enabled INTEGER DEFAULT 0,
    mfa_recovery_codes TEXT,
    bio TEXT,
    is_public INTEGER DEFAULT 1,
);
```
The `notifications` table in Cloudflare D1 has the following structure:
```sql
CREATE TABLE notifications (
    id TEXT PRIMARY KEY, 
    user_id TEXT NOT NULL, 
    type TEXT NOT NULL, 
    message TEXT NOT NULL, 
    created_at TEXT NOT NULL, 
    read INTEGER DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```
The `friends` table in Cloudflare D1 has the following structure:
```sql
CREATE TABLE friends (
    user_id TEXT PRIMARY KEY,
    friend_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (friend_id) REFERENCES users(id)
);
```
The `friend_requests` table in Cloudflare D1 has the following structure:
```sql
CREATE TABLE friend_requests (
    id TEXT PRIMARY KEY,
    sender_id TEXT NOT NULL,
    receiver_id TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'declined')),
    created_at TEXT NOT NULL,
    FOREIGN KEY (sender_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id)
);
```
The `run_comments` table in Cloudflare D1 has the following structure:
```sql
CREATE TABLE run_comments (
    id TEXT PRIMARY KEY,
    run_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    comment TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    FOREIGN KEY (run_id) REFERENCES game_runs(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```