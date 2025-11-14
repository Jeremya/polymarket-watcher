import { PolymarketClient } from './polymarket-client.js';
import { Config, Trade, OrderRequest } from './types.js';

export class TradeMonitor {
  private client: PolymarketClient;
  private config: Config;
  private seenTradeIds: Set<string> = new Set();
  private isRunning: boolean = false;

  constructor(client: PolymarketClient, config: Config) {
    this.client = client;
    this.config = config;
  }

  /**
   * Start monitoring the target wallet
   */
  async start(): Promise<void> {
    this.isRunning = true;

    console.log(`\n🚀 Starting Polymarket Copy Trading Bot`);
    console.log(`   Your wallet: ${this.client.getAddress()}`);
    console.log(`   Target wallet: ${this.config.targetWalletAddress}`);
    console.log(`   Copy percentage: ${this.config.copyPercentage}%`);
    console.log(`   Poll interval: ${this.config.pollIntervalSeconds}s`);
    console.log(`   Min order size: $${this.config.minOrderSizeUSD}`);
    console.log(`   Max order size: $${this.config.maxOrderSizeUSD}`);

    // Get initial balance (if available)
    const balance = await this.client.getBalance();
    if (balance !== 'N/A') {
      console.log(`   Current balance: ${balance} USDC`);
    }
    console.log('');

    // Initial fetch to populate seen trades
    console.log('📊 Fetching initial trade history...');
    const initialTrades = await this.client.getRecentTrades(
      this.config.targetWalletAddress,
      100
    );

    initialTrades.forEach(trade => this.seenTradeIds.add(trade.id));
    console.log(`   Loaded ${initialTrades.length} historical trades\n`);

    // Start polling loop
    await this.poll();
  }

  /**
   * Stop monitoring
   */
  stop(): void {
    this.isRunning = false;
    console.log('\n🛑 Stopping trade monitor...');
  }

  /**
   * Main polling loop
   */
  private async poll(): Promise<void> {
    while (this.isRunning) {
      try {
        await this.checkForNewTrades();
      } catch (error) {
        console.error('Error in polling loop:', error);
      }

      // Wait for next poll interval
      await this.sleep(this.config.pollIntervalSeconds * 1000);
    }
  }

  /**
   * Check for new trades and execute copy trades
   */
  private async checkForNewTrades(): Promise<void> {
    const trades = await this.client.getRecentTrades(
      this.config.targetWalletAddress,
      50
    );

    // Filter for new trades we haven't seen
    const newTrades = trades.filter(trade => !this.seenTradeIds.has(trade.id));

    if (newTrades.length === 0) {
      process.stdout.write('.');
      return;
    }

    console.log(`\n\n🆕 Found ${newTrades.length} new trade(s)!`);

    // Process new trades (oldest first)
    const sortedNewTrades = newTrades.sort((a, b) => a.timestamp - b.timestamp);

    for (const trade of sortedNewTrades) {
      this.seenTradeIds.add(trade.id);
      await this.processTrade(trade);
    }
  }

  /**
   * Process a single trade and execute copy trade if appropriate
   */
  private async processTrade(trade: Trade): Promise<void> {
    console.log(`\n📝 New trade detected:`);
    console.log(`   Trade ID: ${trade.id}`);
    console.log(`   Market: ${trade.market}`);
    console.log(`   Side: ${trade.side}`);
    console.log(`   Size: ${trade.size}`);
    console.log(`   Price: ${trade.price}`);
    console.log(`   Time: ${new Date(trade.timestamp).toLocaleString()}`);

    // Calculate copy trade size
    const originalSizeUSD = parseFloat(trade.size);
    const copySize = (originalSizeUSD * this.config.copyPercentage) / 100;

    // Apply min/max limits
    if (copySize < this.config.minOrderSizeUSD) {
      console.log(`⏭️  Skipping: size $${copySize.toFixed(2)} below minimum $${this.config.minOrderSizeUSD}`);
      return;
    }

    const finalSize = Math.min(copySize, this.config.maxOrderSizeUSD);

    if (finalSize < copySize) {
      console.log(`⚠️  Size capped at maximum: $${this.config.maxOrderSizeUSD}`);
    }

    // Create and execute the copy order
    const order: OrderRequest = {
      market: trade.market,
      tokenID: trade.asset_id,
      side: trade.side,
      size: finalSize,
      price: parseFloat(trade.price),
    };

    const success = await this.client.executeCopyTrade(order);

    if (success) {
      console.log(`✨ Successfully copied trade!`);
    } else {
      console.log(`⚠️  Failed to copy trade`);
    }
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
