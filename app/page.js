'use client';

// app/page.js
// Placeholder page — confirms Swiss Ephemeris API is working.
// The full trading calendar UI will be migrated from the HTML version.

import { useState, useEffect } from 'react';

const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const SIGN_SYMBOLS = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
const PLANET_GLYPHS = {Sun:'☉',Moon:'☽',Mercury:'☿',Venus:'♀',Mars:'♂',Jupiter:'♃',Saturn:'♄',Uranus:'♅',Neptune:'♆',Pluto:'♇'};

async function apiCall(action, params) {
  const res = await fetch('/api/ephemeris', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, params }),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export default function AstroTrader() {
  const [positions, setPositions] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const now = new Date();
    apiCall('positions', {
      year: now.getFullYear(), month: now.getMonth() + 1,
      day: now.getDate(), hour: 12
    })
      .then(data => setPositions(data.positions))
      .catch(err => setError(err.message));
  }, []);

  return (
    <div style={{ minHeight:'100vh', background:'#0a0b12', color:'#d4d0c8', fontFamily:'system-ui', display:'flex', alignItems:'center', justifyContent:'center', textAlign:'center', padding:'2rem' }}>
      <div>
        <h1 style={{ color:'#c9a84c', fontSize:'2.5rem', marginBottom:'1rem' }}>☿ Astro Trader ☿</h1>
        <p style={{ color:'#7a7668', marginBottom:'2rem' }}>Powered by Swiss Ephemeris · Next.js · Vercel</p>
        {error && <p style={{ color:'#d4722a' }}>API: {error}</p>}
        {positions && (
          <div style={{ textAlign:'left', maxWidth:400, margin:'0 auto' }}>
            <p style={{ color:'#5a9e6f', marginBottom:'1rem' }}>✓ Swiss Ephemeris connected</p>
            {Object.entries(positions).map(([name, p]) => (
              <div key={name} style={{ display:'flex', gap:12, padding:'6px 0', borderBottom:'1px solid rgba(201,168,76,0.1)' }}>
                <span>{PLANET_GLYPHS[name]}</span>
                <span style={{ color:'#c9a84c', minWidth:80 }}>{name}</span>
                <span>{SIGN_SYMBOLS[p.sign]} {SIGNS[p.sign]} {p.degInSign.toFixed(1)}°</span>
                {p.retrograde && <span style={{ color:'#d4722a' }}>℞</span>}
              </div>
            ))}
          </div>
        )}
        {!positions && !error && <p style={{ color:'#7a7668' }}>Loading Swiss Ephemeris...</p>}
      </div>
    </div>
  );
}
