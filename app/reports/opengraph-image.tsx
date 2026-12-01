import { ogImage, ogSize } from '@/lib/og';

export const dynamic = 'force-static';
export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'Research reports';

export default function Image() {
  return ogImage('Research reports', 'Liquidation markets on Solana, Sui, L2s and Ethereum');
}
