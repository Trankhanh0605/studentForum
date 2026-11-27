# StudentForum
Assume that you are in the root folder `ass2_imp_stfo`.

## Prerequisites
- **Docker Desktop** (running) for MySQL 9.7 and phpMyAdmin
- **Node.js** (v20 or higher recommended)

## Set up & Run (Hybrid: DB in Docker, Backend & Frontend local)

### 1. Environment Variables
Copy the example files if `.env` files do not exist yet:
```bash
cp .env.example .env
cp backend/.env.example backend/.env
```
- Root `.env` configures the Docker Compose MySQL & phpMyAdmin containers (`DB_SCHEMA`, `DB_USER`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`).
- `backend/.env` configures the Express API (`DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_SCHEMA`, `DB_USER`, `DB_PASSWORD`, `PORT=3001`).
- `frontend/.env` is **optional** (only needed if you change the backend URL from `http://localhost:3001/api` via `VITE_API_BASE_URL`).

### 2. Database (MySQL + phpMyAdmin)
```bash
docker compose up -d
```
- On first startup (when `./data/db` is empty), MySQL automatically runs `database/01_schema.sql` through `database/06_functions.sql`.
- MySQL is exposed at `127.0.0.1:3306`.
- phpMyAdmin is accessible at `http://localhost:8080`.
- To reset and re-seed the database from scratch:
  ```bash
  docker compose down && rm -rf data/db && docker compose up -d
  ```

### 3. Backend (Express API)
```bash
cd backend
npm install
npm run dev
```
Backend runs on `http://localhost:3001`.
- Run the standalone mocked API test suite:
  ```bash
  cd backend
  node test_api.js
  ```

### 4. Frontend (Vite + React)
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:3000`.

### 5. Quick Smoke Tests & Demo Accounts
```bash
curl http://localhost:3001/
curl http://localhost:3001/api/communities
```
- Demo Student + Forum Admin: `khanh.tran@hcmut.edu.vn` / `khanh@2026`
- Demo Community Admin: `ctsv@hcmut.edu.vn` / `ctsv-hcmut`

---

## End-to-End (E2E) Testing with Playwright MCP

This repository includes Playwright MCP server configuration (`.mcp.json` and `.vscode/mcp.json`) for automated desktop web testing with AI agents.

To run end-to-end testing:
1. Ensure Playwright browser is installed:
   ```bash
   npx playwright install chromium
   ```
2. Start the Backend (`npm run dev` on port 3001) and Frontend (`npm run dev` on port 3000).
3. In your AI agent chat (Antigravity, Cursor, VS Code, etc.), ask the agent to test any user journey or component.

See [E2E_TESTING.md](./E2E_TESTING.md) for full instructions, configuration options, and example test prompts.
