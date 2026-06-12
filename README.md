# 🛡️ ProjectK (Kortex) — MCP Server for Zerodha Kite

<div align="center">
  <img src="logo.png" alt="ProjectK Logo" width="250" />
</div>

ProjectK is an **AI-native Model Context Protocol (MCP) server** integrating Zerodha Kite APIs and Yahoo Finance to enable intelligent trading workflows, portfolio analysis, real-time market insights, and autonomous financial agents via natural language interactions with LLMs like Claude.

```mermaid
graph TD
    A[LLM / Claude Desktop] -->|Natural Language| B(ProjectK MCP Server)
    B -->|Trading & Portfolio| C[Zerodha Kite API]
    B -->|Market Data & Indices| D[Yahoo Finance API]
```

## ✨ Features

- **Authentication Flow**: Handles daily access token generation securely.
- **Trade Execution**: Place market Buy and Sell orders instantly.
- **Portfolio Tracking**: Real-time insights into your holdings, intraday positions, and P&L.
- **Order History**: View past orders and execution history.
- **Market Data & Fundamentals**: Detailed stock fundamentals (P/E, ROE, Market Cap) and live prices.
- **Market Indices & Watchlist**: Track major indices (NIFTY 50, SENSEX), sector performance, and manage a local watchlist.
- **REST API included**: Comes with a built-in Express server for direct HTTP endpoint testing.

---

## 📂 Project Architecture

The codebase is organized into a clean `src/` hierarchy to separate concerns:

```text
ProjectK/
├── src/
│   ├── api/
│   │   └── server.ts       # Express REST API
│   ├── mcp/
│   │   └── index.ts        # Claude MCP Server
│   └── services/
│       └── trade.ts        # Kite & Yahoo Finance logic
├── package.json
├── README.md
└── token.json / watchlist.json
```

---

## 🛠️ Prerequisites

- **Node.js**: v20 or higher
- **Zerodha Kite Connect App**: API Key and API Secret (A standard "Personal App" is sufficient).

---

## 🚀 Quick Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment**
   First, you need to get your Kite API credentials:
   - Go to the [Zerodha Kite Connect Developer Console](https://developers.kite.trade/)
   - Create an account or log in
   - Create a new App (A standard "Personal App" is sufficient)
   - Copy your **API Key** and **API Secret**

   Create a local `.env` file based on the example:
   ```bash
   cp .env.example .env
   ```
   *(On Windows use `copy .env.example .env`)*

   Add your Kite credentials to `.env`:
   ```env
   KITE_API_KEY=your_api_key
   KITE_API_SECRET=your_api_secret
   ```

---

## 🔌 Connecting to Claude Desktop

To let Claude interact with your trading account, add ProjectK to your Claude Desktop MCP configuration.

1. Install [Claude Desktop](https://claude.com/download).
2. Open Claude Settings -> Developer -> **Edit Config**.
3. Add the following entry to the JSON file:

```json
{
  "mcpServers": {
    "projectk": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": [
        "C:\\TheFullStack\\ProjectK\\node_modules\\tsx\\dist\\cli.mjs",
        "C:\\TheFullStack\\ProjectK\\src\\mcp\\index.ts"
      ]
    }
  }
}
```
*(Note: Adjust the file paths to match your local installation directories).*

---

## 🔑 Login flow (daily)

**Important**: Zerodha access tokens expire daily. If you authenticate today, you will need to log in again tomorrow to fetch fresh data. Use the MCP tools to refresh them:

1. Ask your MCP client (Claude) to call the `Get-login-url` tool.
2. Open the provided URL in your browser and log in to Zerodha.
3. You will be redirected to a URL containing a `request_token`. Copy this value from the address bar.
4. Ask Claude to call `Generate-access-token` with that token.
5. You're set for the day! Ask Claude to call `Get-profile-details` to verify the active session.

---

## 🧰 Available MCP Tools

ProjectK equips the LLM with the following tools:

| Tool Name | Description |
| :--- | :--- |
| `Get-login-url` | Retrieves the Zerodha login URL for daily auth. |
| `Generate-access-token` | Exchanges a `request_token` for a daily access token. |
| `Get-profile-details` | Fetches the logged-in user's profile and account details. |
| `Buy-a-stock` | Places a market BUY order. Requires `stock` and `qty`. |
| `Sell-a-stock` | Places a market SELL order. Requires `stock` and `qty`. |
| `Get-stock-details` | Fetches live market data and deep fundamentals (P/E, ROE, etc.) for a specific stock. |
| `Get-portfolio` | Summarizes current holdings, intraday positions, and net Realized/Unrealized P&L. |
| `Get-orders` | Fetches the user's current day orders and executed trades from Zerodha. |
| `Manage-watchlist` | Adds or removes a stock symbol from your local watchlist. |
| `View-watchlist` | Fetches live prices and daily changes for all stocks in your watchlist. |
| `Get-market-indices` | Fetches live data for NIFTY 50, SENSEX, Bank NIFTY, and calculates portfolio alpha. |

---

## 🌐 Local REST API (Test Server)

ProjectK includes an Express server for testing the endpoints manually without Claude.

1. **Start the dev server:**
   ```bash
   npm run dev
   ```
2. **Authenticate (Required Daily):**
   Just like the MCP client, the local server requires a fresh daily session.
   - Open `http://localhost:3000/login-url` in your browser.
   - Log in to Zerodha and copy the `request_token` from the redirect URL.
   - Exchange it for an access token via a POST request:
     ```bash
     curl -X POST http://localhost:3000/access-token -H "Content-Type: application/json" -d "{\"requestToken\":\"YOUR_REQUEST_TOKEN\"}"
     ```
3. **Access Endpoints:**
   Once authenticated, you can query data at `http://localhost:3000`:
   - `GET /profile`
   - `GET /portfolio`
   - `GET /orders`
   - `GET /watchlist`
   - `GET /market-indices`
   - `GET /stock-details/:symbol`

---

## 🔒 Security Best Practices

- **Never commit `.env` or `token.json`** to public repositories.
- `token.json` is generated locally in the root directory (overridable via `KITE_TOKEN_FILE`).
- Rotate your Kite API keys immediately if they are accidentally exposed.
- Be explicitly cautious when asking the LLM to use the `Buy-a-stock` or `Sell-a-stock` tools.

---

<div align="center">
  <br>
  <br>
  <b>Made with passion and love 🤍</b><br>
  by <b>Kumar Tatikonda</b><br>
  <a href="mailto:kumartatikonda1119@gmail.com">kumartatikonda1119@gmail.com</a>
  <br>
  <br>
  <i>"Building intelligence into the markets."</i>
</div>