import { ImageResponse } from 'next/og'

export const alt = 'Vijay Misal — AI Engineer at Loopr AI'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function Image() {
  return new ImageResponse(
    <div style={{
      display: 'flex', flexDirection: 'column', justifyContent: 'center',
      background: '#0a0a0a', color: '#ededed', width: '100%', height: '100%', padding: 100,
    }}>
      <div style={{ display: 'flex', fontSize: 120, fontWeight: 700, letterSpacing: '-0.06em' }}>
        Vijay Misal<span style={{ color: '#65dbaf' }}>.</span>
      </div>
      <div style={{ fontSize: 42, color: '#a0a0a0', marginTop: 20 }}>AI Engineer at Loopr AI · Pune, India</div>
    </div>,
    size,
  )
}
