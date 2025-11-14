# Polymarket Copy Trading Bot

A TypeScript-based bot that monitors a specific Polymarket user's trading activity and automatically copies their trades to your wallet.

## Features

- Real-time monitoring of target wallet trades
- Automatic copy trading with configurable parameters
- Position sizing controls (min/max limits)
- Percentage-based copy amounts
- Safe error handling and graceful shutdown

## Prerequisites

- Node.js 18+ installed
- A Polygon wallet with USDC for trading
- Private key for your trading wallet (Ethereum/Polygon format)
- Target wallet's **Polygon address** to monitor (see below)

## Finding the Polygon Wallet Address

**Important:** Polymarket operates on the Polygon blockchain. Even if a user deposits using Solana, their trades happen on Polygon.

To find a user's Polygon wallet address:
1. Visit their Polymarket profile: `https://polymarket.com/profile/[username]`
2. Look for their wallet address (starts with `0x`)
3. Alternatively, check any of their trade history on Polygonscan

If you only have a Solana address, you need to find the associated Polygon address the user trades with on Polymarket.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

3. Edit `.env` with your configuration:
```env
# Your wallet private key (keep this secret!)
PRIVATE_KEY=0x...

# The wallet address you want to copy trade
TARGET_WALLET_ADDRESS=0x...

# Trading parameters
COPY_PERCENTAGE=100          # Copy 100% of target's trade size
MIN_ORDER_SIZE_USD=10       # Minimum order size in USD
MAX_ORDER_SIZE_USD=1000     # Maximum order size in USD

# How often to check for new trades (in seconds)
POLL_INTERVAL_SECONDS=10
```

## Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `PRIVATE_KEY` | Your wallet's private key | Required |
| `TARGET_WALLET_ADDRESS` | Address to monitor | Required |
| `POLYMARKET_API_URL` | Polymarket CLOB API URL | `https://clob.polymarket.com` |
| `POLYMARKET_CHAIN_ID` | Blockchain chain ID | `137` (Polygon) |
| `COPY_PERCENTAGE` | % of target trade size to copy | `100` |
| `MIN_ORDER_SIZE_USD` | Minimum order size | `10` |
| `MAX_ORDER_SIZE_USD` | Maximum order size | `1000` |
| `POLL_INTERVAL_SECONDS` | Polling frequency | `10` |

## Usage

### Development mode (with hot reload):
```bash
npm run dev
```

### Build and run production:
```bash
npm run build
npm start
```

### Watch mode:
```bash
npm run watch
```

## How It Works

1. **Initialization**: The bot connects to Polymarket and loads historical trades from the target wallet
2. **Monitoring**: Every `POLL_INTERVAL_SECONDS`, it checks for new trades
3. **Copy Trading**: When a new trade is detected:
   - Calculates copy size based on `COPY_PERCENTAGE`
   - Applies `MIN_ORDER_SIZE_USD` and `MAX_ORDER_SIZE_USD` limits
   - Executes the same trade (BUY/SELL) at the same price
4. **Logging**: All activities are logged to console

## Safety Features

- Duplicate trade detection (won't copy the same trade twice)
- Min/max order size limits
- Graceful shutdown on SIGINT/SIGTERM
- Error handling for API failures

## Example Output

```
🚀 Starting Polymarket Copy Trading Bot
   Your wallet: 0xYourAddress...
   Target wallet: 0xTargetAddress...
   Copy percentage: 100%
   Poll interval: 10s
   Min order size: $10
   Max order size: $1000
   Current balance: 500.00 USDC

📊 Fetching initial trade history...
   Loaded 45 historical trades

..........

🆕 Found 1 new trade(s)!

📝 New trade detected:
   Trade ID: abc123...
   Market: 0x123...
   Side: BUY
   Size: 50
   Price: 0.65
   Time: 11/14/2024, 2:30:15 PM

🔄 Executing copy trade:
   Market: 0x123...
   Side: BUY
   Size: 50
   Price: 0.65

✅ Order placed successfully! Order ID: xyz789...
✨ Successfully copied trade!
```

## Important Notes

- **Security**: Never commit your `.env` file or share your private key
- **Risk**: Copy trading involves financial risk. Test with small amounts first
- **API Rate Limits**: The bot respects Polymarket's API rate limits
- **Gas Fees**: Each trade incurs Polygon network gas fees (usually very low)
- **Liquidity**: Ensure sufficient USDC balance in your wallet

## Troubleshooting

**Error: PRIVATE_KEY is required**
- Ensure `.env` file exists and contains your private key

**Error: Insufficient balance**
- Add more USDC to your wallet

**Trades not being copied**
- Check that target wallet is actively trading
- Verify `MIN_ORDER_SIZE_USD` isn't filtering out trades
- Ensure your wallet has sufficient balance

## License

ISC
