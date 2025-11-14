import dotenv from 'dotenv';
import { Config } from './types.js';

dotenv.config();

export function loadConfig(): Config {
  const privateKey = process.env.PRIVATE_KEY;
  const targetWalletAddress = process.env.TARGET_WALLET_ADDRESS;

  if (!privateKey) {
    throw new Error('PRIVATE_KEY is required in .env file');
  }

  // Validate private key format
  if (!privateKey.match(/^(0x)?[0-9a-fA-F]{64}$/)) {
    throw new Error(
      'PRIVATE_KEY must be a 64-character hexadecimal string (with or without 0x prefix).\n' +
      'Example: 0x1234567890abcdef...\n' +
      'Note: Polymarket uses Ethereum/Polygon wallets, not Solana wallets.'
    );
  }

  if (!targetWalletAddress) {
    throw new Error('TARGET_WALLET_ADDRESS is required in .env file');
  }

  // Validate wallet address format
  if (!targetWalletAddress.match(/^0x[0-9a-fA-F]{40}$/)) {
    throw new Error(
      'TARGET_WALLET_ADDRESS must be a valid Ethereum/Polygon address (0x followed by 40 hex characters).\n' +
      'Example: 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb\n\n' +
      'Note: Polymarket operates on Polygon. If you have a Solana wallet address,\n' +
      'you need to find the associated Polygon wallet address used for trading.\n' +
      'Visit the user\'s Polymarket profile to find their Polygon address.'
    );
  }

  return {
    privateKey,
    targetWalletAddress: targetWalletAddress.toLowerCase(),
    apiUrl: process.env.POLYMARKET_API_URL || 'https://clob.polymarket.com',
    chainId: parseInt(process.env.POLYMARKET_CHAIN_ID || '137'),
    copyPercentage: parseFloat(process.env.COPY_PERCENTAGE || '10'),
    minOrderSizeUSD: parseFloat(process.env.MIN_ORDER_SIZE_USD || '3'),
    maxOrderSizeUSD: parseFloat(process.env.MAX_ORDER_SIZE_USD || '10'),
    pollIntervalSeconds: parseInt(process.env.POLL_INTERVAL_SECONDS || '10'),
  };
}
