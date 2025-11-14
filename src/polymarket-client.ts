import { ClobClient } from '@polymarket/clob-client';
import { ethers } from 'ethers';
import { Config, Trade, OrderRequest } from './types.js';

export class PolymarketClient {
  private client: ClobClient;
  private wallet: ethers.Wallet;
  private config: Config;

  constructor(config: Config) {
    this.config = config;

    // Initialize wallet
    this.wallet = new ethers.Wallet(config.privateKey);

    // Initialize CLOB client
    this.client = new ClobClient(
      config.apiUrl,
      config.chainId,
      this.wallet.privateKey
    );
  }

  /**
   * Fetch recent trades for a specific wallet address using public Data API
   */
  async getRecentTrades(walletAddress: string, limit: number = 50): Promise<Trade[]> {
    const maxRetries = 3;
    let lastError: any;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // Use Polymarket's public Data API to fetch trades
        const url = `https://data-api.polymarket.com/trades?user=${walletAddress}&_limit=${limit}`;

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

        const response = await fetch(url, {
          signal: controller.signal,
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'polymarket-copy-trader/1.0',
          },
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`API returned ${response.status}: ${response.statusText}`);
        }

        const trades = await response.json();

        return (trades || [])
          .map((trade: any) => ({
            id: trade.transactionHash || trade.id,
            market: trade.conditionId,
            asset_id: trade.asset,
            side: trade.side as 'BUY' | 'SELL',
            size: trade.size.toString(),
            price: trade.price.toString(),
            timestamp: typeof trade.timestamp === 'number' ? trade.timestamp * 1000 : Date.now(),
            maker_address: trade.proxyWallet || walletAddress,
            status: 'completed',
          }));
      } catch (error: any) {
        lastError = error;

        if (attempt < maxRetries) {
          const waitTime = attempt * 2000; // Exponential backoff: 2s, 4s, 6s
          console.log(`⚠️  Fetch failed (attempt ${attempt}/${maxRetries}), retrying in ${waitTime/1000}s...`);
          await this.sleep(waitTime);
        }
      }
    }

    // All retries failed
    console.error(`❌ Failed to fetch trades after ${maxRetries} attempts:`, lastError.message);
    return [];
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get market information
   */
  async getMarket(conditionId: string) {
    try {
      return await this.client.getMarket(conditionId);
    } catch (error) {
      console.error(`Error fetching market ${conditionId}:`, error);
      return null;
    }
  }

  /**
   * Execute a copy trade order
   */
  async executeCopyTrade(order: OrderRequest): Promise<boolean> {
    try {
      console.log(`\n🔄 Executing copy trade:`);
      console.log(`   Market: ${order.market}`);
      console.log(`   Side: ${order.side}`);
      console.log(`   Size: ${order.size}`);
      console.log(`   Price: ${order.price}`);

      // Create the order
      const orderArgs = {
        tokenID: order.tokenID,
        price: order.price,
        size: order.size,
        side: order.side,
        feeRateBps: 0, // Fee rate basis points
      };

      const signedOrder = await this.client.createOrder(orderArgs);
      const orderResponse = await this.client.postOrder(signedOrder);

      console.log(`✅ Order placed successfully! Order ID: ${orderResponse.orderID}`);
      return true;
    } catch (error: any) {
      console.error(`❌ Error executing trade:`, error.message || error);
      return false;
    }
  }

  /**
   * Get current balance (optional - may not be supported by all CLOB client versions)
   */
  async getBalance(): Promise<string> {
    try {
      // Try to get balance if the method exists
      if (typeof this.client.getBalance === 'function') {
        const balance = await this.client.getBalance();
        return balance;
      }
      return 'N/A';
    } catch (error) {
      // Silently fail - balance check is optional
      return 'N/A';
    }
  }

  /**
   * Get wallet address
   */
  getAddress(): string {
    return this.wallet.address;
  }
}
