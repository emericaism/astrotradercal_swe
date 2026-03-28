// lib/ephemeris.js
// Server-side Swiss Ephemeris wrapper
// This runs ONLY on the server (API routes / server components)

const swisseph = require('swisseph-v2');

// Swiss Ephemeris planet constants
const PLANETS = {
  Sun:     swisseph.SE_SUN,
  Moon:    swisseph.SE_MOON,
  Mercury: swisseph.SE_MERCURY,
  Venus:   swisseph.SE_VENUS,
  Mars:    swisseph.SE_MARS,
  Jupiter: swisseph.SE_JUPITER,
  Saturn:  swisseph.SE_SATURN,
  Uranus:  swisseph.SE_URANUS,
  Neptune: swisseph.SE_NEPTUNE,
  Pluto:   swisseph.SE_PLUTO,
};

// Flags: Moshier analytical ephemeris (no data files needed — perfect for serverless)
// Accuracy: ~1 arcsecond for modern dates (plenty for astrology)
const CALC_FLAGS = swisseph.SEFLG_MOSEPH | swisseph.SEFLG_SPEED;

/**
 * Convert a date to Julian Day Number
 */
function dateToJD(year, month, day, hour = 12) {
  // swisseph-v2 supports both sync and callback styles
  // Try sync first, fall back to callback wrapper
  let result;
  swisseph.swe_julday(year, month, day, hour, swisseph.SE_GREG_CAL, function(jd) {
    result = jd;
  });
  return result;
}

/**
 * Get all planetary positions for a given Julian Day
 * Returns { Sun: { lon, lat, speed }, Moon: {...}, ... }
 */
function getPlanetaryPositions(jd) {
  const positions = {};

  for (const [name, id] of Object.entries(PLANETS)) {
    let result;
    swisseph.swe_calc_ut(jd, id, CALC_FLAGS, function(body) {
      result = body;
    });
    if (!result || result.error) {
      console.error(`Error calculating ${name}:`, result?.error);
      positions[name] = { lon: 0, lat: 0, speed: 0, error: result?.error };
    } else {
      positions[name] = {
        lon: result.longitude,
        lat: result.latitude,
        speed: result.longitudeSpeed,
        distance: result.distance,
      };
    }
  }

  return positions;
}

/**
 * Calculate house cusps (Placidus) for a given time and location
 * Returns { cusps: [12 house cusps], ascendant, mc, armc, vertex }
 */
function getHouseCusps(jd, latitude, longitude) {
  let result;
  swisseph.swe_houses(jd, latitude, longitude, 'P', function(data) {
    result = data;
  });
  return {
    // Swiss Ephemeris returns 1-indexed array (index 0 unused), convert to 0-indexed
    cusps: result.house.slice(1, 13),
    ascendant: result.ascendant,
    mc: result.mc,
    armc: result.armc,
    vertex: result.vertex,
  };
}

/**
 * Check if a planet is retrograde
 */
function isRetrograde(speed) {
  return speed < 0;
}

/**
 * Get the zodiac sign index (0-11) from ecliptic longitude
 */
function getSignIndex(lon) {
  return Math.floor(((lon % 360) + 360) % 360 / 30);
}

/**
 * Get degree within sign
 */
function getDegreeInSign(lon) {
  return ((lon % 360) + 360) % 360 % 30;
}

/**
 * Full natal chart calculation
 */
function calculateNatalChart(year, month, day, hour, minute, latitude, longitude) {
  const hourDecimal = hour + minute / 60;
  const jd = dateToJD(year, month, day, hourDecimal);
  const positions = getPlanetaryPositions(jd);
  const houses = getHouseCusps(jd, latitude, longitude);

  return {
    jd,
    positions,
    houses,
  };
}

/**
 * Calculate transit positions for a specific date
 */
function calculateTransits(year, month, day, hour = 12) {
  const jd = dateToJD(year, month, day, hour);
  return {
    jd,
    positions: getPlanetaryPositions(jd),
  };
}

/**
 * Score a day for financial astrology
 * Takes transit positions and natal chart data
 */
