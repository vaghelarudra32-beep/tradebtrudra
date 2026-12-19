# TradeByRudra — Spot & Futures Cryptocurrency Trading Platform

**TradeByRudra** is a production-oriented cryptocurrency exchange terminal built with **Node.js**, **Express.js**, **MongoDB (Mongoose)**, **WebSockets (`ws`)**, **Bootstrap 5**, and **TradingView Lightweight Charts**.

For provider verification, instrument specs, jurisdiction rules, and database schemas, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Supported Assets

TradeByRudra supports **only** these three USD-quoted instruments across Spot and Perpetual Futures (verified dynamically against Kraken):

1. **BTCUSD** (Bitcoin — Kraken Spot `XXBTZUSD`, Futures `PF_XBTUSD`)
2. **ETHUSD** (Ethereum — Kraken Spot `XETHZUSD`, Futures `PF_ETHUSD`)
3. **PAXGUSD** (PAX Gold — Kraken Spot `PAXGUSD`, Futures `PF_PAXGUSD`)

---

## Key Modules

- **Spot Trading (`DEMO` & `LIVE`)**: Market, Limit, and Stop-Loss orders, locked/available balances, average entry cost basis, and realized/unrealized P&L.
- **Futures Trading (`DEMO` & `LIVE`)**: Long & Short positions, Market/Limit/Stop-Loss orders, Isolated & Cross margin, configurable leverage up to Kraken verified limits, Entry/Mark/Liquidation prices, Take Profit & Stop Loss, Close Position, and live funding rates.
- **Real-Time Trading Dashboard**: Live Kraken Spot & Futures prices, TradingView Lightweight Charts (`1m`, `5m`, `15m`, `30m`, `1h`, `4h`, `1d`), live Order Book depth, Recent Trades tape, 24h High/Low/Volume.
- **Wallet System**: Spot Wallet, Futures Wallet, Available/Used Margin/Withdrawable balance, internal Spot <-> Futures transfers, Demo virtual USD deposits, and full transaction ledger. Live withdrawals remain locked until full custodial & legal infrastructure is established.
- **User Account & Security**: Bcrypt password hashing, JWT tracked sessions with revocation, KYC verification submission, RFC 6238 TOTP 2FA, password reset flow, AES-256-GCM encrypted API keys (withdrawal permissions disabled), rate limiting, Helmet security headers, and audit logs.
- **Admin Panel**: User management (suspend/activate), KYC approvals, platform fee configuration, global Live Trading compliance gate, order monitoring, and security audit logs.

---

## Setup & Installation

1. **Prerequisites**:
   - Node.js v18+
   - MongoDB running locally on `127.0.0.1:27017` (or a MongoDB Atlas URI)

2. **Install dependencies**:
   ```bash
   cd "c:\Users\vaghe\OneDrive\Desktop\tradebyrudra"
   npm install
   ```

3. **Configure environment**:
   ```bash
   copy .env.example .env
   ```
   Update `JWT_SECRET`, `API_ENCRYPTION_KEY`, and `MONGODB_URI` in `.env` before production deployment. Keep `ALLOW_LIVE_TRADING=false` until compliance checks are complete.

4. **Start the server**:
   ```bash
   npm start
   ```
   Open `http://localhost:3000`.
   *(Note: The first registered user is assigned the `ADMIN` role so you can immediately access the Admin Panel.)*

5. **Run automated tests**:
   ```bash
   npm test
   ```
