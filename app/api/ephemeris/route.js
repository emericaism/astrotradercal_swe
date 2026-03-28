// app/api/ephemeris/route.js
// API endpoint for Swiss Ephemeris calculations
// Runs server-side on Vercel (Node.js runtime)

import { NextResponse } from 'next/server';

// Dynamic import for native module
let ephemeris;
async function getEphemeris() {
  if (!ephemeris) {
    ephemeris = require('../../../lib/ephemeris');
  }
  return ephemeris;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { action, params } = body;
    const eph = await getEphemeris();

    switch (action) {
      case 'natal': {
        // Calculate natal chart
        const { year, month, day, hour, minute, latitude, longitude } = params;
        const chart = eph.calculateNatalChart(year, month, day, hour, minute, latitude, longitude);

        // Format positions for the frontend
        const positions = {};
        for (const [name, data] of Object.entries(chart.positions)) {
          positions[name] = {
            lon: data.lon,
            lat: data.lat,
            speed: data.speed,
            sign: eph.getSignIndex(data.lon),
            degInSign: eph.getDegreeInSign(data.lon),
            retrograde: eph.isRetrograde(data.speed),
          };
        }

        return NextResponse.json({
          jd: chart.jd,
          positions,
          houses: chart.houses,
        });
      }

      case 'transits': {
        // Calculate transits for a date range
        const { startYear, startMonth, startDay, days, natalPositions, natalHouses } = params;
        const results = [];

        for (let i = 0; i < days; i++) {
          const date = new Date(startYear, startMonth - 1, startDay + i, 12);
          const y = date.getFullYear();
          const m = date.getMonth() + 1;
          const d = date.getDate();

          const transit = eph.calculateTransits(y, m, d, 12);

          // Format transit positions
          const transitPositions = {};
          for (const [name, data] of Object.entries(transit.positions)) {
            transitPositions[name] = {
              lon: data.lon,
              speed: data.speed,
              sign: eph.getSignIndex(data.lon),
              degInSign: eph.getDegreeInSign(data.lon),
              retrograde: eph.isRetrograde(data.speed),
            };
          }

          // Score the day if natal data provided
          let score = null;
          if (natalPositions && natalHouses) {
            // Reconstruct natal positions in the format scoreTradingDay expects
            const natalPosFormatted = {};
            for (const [name, data] of Object.entries(natalPositions)) {
              natalPosFormatted[name] = { lon: data.lon, speed: data.speed || 0 };
            }

            score = eph.scoreTradingDay(transit.positions, natalPosFormatted, natalHouses);
          }

          results.push({
            date: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
            year: y,
            month: m,
            day: d,
            positions: transitPositions,
            score,
          });
        }

        return NextResponse.json({ days: results });
      }

      case 'positions': {
        // Simple: get positions for a single date
        const { year, month, day, hour } = params;
        const transit = eph.calculateTransits(year, month, day, hour || 12);

        const positions = {};
        for (const [name, data] of Object.entries(transit.positions)) {
          positions[name] = {
            lon: data.lon,
            lat: data.lat,
            speed: data.speed,
            sign: eph.getSignIndex(data.lon),
            degInSign: eph.getDegreeInSign(data.lon),
            retrograde: eph.isRetrograde(data.speed),
          };
        }

        return NextResponse.json({ jd: transit.jd, positions });
      }

      default:
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Ephemeris API error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
