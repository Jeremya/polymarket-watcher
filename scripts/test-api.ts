/**
 * Test script to verify API connectivity
 */

const testWallet = process.argv[2] || '0x7a6192ea6815d3177e978dd3f8c38be5f575af24';

console.log('Testing Polymarket API connection...\n');
console.log(`Target wallet: ${testWallet}\n`);

async function testAPI() {
  try {
    const url = `https://data-api.polymarket.com/trades?user=${testWallet}&_limit=5`;
    console.log(`Fetching: ${url}\n`);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      console.log('Request timed out after 30 seconds');
      controller.abort();
    }, 30000);

    const startTime = Date.now();

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'polymarket-copy-trader/1.0',
      },
    });

    clearTimeout(timeoutId);

    const duration = Date.now() - startTime;
    console.log(`✅ Response received in ${duration}ms`);
    console.log(`   Status: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      console.log(`❌ Error: ${response.status} ${response.statusText}`);
      return;
    }

    const trades = await response.json();
    console.log(`   Found ${trades.length} trades\n`);

    if (trades.length > 0) {
      console.log('Most recent trade:');
      const trade = trades[0];
      console.log(`  Title: ${trade.title}`);
      console.log(`  Side: ${trade.side}`);
      console.log(`  Size: ${trade.size}`);
      console.log(`  Price: ${trade.price}`);
      console.log(`  Time: ${new Date(trade.timestamp * 1000).toLocaleString()}`);
      console.log(`  TX: ${trade.transactionHash}\n`);
    }

    console.log('✅ API test successful!');
  } catch (error: any) {
    console.error('❌ API test failed:');
    console.error(`   Error: ${error.message}`);
    console.error(`   Code: ${error.code || 'N/A'}`);

    if (error.cause) {
      console.error(`   Cause: ${error.cause.message || error.cause}`);
    }
  }
}

testAPI();
