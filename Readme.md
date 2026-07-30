# DeFi Backend - Uniswap V3 Liquidity Position Management

A Node.js/TypeScript REST API for managing Uniswap V3 liquidity positions on Ethereum Sepolia testnet.

## ✨ Features

- ✅ **Token Balance Queries**: Check ERC-20 balances (WETH, USDC, DAI, LINK)
- ✅ **Position Management**: List, view, create, and close Uniswap V3 NFT positions
- ✅ **Pool Analytics**: Query current pool prices and ticks
- ✅ **Multi-Network**: Support for Sepolia testnet and Ethereum mainnet
- ✅ **Type-Safe**: Full TypeScript implementation with strict typing
- ✅ **Well-Tested**: 32 tests with 100% coverage on critical business logic

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ (tested on v22.14.0)
- npm 9+

### Installation

```
# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your settings

# Run development server
npm run dev
```

Server starts at `http://localhost:8080`

### Environment Variables

```
PORT=8080
SEPOLIA_RPC_URL=https://rpc.ankr.com/eth_sepolia
MAINNET_RPC_URL=https://ethereum-rpc.publicnode.com
```

## 📚 API Endpoints

### Health Check
```
GET /
```

### Token Balances
```
GET /v1/balance/tokens?blockchain=sepolia&walletAddress=0x...
```

### List NFT Positions
```
GET /v1/uniswap/nfts/{blockchain}/{address}
```

### Get Position Details
```
GET /v1/uniswap/positions/{blockchain}/{address}
```

### Get Pool Info (Helper)
```
GET /v1/uniswap/pool-info?blockchain=sepolia&token0=0x...&token1=0x...&feeTier=10000
```

### Create Position
```
POST /v1/uniswap/positions
Content-Type: application/json

{
  "blockchain": "sepolia",
  "walletAddress": "0x...",
  "privateKey": "...",
  "token0": "0x...",
  "token1": "0x...",
  "feeTier": 10000,
  "minPrice": 0.0001,
  "maxPrice": 1.0,
  "amountToken0": "1.0",
  "amountToken1": "0.005"
}
```

### Close Position
```
DELETE /v1/uniswap/positions/{nftId}?blockchain=sepolia&walletAddress=0x...&privateKey=...
```

## 🧪 Testing

This project uses **Jest** for testing with a mix of unit, service, and light integration tests.

### Running Tests
```
npm test # Run all tests
npm run test:watch # Watch mode
npm run test:coverage # With coverage report
```


### What Is Covered

- **Unit tests** for:
  - Uniswap V3 tick math (price ↔ tick, tick spacing, tick range validation)
  - Input validation (Ethereum addresses, blockchain parameter, positive amounts)
  - Network configuration (RPC URLs, contract addresses, token decimals)
  - Timeout helper (`withTimeout`)

- **Service tests** for:
  - Token balance aggregation (`TokenService`) using mocked web3 calls (including different decimals).
  - Uniswap position lifecycle (`UniswapService`): listing positions, creating, and closing, with mocked NonfungiblePositionManager contracts and mocked pool info.

- **Integration tests** for:
  - `/v1/balance/tokens` and `/v1/uniswap/*` endpoints using Supertest against `http://localhost:8080`.
  - A couple of heavier tests that hit live Sepolia RPC are present but marked as `skip` by default to keep the default test run deterministic.

> Note: Jest’s coverage report shows 0% for controllers because controller logic is exercised via HTTP calls to the running server (black-box), rather than by importing the controller modules directly in the test runner.

## 🏗️ Architecture
```
src/
├── config/           # Network & contract configurations
├── controllers/      # HTTP request handlers
├── services/         # Business logic layer
├── utils/            # Helper functions (tick math, validation)
├── types/            # TypeScript type definitions
└── index.ts          # Express app entry point
```

### Technology Stack
- **Runtime**: Node.js 22
- **Language**: TypeScript 5.3
- **Framework**: Express 4.18
- **Blockchain**: ethers.js 6.9
- **Testing**: Jest with ts-jest

## 📖 Documentation

- [CONSIDERATIONS.md](./CONSIDERATIONS.md) - Design decisions, trade-offs, challenges
- [RUN_INSTRUCTIONS.md](./RUN_INSTRUCTIONS.md) - Detailed setup and testing guide
- [DeFi-Backend-API.postman_collection.json](./DeFi-Backend-API.postman_collection.json) - Postman collection

## 🎯 Key Implementation Details

### Direct Contract Interaction
- Uses ethers.js to communicate directly with Uniswap V3 smart contracts
- No dependency on Uniswap subgraph (enables both read and write operations)
- Real-time data from blockchain via RPC providers

### Tick Math
- Implements Uniswap V3 tick formula: `price = 1.0001^tick`
- Validates tick spacing for different fee tiers (10, 60, 200)
- Handles tick bounds (-887272 to 887272)

### Token Handling
- Dynamically queries decimals from token contracts
- Proper unit conversion using ethers' `parseUnits` and `formatUnits`
- Supports tokens with different decimal places (USDC: 6, WETH: 18)

## 🔐 Security Notes

**⚠️ This is a testnet implementation. Do NOT use in production without:**
- Removing private key acceptance via API
- Implementing proper authentication/authorization
- Adding rate limiting
- Using dedicated RPC nodes
- Comprehensive input sanitization

## 🚧 Known Limitations

- Event parsing returns placeholder data (tokenId shows as "pending")
- No database caching (queries blockchain every time)
- No transaction retry logic
- Fixed slippage tolerance (amount0Min/amount1Min = 0)

## 📦 Building for Production

```
npm run build
npm start
```