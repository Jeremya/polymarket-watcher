export interface Trade {
  id: string;
  market: string;
  asset_id: string;
  side: 'BUY' | 'SELL';
  size: string;
  price: string;
  timestamp: number;
  maker_address: string;
  status?: string;
}

export interface Market {
  condition_id: string;
  question: string;
  tokens: Token[];
  end_date_iso?: string;
}

export interface Token {
  token_id: string;
  outcome: string;
  price?: string;
}

export interface OrderRequest {
  market: string;
  tokenID: string;
  side: 'BUY' | 'SELL';
  size: number;
  price: number;
}

export interface Config {
  privateKey: string;
  targetWalletAddress: string;
  apiUrl: string;
  chainId: number;
  copyPercentage: number;
  minOrderSizeUSD: number;
  maxOrderSizeUSD: number;
  pollIntervalSeconds: number;
}
