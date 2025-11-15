import { ClobClient } from '@polymarket/clob-client';
import { Wallet } from '@ethersproject/wallet';
import { Config, Trade, OrderRequest } from './types.js';

export class PolymarketClient {
  private client: ClobClient | null = null;
  private wallet: Wallet;
  private isInitialized: Promise<void>;

  constructor(config: Config) {
    // Initialize wallet
    this.wallet = new Wallet(config.privateKey);

    // Initialize CLOB client asynchronously
    this.isInitialized = this.initializeClient(config);
  }

  private async initializeClient(config: Config) {
    try {
      // Create a temporary client to derive API credentials
      const tempClient = new ClobClient(
        config.apiUrl,
        config.chainId,
        this.wallet
      );

      // Get or create API credentials
      const creds = await tempClient.createOrDeriveApiKey();

      // Verify the credentials were created successfully
      if (!creds) {
        throw new Error('Could not create api key');
      }

      // Create the actual client with credentials
      this.client = new ClobClient(
        config.apiUrl,
        config.chainId,
        this.wallet,
        creds
      );

      console.log('✅ CLOB client initialized successfully');
      console.log(`   Ready to execute copy trades\n`);
    } catch (error: any) {
      // Set client to null to indicate failure
      this.client = null;

      console.error('\n⚠️  WARNING: Could not initialize CLOB client');
      console.error(`   Error: ${error.message || 'Unknown error'}\n`);

      // Check if it's an API key creation error
      if (error.message?.includes('Could not create api key') || error.data?.error?.includes('Could not create api key')) {
        console.log('   ❌ Your wallet is not registered with Polymarket yet.\n');
        console.log('   To enable copy trading:');
        console.log('   1. Visit https://polymarket.com');
        console.log(`   2. Connect wallet: ${this.wallet.address}`);
        console.log('   3. Deposit some USDC (minimum $10 recommended)');
        console.log('   4. Make at least one small trade to activate your account');
        console.log('   5. Restart this bot\n');
      }

      console.log('   📊 MONITORING MODE: Will track trades but cannot execute them.\n');
    }
  }

  /**
   * Ensure client is initialized before use
   */
  private async ensureInitialized(): Promise<void> {
    await this.isInitialized;
    if (!this.client) {
      throw new Error('CLOB client is not initialized. Trading is not available.');
    }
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

        const trades = await response.json() as any[];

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
      await this.ensureInitialized();
      return await this.client!.getMarket(conditionId);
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
      await this.ensureInitialized();

      console.log(`\n🔄 Executing copy trade:`);
      console.log(`   Market: ${order.market}`);
      console.log(`   Token ID: ${order.tokenID}`);
      console.log(`   Side: ${order.side}`);
      console.log(`   Size: ${order.size}`);
      console.log(`   Price: ${order.price}`);

      // Create the order - note: clob-client expects specific format
      const orderArgs: any = {
        tokenID: order.tokenID,
        price: order.price,
        size: order.size,
        side: order.side,
        feeRateBps: 0,
      };

      console.log(`\n   Creating signed order...`);
      const signedOrder = await this.client!.createOrder(orderArgs);

      console.log(`   Posting order to CLOB...`);
      const orderResponse = await this.client!.postOrder(signedOrder);

      console.log(`✅ Order placed successfully! Order ID: ${orderResponse.orderID}`);
      return true;
    } catch (error: any) {
      console.error(`\n❌ Error executing trade:`, error.message || error);

      // Log more details about the error
      if (error.response) {
        console.error(`   Response status: ${error.response.status}`);
        console.error(`   Response data:`, error.response.data);
      }
      if (error.code) {
        console.error(`   Error code: ${error.code}`);
      }

      return false;
    }
  }

  /**
   * Get current balance (optional - may not be supported by all CLOB client versions)
   */
  async getBalance(): Promise<string> {
    try {
      await this.ensureInitialized();
      // Try to get balance if the method exists
      if (this.client && typeof (this.client as any).getBalance === 'function') {
        const balance = await (this.client as any).getBalance();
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
