/// <reference types="node" />
import dotenv from "dotenv";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createInterface } from "node:readline/promises";
import { KiteConnect } from "kiteconnect";
dotenv.config();

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}. Set it in the .env file.`);
  }
  return value;
}

const apiKey = requireEnv("KITE_API_KEY");
const apiSecret = requireEnv("KITE_API_SECRET");

const kc = new KiteConnect({ api_key: apiKey });

const TOKEN_FILE =
  process.env.KITE_TOKEN_FILE ||
  path.join(path.dirname(fileURLToPath(import.meta.url)), "token.json");

if (fs.existsSync(TOKEN_FILE)) {
  const data = JSON.parse(fs.readFileSync(TOKEN_FILE, "utf-8"));
  kc.setAccessToken(data.access_token);
  console.error("✅ Access token loaded");
}

export function getLoginUrl() {
  return kc.getLoginURL();
}

export async function generateAccessToken(requestToken: string) {
  try {
    const response = await kc.generateSession(requestToken, apiSecret);

    kc.setAccessToken(response.access_token);

    fs.writeFileSync(TOKEN_FILE, JSON.stringify(response));

    console.error("✅ Access token generated & saved");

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
    const details = await kc.getProfile();
    return details;
  } catch (err) {
    console.error("❌ Profile fetch failed:", err);
    throw err;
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
