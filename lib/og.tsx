import { ImageResponse } from 'next/og';
import { SITE } from './site';

export const ogSize = { width: 1200, height: 630 };

export function ogImage(title: string, subtitle: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: 'linear-gradient(135deg, #0e1116 0%, #13302a 100%)',
          color: '#e7e9ee',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 30, color: '#43c59e' }}>
          <div style={{ width: 52, height: 52, borderRadius: 10, background: '#43c59e', color: '#0e1116', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
            K
          </div>
          {SITE.name}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1 }}>{title}</div>
          <div style={{ fontSize: 30, marginTop: 24, color: '#9aa3b2' }}>{subtitle}</div>
        </div>
        <div style={{ fontSize: 24, color: '#9aa3b2' }}>Market-wide figures · Krok Labs</div>
      </div>
    ),
    ogSize,
  );
}
