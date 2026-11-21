# StudentForum
Assume that you are in the root folder `ass2_imp_stfo`.

## Set up & Run

### 1. Database
```bash
docker compose up -d
```

### 2. Backend
```bash
cd backend
npm install
npm run dev
```
Backend runs on `http://localhost:3001`.

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:3000`.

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
