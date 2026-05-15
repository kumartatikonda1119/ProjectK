import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  generateAccessToken,
  getLoginUrl,
  getProfileDetails,
  placeOrder,
} from "./trade.ts";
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
const transport = new StdioServerTransport();

await server.connect(transport);
