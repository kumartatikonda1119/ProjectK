/// <reference types="node" />
import dotenv from "dotenv";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createInterface } from "node:readline/promises";
import { KiteConnect } from "kiteconnect";
dotenv.config();

// Load env values lazily to avoid throwing at module import time.
function getEnv(name: string): string | undefined {
  return process.env[name];
}

const apiKey = getEnv("KITE_API_KEY");
const apiSecret = getEnv("KITE_API_SECRET");

const kc = new KiteConnect({ api_key: apiKey || "" });

// Use a safe token path (project directory or user home) to avoid writing to system folders.
const TOKEN_FILE =
  process.env.KITE_TOKEN_FILE || path.join(process.cwd(), "token.json");

try {
  if (fs.existsSync(TOKEN_FILE)) {
    const data = JSON.parse(fs.readFileSync(TOKEN_FILE, "utf-8"));
    if (data?.access_token) kc.setAccessToken(data.access_token);
    console.error("✅ Access token loaded from", TOKEN_FILE);
  }
} catch (e) {
  console.error("Failed to load token file:", e);
}

export function getLoginUrl() {
  return kc.getLoginURL();
}

export async function generateAccessToken(requestToken: string) {
  try {
    if (!apiSecret)
      throw new Error("Missing KITE_API_SECRET environment variable");
    const response = await kc.generateSession(requestToken, apiSecret);

    kc.setAccessToken(response.access_token);

    // write token to a safe location
    try {
      fs.writeFileSync(TOKEN_FILE, JSON.stringify(response));
      console.error("✅ Access token generated & saved to", TOKEN_FILE);
    } catch (writeErr) {
      console.error("Failed to save token file:", writeErr);
      // don't crash; caller will see the generated token in response
    }

    return response.access_token;
  } catch (err) {
    console.error("❌ Token generation failed:", err);
    throw err;
  }
}

export async function placeOrder(
  stock: string,
  qty: number,
  transactionType: string,
) {
  try {
    const orderPlaced = await kc.placeOrder("regular", {
      exchange: "NSE",
      tradingsymbol: stock,
      transaction_type: transactionType,
      quantity: qty,
      product: "CNC",
      order_type: "MARKET",
      market_protection: 2,
    } as any);

    return orderPlaced;
  } catch (err) {
    console.error("❌ Order failed:", err);
    throw err;
  }
}

export async function getProfileDetails() {
  try {
    if (!apiKey || !apiSecret)
      throw new Error("Missing KITE_API_KEY or KITE_API_SECRET");
    const details = await kc.getProfile();
    return details;
  } catch (err) {
    console.error("❌ Profile fetch failed:", err);
    throw err;
  }
}

export async function getStockDetails(symbol: string) {
  const upperSymbol = symbol.toUpperCase().trim();
  const yahooSymbol = `${upperSymbol}.NS`;

  try {
    const YahooFinance = (await import("yahoo-finance2")).default;
    const yahooFinance = new YahooFinance();

    // ── 1. Market data via quote() ────────────────────────────────────
    const quote: any = await yahooFinance.quote(yahooSymbol);

    const marketData = {
      lastPrice: quote.regularMarketPrice ?? null,
      open: quote.regularMarketOpen ?? null,
      high: quote.regularMarketDayHigh ?? null,
      low: quote.regularMarketDayLow ?? null,
      previousClose: quote.regularMarketPreviousClose ?? null,
      volume: quote.regularMarketVolume ?? null,
      netChange: quote.regularMarketChange ?? null,
      percentChange: quote.regularMarketChangePercent
        ? Math.round(quote.regularMarketChangePercent * 100) / 100
        : null,
      averageVolume: quote.averageDailyVolume3Month ?? null,
      marketState: quote.marketState ?? null,
    };

    // ── 2. Fundamentals via quoteSummary() ─────────────────────────────
    const result: any = await yahooFinance.quoteSummary(yahooSymbol, {
      modules: [
        "summaryDetail",
        "defaultKeyStatistics",
        "financialData",
      ],
    });

    const summary = result.summaryDetail ?? {};
    const keyStats = result.defaultKeyStatistics ?? {};
    const financials = result.financialData ?? {};

    const fundamentals = {
      marketCap: summary.marketCap ?? null,
      peRatio: {
        trailing: summary.trailingPE ?? null,
        forward: summary.forwardPE ?? keyStats.forwardPE ?? null,
      },
      eps: keyStats.trailingEps ?? null,
      roe: financials.returnOnEquity ?? null,
      dividendYield: summary.dividendYield ?? null,
      debtToEquity: financials.debtToEquity ?? null,
      bookValue: keyStats.bookValue ?? null,
      fiftyTwoWeekHigh: summary.fiftyTwoWeekHigh ?? null,
      fiftyTwoWeekLow: summary.fiftyTwoWeekLow ?? null,
      priceToBook: keyStats.priceToBook ?? null,
    };

    return { symbol: upperSymbol, marketData, fundamentals };
  } catch (err: any) {
    console.error("⚠️ Yahoo Finance failed for", upperSymbol, err);
    throw new Error(
      `Could not fetch data for "${upperSymbol}": ${err.message || err}`,
    );
  }
}

