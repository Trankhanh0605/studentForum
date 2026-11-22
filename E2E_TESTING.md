# End-to-End (E2E) Testing with Playwright MCP

This repository is configured with **Playwright MCP** (`@playwright/mcp`), enabling AI agents (in Antigravity, VS Code, Cursor, Windsurf, Claude Code) to autonomously interact with and test the **Student Forum** desktop web application.

---

## 1. Prerequisites for Team Members

Each team member needs:
1. **Node.js** (v20 or higher recommended).
2. **Playwright Chromium browser** installed on their local machine. Run this command once in your terminal:

```bash
npx playwright install chromium
```

---

## 2. Configuration Files

The project includes pre-configured MCP definitions:
- **`.mcp.json`**: Standard MCP configuration used by Antigravity, Cursor, Windsurf, Claude Code, and Cline.
- **`.vscode/mcp.json`**: VS Code MCP configuration.

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": [
        "-y",
        "@playwright/mcp@latest"
      ]
    }
  }
}
```

### Optional Customizations for Desktop Testing

If your team wants to customize browser behavior, you can update `args` in `.mcp.json`:
- **Desktop Viewport Resolution**: e.g., pass `"--viewport-size", "1440x900"` or `"--viewport-size", "1920x1080"` (defaults to desktop 1280x720).
- **Headless Mode** (e.g. for background execution or CI): pass `"--headless"`. By default, Playwright MCP runs headed so you can see the browser window actions in real time.
- **Extended Capabilities** (tracing, video recording, pixel coordinate actions): pass `"--caps", "vision,devtools"`.

---

## 3. Running the Student Forum Stack

Before running E2E tests, start the database, backend, and frontend:

### 1. Database (MySQL + phpMyAdmin)
```bash
# In ass2_imp_stfo/
docker compose up -d
```
- MySQL runs on port `3306` (internal Docker network).
- phpMyAdmin is accessible at `http://localhost:8080`.

### 2. Backend (Express API)
```bash
cd backend
npm run dev
```
- API server runs at `http://localhost:3001`.

### 3. Frontend (Vite + React)
```bash
cd frontend
npm run dev
```
- Web application is available at `http://localhost:3000`.

---

## 4. How to Run E2E Tests with the AI Agent

Once the stack is up, you can ask your AI agent directly in chat to perform end-to-end tests using the Playwright MCP tools:

### Example Prompts for Your Team:

1. **Verify Home Page & Navigation**:
   > *"Using Playwright MCP, navigate to `http://localhost:3000`, verify that the header, navigation links, and main elements render properly on desktop, and take a screenshot."*

2. **Test Post Management Flow**:
   > *"Use Playwright MCP to test the Post Management page at `http://localhost:3000`. Create a new post titled 'Database Assignment 2 Discussion', fill in the content, submit, and verify that the post appears in the list."*

3. **Check Analytics Dashboard**:
   > *"Navigate to the Analytics Dashboard at `http://localhost:3000`, inspect console errors and network requests, and confirm that all analytics charts or metric cards display without failures."*

4. **Verify Desktop Layout & Responsiveness**:
   > *"Resize the browser to 1440x900 and verify the desktop navigation bar and layout on the Student Forum home page. Check for any UI overflow or misaligned elements."*

---

## 5. Key Playwright MCP Tools Available to the Agent

| Tool | Description |
| :--- | :--- |
| `browser_navigate` | Opens a URL (e.g., `http://localhost:3000`) and takes an initial snapshot. |
| `browser_click` | Clicks buttons, links, or forum elements using accessible selectors. |
| `browser_fill_form` | Fills input fields and forms (login, create post, filters). |
| `browser_snapshot` | Captures the semantic accessibility tree to inspect text and elements. |
| `browser_take_screenshot` | Takes a visual screenshot of the current page for review. |
| `browser_console_messages`| Retrieves browser console logs to check for runtime errors. |
| `browser_network_requests`| Inspects outgoing API requests and HTTP status codes (e.g., `/api/posts`). |
| `browser_wait_for` | Waits for elements or text to appear after async actions. |
| `browser_close` | Closes the test browser session when testing is complete. |
