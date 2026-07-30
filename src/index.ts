import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { getTokenBalances } from './controllers/balance.controller.js';
import {
  getNfts,
  getPositions,
  createPosition,
  closePosition,
  getPoolInfo
} from './controllers/uniswap.controller.js';

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'DeFi Backend API' });
});

// Balance routes
app.get('/v1/balance/tokens', getTokenBalances);

// Uniswap routes
app.get('/v1/uniswap/nfts/:blockchain/:address', getNfts);
app.get('/v1/uniswap/positions/:blockchain/:address', getPositions);
app.get('/v1/uniswap/pool-info', getPoolInfo); 
app.post('/v1/uniswap/positions', createPosition);
app.delete('/v1/uniswap/positions/:nftId', closePosition);

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

export default app;
