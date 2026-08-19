'use server';

/**
 * @fileOverview Global Real-World Data Sync Engine.
 * Fetches NASA Satellite Data, OpenWeather Metrics, and triggers Gemini AI analysis.
 */

import { predictWildfireRisk } from '@/ai/flows/predict-wildfire-flow';

const NASA_KEY = process.env.NASA_FIRMS_API_KEY || '9d92c819f18e4bcc56e09d2a8b223874';
const WEATHER_KEY = process.env.OPENWEATHER_API_KEY || 'b2ec3e816013765bd8278d8216aff570';

export async function syncRealWorldData() {
  try {
    // 1. Fetch NASA VIIRS Global Hotspots (NRT - Near Real Time)
    // Try last 1 day first.
    let nasaUrl = `https://firms.modaps.eosdis.nasa.gov/api/area/json/${NASA_KEY}/VIIRS_SNPP_NRT/-180,-90,180,90/1`;
    
    let hotspotsData = [];
    try {
      let nasaRes = await fetch(nasaUrl, { next: { revalidate: 0 }, signal: AbortSignal.timeout(15000) });
      if (nasaRes.ok) {
        hotspotsData = await nasaRes.json();
      }
      
      // Fallback: If no hotspots today, fetch historical (last 7 days) to ensure demo always works
      if (!Array.isArray(hotspotsData) || hotspotsData.length === 0) {
        console.log('No live fires today. Fetching historical data (7 days)...');
        nasaUrl = `https://firms.modaps.eosdis.nasa.gov/api/area/json/${NASA_KEY}/VIIRS_SNPP_NRT/-180,-90,180,90/7`;
        nasaRes = await fetch(nasaUrl, { next: { revalidate: 0 } });
        if (nasaRes.ok) hotspotsData = await nasaRes.json();
      }
    } catch (e) {
      console.error('NASA FIRMS API Failure:', e);
      return { success: false, error: 'NASA Satellite Feed Unreachable' };
    }

    if (!Array.isArray(hotspotsData)) {
      return { success: false, error: 'Invalid data format from NASA' };
    }

    // Sort by intensity and take top 25 globally
    const topHotspots = hotspotsData
      .sort((a: any, b: any) => parseFloat(b.bright_ti4) - parseFloat(a.bright_ti4))
      .slice(0, 25);

    const enrichedResults = await Promise.all(topHotspots.map(async (hs, index) => {
      const latitude = parseFloat(hs.latitude);
      const longitude = parseFloat(hs.longitude);
      const brightness = parseFloat(hs.bright_ti4);
      const detectionDate = hs.acq_date; 
      const detectionTime = hs.acq_time; 
      
      const intensity = Math.min(100, Math.max(0, Math.round((brightness - 300) / 0.8)));

      // 2. Fetch Live Weather
      let weatherData = { temp: 25, humidity: 40, wind: 10, condition: 'Clear' };
      try {
        const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${WEATHER_KEY}&units=metric`;
        const weatherRes = await fetch(weatherUrl);
        if (weatherRes.ok) {
          const wJson = await weatherRes.json();
          weatherData = {
            temp: wJson.main.temp,
            humidity: wJson.main.humidity,
            wind: (wJson.wind.speed || 5) * 3.6,
            condition: wJson.weather[0]?.main || 'Clear'
          };
        }
      } catch (e) {
        console.warn(`Weather fetch failed for ${latitude},${longitude}`);
      }

      // 3. AI Analysis
      let aiResult;
      try {
        aiResult = await predictWildfireRisk({
          temperature: weatherData.temp,
          humidity: weatherData.humidity,
          windSpeed: weatherData.wind,
          vegetationCondition: intensity > 85 ? 'Critical' : intensity > 60 ? 'Parched' : 'Dry',
          rainfall: 0,
        });
      } catch (e) {
        aiResult = {
          riskScore: intensity,
          classification: intensity > 80 ? 'CRITICAL' : intensity > 50 ? 'HIGH' : 'MODERATE',
          contributingFactors: ['Thermal Signature Detected', 'Historical Precedent']
        };
      }

      return {
        id: `global-${index}-${hs.latitude}-${hs.longitude}`,
        name: `Sector ${latitude.toFixed(2)}°N, ${longitude.toFixed(2)}°E`,
        latitude,
        longitude,
        intensity,
        detectionDate,
        detectionTime: `${detectionTime.substring(0,2)}:${detectionTime.substring(2)}`,
        weather: weatherData,
        ai: aiResult,
        isHistorical: hs.acq_date !== new Date().toISOString().split('T')[0]
      };
    }));

    return { success: true, data: enrichedResults };
  } catch (error: any) {
    console.error('Global Sync Engine Error:', error);
    return { success: false, error: error.message };
  }
}