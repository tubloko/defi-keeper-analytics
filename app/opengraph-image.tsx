import { ogImage, ogSize } from '@/lib/og';

export const dynamic = 'force-static';
export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'DeFi liquidation analytics';

export default function Image() {
  return ogImage('DeFi liquidation analytics', 'Who wins liquidations, market sizes, live data');
}
