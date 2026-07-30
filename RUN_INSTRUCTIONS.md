# Running the Project - Node.js/TypeScript Implementation

## Prerequisites
- Node.js 18+ (tested on v22.14.0)
- npm 9+

## Quick Start

### 1. Install Dependencies
```
npm install
```


### 2. Configure Environment
Create `.env` file:
```
PORT=8080
SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com 
MAINNET_RPC_URL=https://ethereum-rpc.publicnode.com
TEST_WALLET_ADDRESS=YOUR_WALLET_ADDRESS
TEST_WALLET_PRIVATE_KEY=YOUR_TEST_WALLET_PRIVATE_KEY
```


### 3. Run Development Server
```
npm run dev

Server starts on `http://localhost:8080`
```
---

## Testing Endpoints

### GET: Token Balances
```
curl "http://localhost:8080/v1/balance/tokens?blockchain=sepolia&walletAddress=YOUR_WALLET_ADDRESS"
```

### GET: List NFT Positions
```
curl "http://localhost:8080/v1/uniswap/nfts/sepolia/YOUR_WALLET_ADDRESS"
```

### GET: Position Details
```
curl "http://localhost:8080/v1/uniswap/positions/sepolia/YOUR_WALLET_ADDRESS"
```

### GET: Pool Info (Helper Endpoint)
```
curl "http://localhost:8080/v1/uniswap/pool-info?blockchain=sepolia&token0=0x779877A7B0D9E8603169DdbD7836e478b4624789&token1=0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14&feeTier=10000"
```
### POST: Create Position
```
curl -X POST "http://localhost:8080/v1/uniswap/positions"
-H "Content-Type: application/json"
-d '{
"blockchain": "sepolia",
"walletAddress": "YOUR_WALLET_ADDRESS",
"privateKey": "YOUR_PRIVATE_KEY",
"token0": "0x779877A7B0D9E8603169DdbD7836e478b4624789",
"token1": "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14",
"feeTier": 10000,
"minPrice": 0.0001,
"maxPrice": 1.0,
"amountToken0": "1.0",
"amountToken1": "0.005"
}'
```

### DELETE: Close Position
```
curl -X DELETE "http://localhost:8080/v1/uniswap/positions/213813?blockchain=sepolia&walletAddress=YOUR_WALLET_ADDRESS&privateKey=YOUR_PRIVATE_KEY"
```

## Project Structure
```
src/
├── config
│   └── blockchain.config.ts
├── controllers
│   ├── balance.controller.test.ts
│   ├── balance.controller.ts
│   ├── uniswap.controller.test.ts
│   └── uniswap.controller.ts
├── index.ts
├── services
│   ├── token.service.test.ts
│   ├── token.service.ts
│   ├── uniswap.service.test.ts
│   ├── uniswap.service.ts
│   └── web3.service.ts
├── types
│   └── index.ts
└── utils
    ├── blockchain.config.test.ts
    ├── tick-math.test.ts
    ├── tick-math.ts
    ├── validation.test.ts
    └── validation.ts
```

## Build for Production
```
npm run build
npm start
```
## Troubleshooting

### Port Already in Use
```
Change port in `.env`: `PORT=8081`
```

### RPC Connection Issues
Try alternative RPC:
```
SEPOLIA_RPC_URL=https://rpc.sepolia.org
```

### Insufficient Test Tokens
```
Get USDC: https://faucet.circle.com/
Get ETH: https://sepoliafaucet.com/
```

---

## Tech Stack
- **Runtime**: Node.js 22
- **Language**: TypeScript 5.3
- **Framework**: Express 4.18
- **Blockchain**: ethers.js 6.9
- **Dev Tool**: tsx (TypeScript runner)