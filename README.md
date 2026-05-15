# ProjectK MCP Server (Zerodha)

ProjectK (Kortex!!) is an MCP server that connects to Zerodha (Kite) to fetch profile details and place orders. It uses a daily access token that is generated from a one-time request token.
It is an AI-native MCP server integrating Zerodha Kite APIs to enable intelligent trading workflows, portfolio analysis, real-time market insights, and autonomous financial agents using natural language interactions.

LLM (Claude)
↓
Project K (MCP Server)
↓
Broker APIs + Analytics + Intelligence

## Prerequisites

- Node.js 20+
- Zerodha Kite Connect API key and secret

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a local .env file:

```bash
copy .env.example .env
```

3. Fill in the values in .env:

```
KITE_API_KEY=your_api_key
KITE_API_SECRET=your_api_secret
```

## Run the MCP server

```bash
npm run start
```

This starts the MCP server using stdio transport.

## Connect to Claude Desktop

1. Install Claude Desktop: https://claude.com/download
2. Log in to your Claude account.
3. Go to Settings.
4. Open the Developer section.
5. Edit the config file (this opens a JSON file).
6. Add your MCP server entry. Example:

```json
"mcpServers": {
	"projectk": {
		"command": "C:\\Program Files\\nodejs\\node.exe",
		"args": [
			"C:\\TheFullStack\\ProjectK\\node_modules\\tsx\\dist\\cli.mjs",
			"C:\\TheFullStack\\ProjectK\\index.ts"
		]
	}
}
```

## Login flow (daily)

Zerodha access tokens expire daily. Use the MCP tools to refresh them:

1. Call `Get-login-url` in your MCP client.
2. Open the URL, login, and copy the `request_token` from the redirect URL.
3. Call `Generate-access-token` with that token.
4. Call `Get-profile-details` to verify the session.

## Tools

- `Get-login-url` - returns the Zerodha login URL
- `Generate-access-token` - exchanges a `request_token` for an access token and saves it to `token.json`
- `Get-profile-details` - returns profile data
- `Buy-a-stock` - places a market buy order
- `Sell-a-stock` - places a market sell order

## token.json location

By default, the token is saved next to trade.ts. You can override this using `KITE_TOKEN_FILE` in .env.

## Set up on another computer

1. Clone the repo
2. Run `npm install`
3. Copy `.env.example` to `.env` and fill in your API keys
4. Run `npm run start`
5. Use the login flow to generate a new access token

## Ideas for extra tools

- `Get-holdings` and `Get-positions` for portfolio insights
- `Get-orders` and `Get-order-status` for tracking execution
- `Get-quote` or `Get-ltp` for live prices before placing orders
- `Cancel-order` and `Modify-order` for safer trade management
- `Get-margins` for risk checks before new orders
- `Health-check` tool that reports token age and API connectivity

## Security notes

- Never commit `.env` or `token.json` to Git.
- Rotate your API keys if they are exposed.
