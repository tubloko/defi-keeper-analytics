import { ogImage, ogSize } from '@/lib/og';

export const dynamic = 'force-static';
export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'Live DeFi liquidations';

export default function Image() {
  return ogImage('Live DeFi liquidations', 'Aave V3, Kamino, marginfi, Jupiter Lend — updated hourly');
}
