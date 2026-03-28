'use client';

import { useEffect } from 'react';

export default function AstroTrader() {
  useEffect(() => {
    window.location.href = '/app.html';
  }, []);

  return (
    <div style={{ minHeight:'100vh', background:'#0a0b12', color:'#c9a84c', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'system-ui' }}>
      <p>Loading Astro Trader...</p>
    </div>
  );
}