export async function getPortfolioTracker() {
  try {
    const [rawHoldings, rawPositions] = await Promise.all([
      kc.getHoldings(),
      kc.getPositions(),
    ]);

    // Calculate Holdings summary
    let totalInvestmentValue = 0;
    let totalPortfolioValue = 0;
    let totalUnrealizedPnL = 0;

    rawHoldings.forEach((h: any) => {
      totalInvestmentValue += (h.average_price || 0) * (h.quantity || 0);
      totalPortfolioValue += (h.last_price || 0) * (h.quantity || 0);
      totalUnrealizedPnL += h.pnl || 0;
    });

    const holdings = rawHoldings.map((h: any) => {
      const currentValue = (h.last_price || 0) * (h.quantity || 0);
      const allocationPercent =
        totalPortfolioValue > 0
          ? (currentValue / totalPortfolioValue) * 100
          : 0;

      return {
        tradingsymbol: h.tradingsymbol,
        exchange: h.exchange,
        quantity: h.quantity,
        averagePrice: h.average_price,
        lastPrice: h.last_price,
        currentValue: currentValue,
        unrealizedPnL: h.pnl,
        dayChange: h.day_change,
        dayChangePercent: h.day_change_percentage,
        allocationPercent: Math.round(allocationPercent * 100) / 100,
      };
    });

    // Calculate Positions summary (Intraday & Short-term)
    let totalRealizedPnL = 0;
    const positions = (rawPositions.net || []).map((p: any) => {
      totalRealizedPnL += p.realised || 0;
      return {
        tradingsymbol: p.tradingsymbol,
        exchange: p.exchange,
        product: p.product,
        quantity: p.quantity,
        averagePrice: p.average_price,
        lastPrice: p.last_price,
        realizedPnL: p.realised,
        unrealizedPnL: p.unrealised,
      };
    });

    return {
      summary: {
        totalInvestmentValue,
        totalPortfolioValue,
        totalUnrealizedPnL,
        totalRealizedPnL,
        netPnL: totalUnrealizedPnL + totalRealizedPnL,
      },
      holdings,
      positions,
    };
  } catch (err: any) {
    console.error("❌ Portfolio tracker fetch failed:", err);
    throw new Error(`Failed to fetch portfolio: ${err.message || err}`);
  }
}

export async function getOrdersAndTrades() {
  try {
    const [orders, trades] = await Promise.all([
      kc.getOrders(),
      kc.getTrades()
    ]);
    return { orders, trades };
  } catch (err: any) {
    throw new Error(`Failed to fetch orders/trades: ${err.message || err}`);
  }
}

const WATCHLIST_FILE = path.join(process.cwd(), "watchlist.json");

function loadWatchlist(): string[] {
  try {
    if (fs.existsSync(WATCHLIST_FILE)) {
      return JSON.parse(fs.readFileSync(WATCHLIST_FILE, "utf-8"));
    }
  } catch (e) {
    console.error("Failed to load watchlist:", e);
  }
  return [];
}

function saveWatchlist(list: string[]) {
  fs.writeFileSync(WATCHLIST_FILE, JSON.stringify(list, null, 2));
}

export function manageWatchlist(action: "add" | "remove", symbol: string) {
  const upperSymbol = symbol.toUpperCase().trim();
  const list = new Set(loadWatchlist());

  if (action === "add") {
    list.add(upperSymbol);
  } else if (action === "remove") {
    list.delete(upperSymbol);
  }

  const updatedList = Array.from(list);
  saveWatchlist(updatedList);
  return updatedList;
}

