/**
 * Helper script to find a Polymarket user's Polygon wallet address
 * Usage: tsx scripts/find-wallet.ts <username_or_address>
 */

async function findWallet(input: string) {
  console.log(`\n🔍 Looking up Polymarket user: ${input}\n`);

  try {
    // If input looks like a Polygon address, verify it has trades
    if (input.match(/^0x[0-9a-fA-F]{40}$/)) {
      console.log('Input is already a Polygon address. Checking for trades...\n');
      const tradesUrl = `https://data-api.polymarket.com/trades?user=${input}&_limit=5`;
      const response = await fetch(tradesUrl);

      if (!response.ok) {
        console.log(`❌ Error checking trades: ${response.status} ${response.statusText}`);
        return;
      }

      const trades = await response.json();

      if (trades && trades.length > 0) {
        console.log(`✅ Found ${trades.length} recent trades for this address`);
        console.log(`\nPolygon Address: ${input}`);
        console.log(`\nMost recent trade:`);
        console.log(`  Market: ${trades[0].market}`);
        console.log(`  Side: ${trades[0].side}`);
        console.log(`  Size: ${trades[0].size}`);
        console.log(`  Price: ${trades[0].price}`);
        console.log(`  Time: ${new Date(trades[0].timestamp).toLocaleString()}`);
      } else {
        console.log(`⚠️  No trades found for this address`);
        console.log(`This might not be an active Polymarket trading address.`);
      }
      return;
    }

    // Try to look up user profile by username
    console.log('Attempting to find user profile...');
    console.log('\nNote: To find a user\'s wallet address:');
    console.log('1. Visit: https://polymarket.com/profile/' + input);
    console.log('2. Look for their wallet address (starts with 0x)');
    console.log('3. Check their trading history for the Polygon address\n');

  } catch (error: any) {
    console.error('❌ Error:', error.message);
  }
}

// Get input from command line
const input = process.argv[2];

if (!input) {
  console.log('\n❌ Usage: tsx scripts/find-wallet.ts <username_or_polygon_address>');
  console.log('\nExamples:');
  console.log('  tsx scripts/find-wallet.ts 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb');
  console.log('  tsx scripts/find-wallet.ts username\n');
  process.exit(1);
}

findWallet(input);
