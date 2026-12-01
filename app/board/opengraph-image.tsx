import { ogImage, ogSize } from '@/lib/og';

export const dynamic = 'force-static';
export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'Protocol board';

export default function Image() {
  return ogImage('Protocol board', '267 liquidation and keeper rows by chain and status');
}
