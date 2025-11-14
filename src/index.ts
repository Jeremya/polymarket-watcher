import { loadConfig } from './config.js';
import { PolymarketClient } from './polymarket-client.js';
import { TradeMonitor } from './trade-monitor.js';

async function main() {
  try {
    // Load configuration
    const config = loadConfig();

    // Initialize Polymarket client
    const client = new PolymarketClient(config);

    // Initialize and start trade monitor
    const monitor = new TradeMonitor(client, config);

    // Handle graceful shutdown
    process.on('SIGINT', () => {
      console.log('\n\n📴 Received SIGINT signal...');
      monitor.stop();
      process.exit(0);
    });

    process.on('SIGTERM', () => {
      console.log('\n\n📴 Received SIGTERM signal...');
      monitor.stop();
      process.exit(0);
    });

    // Start monitoring
    await monitor.start();
  } catch (error: any) {
    console.error('\n❌ Fatal error:', error.message);
    process.exit(1);
  }
}

main();
