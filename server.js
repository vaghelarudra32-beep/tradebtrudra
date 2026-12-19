require('dotenv').config();
const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const WebSocket = require('ws');

const { connectDB, getDbStatus, isDbConnected } = require('./src/config/db');
const { marketDataService } = require('./src/services/marketDataService');
const { processLiveMarketTick } = require('./src/services/demoTradingEngine');
const { createRateLimiter } = require('./src/middleware/rateLimit');

const authRoutes = require('./src/routes/authRoutes');
const marketRoutes = require('./src/routes/marketRoutes');
const tradeRoutes = require('./src/routes/tradeRoutes');
const walletRoutes = require('./src/routes/walletRoutes');
const adminRoutes = require('./src/routes/adminRoutes');

function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false // Allow inline scripts/styles for Bootstrap & Lightweight Charts local bundle
    })
  );
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  // Serve vendor assets locally from node_modules
  const nmDir = path.join(__dirname, 'node_modules');
  app.use('/vendor/bootstrap', express.static(path.join(nmDir, 'bootstrap', 'dist')));
  app.use('/vendor/bootstrap-icons', express.static(path.join(nmDir, 'bootstrap-icons', 'font')));
  app.use(
    '/vendor/lightweight-charts',
    express.static(path.join(nmDir, 'lightweight-charts', 'dist'))
  );

  // Serve TradeByRudra frontend
  app.use(express.static(path.join(__dirname, 'public')));

  // Rate limiters
  const authLimiter = createRateLimiter({
    windowMs: 60000,
    maxRequests: 30,
    message: 'Too many authentication attempts. Please wait a minute.'
  });
  const tradeLimiter = createRateLimiter({
    windowMs: 60000,
    maxRequests: 90,
    message: 'Order rate limit exceeded.'
  });

  // Health & compliance status
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      app: 'TradeByRudra',
      database: getDbStatus(),
      marketFeed: marketDataService.getStatus(),
      liveTradingEnvAllowed: process.env.ALLOW_LIVE_TRADING === 'true',
      uptimeSeconds: Math.floor(process.uptime())
    });
  });

  // API Routes
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/market', marketRoutes);
  app.use('/api/trade', tradeLimiter, tradeRoutes);
  app.use('/api/wallet', walletRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api', (req, res) => {
    res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
  });

  app.use((err, req, res, _next) => {
    const statusCode = err.statusCode || (err.name === 'CastError' ? 400 : 500);
    if (statusCode >= 500) {
      console.error('[TradeByRudra Error]', err.message);
    }
    res.status(statusCode).json({
      error: err.message || 'Internal server error',
      code: err.code || 'INTERNAL_ERROR',
      ...(err.compliance ? { compliance: err.compliance } : {})
    });
  });

  return app;
}

function attachWebSocketServer(server) {
  const wss = new WebSocket.Server({ server, path: '/ws' });

  const broadcast = (type, payload) => {
    const frame = JSON.stringify({ type, data: payload });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(frame);
      }
    }
  };

  const onTicker = (ticker) => {
    broadcast('ticker', ticker);
    if (isDbConnected()) {
      processLiveMarketTick(ticker).catch(() => {});
    }
  };
  const onBook = (book) => broadcast('book', book);
  const onTrade = (trade) => broadcast('trade', trade);
  const onStatus = (status) => broadcast('status', status);

  marketDataService.on('ticker', onTicker);
  marketDataService.on('book', onBook);
  marketDataService.on('trade', onTrade);
  marketDataService.on('status', onStatus);

  wss.on('connection', (ws) => {
    ws.send(JSON.stringify({ type: 'status', data: marketDataService.getStatus() }));
    if (Object.keys(marketDataService.tickers).length > 0) {
      ws.send(JSON.stringify({ type: 'tickers_snapshot', data: marketDataService.tickers }));
    }
  });

  wss.on('close', () => {
    marketDataService.off('ticker', onTicker);
    marketDataService.off('book', onBook);
    marketDataService.off('trade', onTrade);
    marketDataService.off('status', onStatus);
  });

  return wss;
}

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3000;
  const app = createApp();
  const server = http.createServer(app);
  const wss = attachWebSocketServer(server);

  connectDB();
  marketDataService.start();

  server.listen(PORT, () => {
    console.log(`TradeByRudra exchange terminal running at http://localhost:${PORT}`);
  });

  const shutdown = () => {
    marketDataService.stop();
    wss.close();
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

module.exports = { createApp, attachWebSocketServer };