export async function getWatchlist() {
  const list = loadWatchlist();
  if (list.length === 0) return { symbols: [], data: [] };

  try {
    const YahooFinance = (await import("yahoo-finance2")).default;
    const yahooFinance = new YahooFinance();

    // suffix with .NS for Indian stocks if not already present
    const yahooSymbols = list.map(s => s.endsWith(".NS") || s.endsWith(".BO") ? s : `${s}.NS`);

    const quotes = await yahooFinance.quote(yahooSymbols);
    const quotesArray = Array.isArray(quotes) ? quotes : [quotes];

    const data = quotesArray.map((q: any) => ({
      symbol: q.symbol.replace(".NS", ""),
      lastPrice: q.regularMarketPrice ?? null,
      dayChange: q.regularMarketChange ?? null,
      dayChangePercent: q.regularMarketChangePercent ? Math.round(q.regularMarketChangePercent * 100) / 100 : null,
      marketState: q.marketState ?? null,
    }));

    return { symbols: list, data };
  } catch (err: any) {
    throw new Error(`Failed to fetch watchlist prices: ${err.message || err}`);
  }
}

export async function getMarketIndices() {
  try {
    const YahooFinance = (await import("yahoo-finance2")).default;
    const yahooFinance = new YahooFinance();

    const indices = [
      { name: "NIFTY 50", symbol: "^NSEI" },
      { name: "SENSEX", symbol: "^BSESN" },
      { name: "NIFTY BANK", symbol: "^NSEBANK" },
      { name: "NIFTY IT", symbol: "^CNXIT" },
      { name: "NIFTY FIN SERVICE", symbol: "^CNXFIN" },
    ];

    const quotes = await yahooFinance.quote(indices.map(i => i.symbol));
    const quotesArray = Array.isArray(quotes) ? quotes : [quotes];

    const data = indices.map(index => {
      const q: any = quotesArray.find((quote: any) => quote.symbol === index.symbol) || {};
      return {
        name: index.name,
        symbol: index.symbol,
        lastPrice: q.regularMarketPrice ?? null,
        dayChange: q.regularMarketChange ?? null,
        dayChangePercent: q.regularMarketChangePercent ? Math.round(q.regularMarketChangePercent * 100) / 100 : null,
      };
    });

    let portfolioAlpha = null;
    try {
      const portfolio = await getPortfolioTracker();
      const nifty = data.find(d => d.symbol === "^NSEI");

      if (portfolio.summary.totalPortfolioValue > 0 && nifty && nifty.dayChangePercent !== null) {
        let totalDayChange = 0;
        let totalPrevClose = 0;
        portfolio.holdings.forEach((h: any) => {
          totalDayChange += (h.dayChange || 0) * (h.quantity || 0);
          totalPrevClose += ((h.lastPrice || 0) - (h.dayChange || 0)) * (h.quantity || 0);
        });

        const portDayChangePercent = totalPrevClose > 0 ? (totalDayChange / totalPrevClose) * 100 : 0;
        const alphaValue = portDayChangePercent - nifty.dayChangePercent;

        portfolioAlpha = {
          portfolioChange: `${portDayChangePercent >= 0 ? '+' : ''}${(Math.round(portDayChangePercent * 100) / 100).toFixed(2)}%`,
          niftyChange: `${nifty.dayChangePercent >= 0 ? '+' : ''}${nifty.dayChangePercent.toFixed(2)}%`,
          alpha: `${alphaValue >= 0 ? '+' : ''}${(Math.round(alphaValue * 100) / 100).toFixed(2)}%`
        };
      }
    } catch (e) {
      // ignore portfolio fetch errors for indices
    }

    const sectors = data.filter(d => !["^NSEI", "^BSESN"].includes(d.symbol))
      .sort((a, b) => (b.dayChangePercent || 0) - (a.dayChangePercent || 0));

    return { indices: data, sectorsRanking: sectors, portfolioAlpha };
  } catch (err: any) {
    throw new Error(`Failed to fetch market indices: ${err.message || err}`);
  }
}

async function runLoginFlow() {
  console.log("👉 Open this URL to login:", getLoginUrl());

  if (!process.stdin.isTTY) {
    console.log("⚠️ No TTY available. Paste the request token and rerun.");
    return;
  }

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const requestToken = (await rl.question("Enter request_token: ")).trim();
    if (!requestToken) {
      console.log("⚠️ request_token is empty. Try again.");
      return;
    }

    await generateAccessToken(requestToken);
    const profile = await getProfileDetails();
    console.log("👤 Profile:", profile);
  } finally {
    rl.close();
  }
}

const isMainModule =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  try {
    const profile = await getProfileDetails();
    console.log("👤 Profile:", profile);
  } catch {
    console.log("⚠️ Not logged in. Start the login flow.");
    await runLoginFlow();
  }
}
