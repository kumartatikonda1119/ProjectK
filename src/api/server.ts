/// <reference types="node" />
import express from "express";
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

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// ── Health check ──────────────────────────────────────────────────────
app.get("/", (_req, res) => {
  res.json({
    status: "ProjectK Test Server Running 🚀",
    endpoints: {
      "GET /login-url": "Get Zerodha login URL",
      "POST /access-token": "Exchange request_token for access token { requestToken }",
      "GET /profile": "Fetch user profile details",
      "GET /portfolio": "Fetch user portfolio holdings and positions",
      "GET /orders": "Fetch order and trade history",
      "GET /watchlist": "Fetch live watchlist prices",
      "POST /watchlist": "Add symbol to watchlist { symbol }",
      "DELETE /watchlist": "Remove symbol from watchlist { symbol }",
      "GET /market-indices": "Fetch live market indices and sector performance",
      "GET /stock-details/:symbol": "Fetch stock market data + fundamentals",
      "POST /buy": "Buy a stock { stock, qty }",
      "POST /sell": "Sell a stock { stock, qty }",
    },
  });
});

// ── Login URL ─────────────────────────────────────────────────────────
app.get("/login-url", (_req, res) => {
  try {
    const url = getLoginUrl();
    res.json({ success: true, loginUrl: url });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || err });
  }
});

// ── Generate Access Token ─────────────────────────────────────────────
app.post("/access-token", async (req, res) => {
  try {
    const { requestToken } = req.body;
    if (!requestToken) {
      res.status(400).json({ success: false, error: "requestToken is required in body" });
      return;
    }
    const token = await generateAccessToken(requestToken);
    res.json({ success: true, accessToken: token });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || err });
  }
});

// ── Profile Details ───────────────────────────────────────────────────
app.get("/profile", async (_req, res) => {
  try {
    const data = await getProfileDetails();
    res.json({ success: true, profile: data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || err });
  }
});

// ── Portfolio ─────────────────────────────────────────────────────────
app.get("/portfolio", async (_req, res) => {
  try {
    const data = await getPortfolioTracker();
    res.json({ success: true, ...data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || err });
  }
});

// ── Orders and Trades ─────────────────────────────────────────────────
app.get("/orders", async (_req, res) => {
  try {
    const data = await getOrdersAndTrades();
    res.json({ success: true, ...data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || err });
  }
});

// ── Watchlist Management ──────────────────────────────────────────────
app.get("/watchlist", async (_req, res) => {
  try {
    const data = await getWatchlist();
    res.json({ success: true, ...data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || err });
  }
});

app.post("/watchlist", (req, res) => {
  try {
    const { symbol } = req.body;
    if (!symbol) return res.status(400).json({ success: false, error: "symbol is required" });
    const list = manageWatchlist("add", symbol);
    res.json({ success: true, watchlist: list });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || err });
  }
});

app.delete("/watchlist", (req, res) => {
  try {
    const { symbol } = req.body;
    if (!symbol) return res.status(400).json({ success: false, error: "symbol is required" });
    const list = manageWatchlist("remove", symbol);
    res.json({ success: true, watchlist: list });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || err });
  }
});

// ── Market Indices ────────────────────────────────────────────────────
app.get("/market-indices", async (_req, res) => {
  try {
    const data = await getMarketIndices();
    res.json({ success: true, ...data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || err });
  }
});

// ── Stock Details ─────────────────────────────────────────────────────
app.get("/stock-details/:symbol", async (req, res) => {
  try {
    const { symbol } = req.params;
    const data = await getStockDetails(symbol);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || err });
  }
});

// ── Buy Stock ─────────────────────────────────────────────────────────
app.post("/buy", async (req, res) => {
  try {
    const { stock, qty } = req.body;
    if (!stock || !qty) {
      res.status(400).json({ success: false, error: "stock and qty are required" });
      return;
    }
    const result = await placeOrder(stock, qty, "BUY");
    res.json({ success: true, order: result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || err });
  }
});

// ── Sell Stock ────────────────────────────────────────────────────────
app.post("/sell", async (req, res) => {
  try {
    const { stock, qty } = req.body;
    if (!stock || !qty) {
      res.status(400).json({ success: false, error: "stock and qty are required" });
      return;
    }
    const result = await placeOrder(stock, qty, "SELL");
    res.json({ success: true, order: result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || err });
  }
});

// ── Start server ──────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 ProjectK Test Server running at http://localhost:${PORT}`);
  console.log(`\nTest endpoints:`);
  console.log(`  GET  http://localhost:${PORT}/profile`);
  console.log(`  GET  http://localhost:${PORT}/portfolio`);
  console.log(`  GET  http://localhost:${PORT}/orders`);
  console.log(`  GET  http://localhost:${PORT}/watchlist`);
  console.log(`  GET  http://localhost:${PORT}/market-indices`);
  console.log(`  GET  http://localhost:${PORT}/stock-details/RELIANCE`);
  console.log(`  GET  http://localhost:${PORT}/login-url`);
  console.log(`\n`);
});
