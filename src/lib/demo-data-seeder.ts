
'use client';
import { collection, doc, writeBatch, serverTimestamp, getDocs } from 'firebase/firestore';
import { Firestore } from 'firebase/firestore';

/**
 * Seeds the Firestore database with the Global Wildfire Snapshot data provided in the image.
 */
export async function seedDemoData(db: Firestore) {
  const batch = writeBatch(db);

  // Data from Global Wildfire Snapshot (Aug 2026)
  const snapshotData = [
    { name: 'Little Giant Fire', country: 'USA', location: 'Washington', lat: 47.80, lng: -120.95, status: 'Active; 10% contained', area: '134,635 ac', intensity: 92 },
    { name: 'Grasshopper Fire', country: 'USA', location: 'Oregon', lat: 45.45, lng: -121.13, status: 'Active; 49% contained', area: '90,667 ac', intensity: 78 },
    { name: 'Kaiser Canyon Fire', country: 'USA', location: 'Washington', lat: 48.16, lng: -118.98, status: 'Active; 84% contained', area: '138,296 ac', intensity: 65 },
    { name: 'Bald Range Fire', country: 'Canada', location: 'British Columbia', lat: 49.60, lng: -119.68, status: 'Active; evacuation orders', area: '22,082 ha', intensity: 95 },
    { name: 'High Fens Wildfire', country: 'Belgium', location: 'High Fens', lat: 50.51, lng: 6.11, status: 'Partly contained; peat burning', area: '3,000 ha', intensity: 55 },
    { name: 'Torre de Moncorvo Fire', country: 'Portugal', location: 'Cabeça Boa', lat: 41.17, lng: -7.05, status: 'Active 19 Aug', area: '900 ha', intensity: 88 },
    { name: 'Las Peñas de Riglos', country: 'Spain', location: 'Huesca', lat: 42.35, lng: -0.73, status: 'Stabilization; hotspots remained', area: '18,400 ha', intensity: 72 },
    { name: 'Luglon / Landes Fire', country: 'France', location: 'Luglon', lat: 44.10, lng: -0.76, status: 'Brought under control', area: '1,600 ha', intensity: 45 },
    { name: 'Hürtgenwald / Gey Fire', country: 'Germany', location: 'Near Gey', lat: 50.72, lng: 6.36, status: 'Uncontained at 14 Aug', area: '300 ha', intensity: 82 },
    { name: 'Omiš Wildfire', country: 'Croatia', location: 'Omiš', lat: 43.44, lng: 16.69, status: 'Activity calmed 14 Aug', area: '1,000 ha', intensity: 40 },
  ];

  // Clear existing hotspots and locations first for a clean snapshot
  const oldHotspots = await getDocs(collection(db, 'hotspots'));
  oldHotspots.forEach(d => batch.delete(d.ref));
  const oldLocations = await getDocs(collection(db, 'locations'));
  oldLocations.forEach(d => batch.delete(d.ref));

  snapshotData.forEach((fire, index) => {
    const id = `snapshot-${index}`;
    const locRef = doc(db, 'locations', id);
    
    // Determine AI classification based on intensity/status
    const riskScore = fire.intensity;
    const classification = riskScore > 85 ? 'CRITICAL' : riskScore > 60 ? 'HIGH' : riskScore > 40 ? 'MODERATE' : 'LOW';

    batch.set(locRef, {
      id,
      name: `${fire.name} (${fire.country})`,
      latitude: fire.lat,
      longitude: fire.lng,
      intensity: fire.intensity,
      detectionTime: '19 Aug 2026',
      detectionDate: '2026-08-19',
      updatedAt: serverTimestamp(),
      weather: {
        temp: 30 + Math.random() * 5,
        humidity: 20 + Math.random() * 10,
        wind: 15 + Math.random() * 10
      },
      ai: {
        riskScore,
        classification,
        contributingFactors: [
          `Status: ${fire.status}`,
          `Area Affected: ${fire.area}`,
          'Satellite Thermal Peak'
        ]
      }
    });

    const hsRef = doc(db, 'hotspots', `hs-${id}`);
    batch.set(hsRef, {
      id: `hs-${id}`,
      locationId: id,
      latitude: fire.lat,
      longitude: fire.lng,
      intensity: fire.intensity,
      isActive: fire.status.toLowerCase().includes('active') || fire.status.toLowerCase().includes('uncontained'),
      detectionTime: '19 Aug 2026'
    });
  });

  await batch.commit();
}