function scoreTradingDay(transitPositions, natalPositions, natalHouses) {
  const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];

  const FINANCIAL_WEIGHT = {
    Sun: 0.8, Moon: 0.5, Mercury: 0.9, Venus: 0.85,
    Mars: 0.7, Jupiter: 1.0, Saturn: 0.9, Uranus: 0.75,
    Neptune: 0.4, Pluto: 0.6,
  };

  const ASPECTS = [
    { name: 'Conjunction', angle: 0, orb: 8, nature: 0, symbol: '☌' },
    { name: 'Sextile', angle: 60, orb: 5, nature: 1, symbol: '⚹' },
    { name: 'Square', angle: 90, orb: 7, nature: -1, symbol: '□' },
    { name: 'Trine', angle: 120, orb: 7, nature: 1, symbol: '△' },
    { name: 'Opposition', angle: 180, orb: 8, nature: -1, symbol: '☍' },
    { name: 'Quincunx', angle: 150, orb: 3, nature: -1, symbol: '⚻' },
  ];

  const HOUSE_FINANCIAL = {
    1: 0, 2: 1, 3: 0, 4: 0, 5: 0.7, 6: -0.3,
    7: 0.3, 8: 0.8, 9: 0.2, 10: 0.5, 11: 0.9, 12: -0.5,
  };

  const PLANET_NAMES = Object.keys(PLANETS);
  const cusps = natalHouses.cusps;

  // Determine which house a longitude falls in
  function getHouse(lon) {
    const normLon = ((lon % 360) + 360) % 360;
    for (let i = 0; i < 12; i++) {
      const next = (i + 1) % 12;
      let start = cusps[i];
      let end = cusps[next];
      if (end < start) {
        if (normLon >= start || normLon < end) return i + 1;
      } else {
        if (normLon >= start && normLon < end) return i + 1;
      }
    }
    return 1;
  }

  // Find aspects
  const aspects = [];
  for (const tp of PLANET_NAMES) {
    for (const np of PLANET_NAMES) {
      if (tp === np && tp === 'Moon') continue;
      const tLon = transitPositions[tp].lon;
      const nLon = natalPositions[np].lon;
      const diff = Math.abs(tLon - nLon);
      const angle = diff > 180 ? 360 - diff : diff;

      for (const asp of ASPECTS) {
        const orb = Math.abs(angle - asp.angle);
        if (orb <= asp.orb) {
          const strength = 1 - orb / asp.orb;
          const natalHouse = getHouse(nLon);
          let houseMultiplier = 1.0;
          if ([2, 5, 8].includes(natalHouse)) houseMultiplier = 1.6;
          else if ([10, 11].includes(natalHouse)) houseMultiplier = 1.3;

          aspects.push({
            transit: tp,
            natal: np,
            aspect: asp,
            orb: orb.toFixed(1),
            strength,
            financialImpact: asp.nature * strength * (FINANCIAL_WEIGHT[tp] + FINANCIAL_WEIGHT[np]) / 2 * houseMultiplier,
            transitSign: getSignIndex(tLon),
            natalSign: getSignIndex(nLon),
            transitDeg: getDegreeInSign(tLon),
            natalDeg: getDegreeInSign(nLon),
            natalHouse,
            transitHouse: getHouse(tLon),
            transitSpeed: transitPositions[tp].speed,
          });
        }
      }
    }
  }

  // Raw score
  let raw = 0;
  for (const a of aspects) raw += a.financialImpact * 10;

  // Mercury retrograde
  const mercRx = isRetrograde(transitPositions.Mercury.speed);
  if (mercRx) raw -= 5;

  // House-based scoring
  const jupHouse = getHouse(transitPositions.Jupiter.lon);
  raw += (HOUSE_FINANCIAL[jupHouse] || 0) * 6;
  const venHouse = getHouse(transitPositions.Venus.lon);
  raw += (HOUSE_FINANCIAL[venHouse] || 0) * 4;
  const satHouse = getHouse(transitPositions.Saturn.lon);
  if ((HOUSE_FINANCIAL[satHouse] || 0) < 0) raw += HOUSE_FINANCIAL[satHouse] * 4;
  if ([6, 8, 12].includes(satHouse)) raw -= 2;
  const marsHouse = getHouse(transitPositions.Mars.lon);
  if (marsHouse === 2 || marsHouse === 8) raw -= 1.5;

  // Aspects to angles
  const asc = natalHouses.ascendant;
  const mc = natalHouses.mc;
  function angleAspect(transitLon, natalAngle) {
    const d = Math.abs(transitLon - natalAngle);
    return d > 180 ? 360 - d : d;
  }
  if (angleAspect(transitPositions.Jupiter.lon, asc) < 8) raw += 4;
  if (angleAspect(transitPositions.Saturn.lon, asc) < 8) raw -= 3;
  if (angleAspect(transitPositions.Jupiter.lon, mc) < 8) raw += 5;
  if (angleAspect(transitPositions.Saturn.lon, mc) < 8) raw -= 4;

  // Moon phase
  const moonSunDiff = ((transitPositions.Moon.lon - transitPositions.Sun.lon) % 360 + 360) % 360;
  if (moonSunDiff < 15 || moonSunDiff > 345) raw -= 2;
  if (moonSunDiff > 165 && moonSunDiff < 195) raw += 2;
  if ((moonSunDiff > 80 && moonSunDiff < 100) || (moonSunDiff > 260 && moonSunDiff < 280)) raw -= 1.5;

  return {
    rawScore: raw,
    aspects: aspects.sort((a, b) => Math.abs(b.financialImpact) - Math.abs(a.financialImpact)).slice(0, 8),
    mercuryRetrograde: mercRx,
    moonPhase: moonSunDiff,
    houses: { Jupiter: jupHouse, Venus: venHouse, Saturn: satHouse, Mars: marsHouse },
  };
}

module.exports = {
  dateToJD,
  getPlanetaryPositions,
  getHouseCusps,
  calculateNatalChart,
  calculateTransits,
  scoreTradingDay,
  isRetrograde,
  getSignIndex,
  getDegreeInSign,
  PLANETS,
};
