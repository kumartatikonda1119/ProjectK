import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  generateAccessToken,
  getLoginUrl,
  getProfileDetails,
  getStockDetails,
  getPortfolioTracker,
  getOrdersAndTrades,
  manageWatchlist,
  getWatchlist,
  getMarketIndices,
  placeOrder,
} from "../services/trade.ts";
const server = new McpServer({
  name: "Demo",
  version: "1.0.0",
});
server.tool(
  "Buy-a-stock",
  "this buys a stock in the zerodha brokerage for the user. this is the real stock so make sure it carefully done ",
  { stock: z.string(), qty: z.number() },
  async ({ stock, qty }: { stock: string; qty: number }) => {
    try {
      await placeOrder(stock, qty, "BUY");
      return {
        content: [{ type: "text", text: "stock has been bought" }],
      };
    } catch (err: any) {
      return {
        content: [{ type: "text", text: `Error: ${err.message || err}` }],
      };
    }
  },
);
server.tool(
  "Sell-a-stock",
  "this sells a stock in the zerodha brokerage for the user. this is the real stock so make sure it carefully done ",
  { stock: z.string(), qty: z.number() },
  async ({ stock, qty }: { stock: string; qty: number }) => {
    try {
      await placeOrder(stock, qty, "SELL");
      return {
        content: [{ type: "text", text: "stock has been sold" }],
      };
    } catch (err: any) {
      return {
        content: [{ type: "text", text: `Error: ${err.message || err}` }],
      };
    }
  },
);
server.tool(
  "Get-profile-details",
  "this help u to get the details of the user from his zerodha brokerage",
  {},
  async () => {
    try {
      const data = await getProfileDetails();
      return {
        content: [{ type: "text", text: JSON.stringify(data) }],
      };
    } catch (err: any) {
      return {
        content: [{ type: "text", text: `Error: ${err.message || err}` }],
      };
    }
  },
);
server.tool(
  "Get-login-url",
  "get the zerodha login url to start the request_token flow",
  {},
  async () => {
    try {
      const url = getLoginUrl();
      return {
        content: [{ type: "text", text: url }],
      };
    } catch (err: any) {
      return {
        content: [{ type: "text", text: `Error: ${err.message || err}` }],
      };
    }
  },
);
server.tool(
  "Generate-access-token",
  "exchange request_token for access token and persist it",
  { requestToken: z.string() },
  async ({ requestToken }: { requestToken: string }) => {
    try {
      const token = await generateAccessToken(requestToken);
      return {
        content: [{ type: "text", text: `access_token saved: ${token}` }],
      };
    } catch (err: any) {
      return {
        content: [{ type: "text", text: `Error: ${err.message || err}` }],
      };
    }
  },
);
server.tool(
  "Get-stock-details",
  "Fetches comprehensive stock details including real-time market data (LTP, OHLC, volume, net change) and fundamental metrics (P/E ratio, EPS, Market Cap, ROE, Dividend Yield, Debt-to-Equity, Book Value, 52-week high/low) for any NSE-listed stock. Use this to analyze a stock before buying or selling.",
  { symbol: z.string().describe("NSE trading symbol, e.g. RELIANCE, INFY, TCS") },
  async ({ symbol }: { symbol: string }) => {
    try {
      const data = await getStockDetails(symbol);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (err: any) {
      return {
        content: [{ type: "text", text: `Error: ${err.message || err}` }],
      };
    }
  },
);
server.tool(
  "Get-portfolio",
  "Fetches the user's current portfolio holdings, positions, and overall P&L summary from Zerodha.",
  {},
  async () => {
    try {
      const data = await getPortfolioTracker();
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (err: any) {
      return {
        content: [{ type: "text", text: `Error: ${err.message || err}` }],
      };
    }
  },
);

server.tool(
  "Get-orders",
  "Fetches the user's current day orders and trades from Zerodha.",
  {},
  async () => {
    try {
      const data = await getOrdersAndTrades();
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (err: any) {
      return {
        content: [{ type: "text", text: `Error: ${err.message || err}` }],
      };
    }
  },
);

server.tool(
  "Manage-watchlist",
  "Adds or removes a stock symbol from the user's watchlist.",
  { action: z.enum(["add", "remove"]), symbol: z.string() },
  async ({ action, symbol }: { action: "add" | "remove"; symbol: string }) => {
    try {
      const list = manageWatchlist(action, symbol);
      return {
        content: [{ type: "text", text: `Success: Watchlist updated. Current list: ${list.join(", ")}` }],
      };
    } catch (err: any) {
      return {
        content: [{ type: "text", text: `Error: ${err.message || err}` }],
      };
    }
  },
);

server.tool(
  "View-watchlist",
  "Fetches the current live prices and daily changes for all stocks in the user's watchlist.",
  {},
  async () => {
    try {
      const data = await getWatchlist();
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (err: any) {
      return {
        content: [{ type: "text", text: `Error: ${err.message || err}` }],
      };
    }
  },
);

server.tool(
  "Get-market-indices",
  "Fetches live data for major Indian market indices (NIFTY 50, SENSEX, Bank NIFTY, IT, Finance) and calculates portfolio alpha vs NIFTY.",
  {},
  async () => {
    try {
      const data = await getMarketIndices();
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (err: any) {
      return {
        content: [{ type: "text", text: `Error: ${err.message || err}` }],
      };
    }
  },
);

const transport = new StdioServerTransport();

await server.connect(transport);
