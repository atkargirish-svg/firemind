
'use client';

import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { type EvacuationOutput } from '@/ai/flows/evacuation-flow';
import { Crosshair, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface MapProps {
  locations: any[];
  hotspots: any[];
  populationZones: any[];
  evacuationPlan: EvacuationOutput | null;
  onLocationSelect: (loc: any) => void;
  selectedLocation: any | null;
  simSpreadRadius?: number;
}

export interface GisMapHandle {
  getScreenshot: () => string | null;
}

const GisMap = forwardRef<GisMapHandle, MapProps>(({ 
  locations, 
  hotspots, 
  evacuationPlan, 
  onLocationSelect,
  selectedLocation,
  simSpreadRadius = 2.5
}, ref) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [error, setError] = useState<string | null>(null);

  const maptilerKey = process.env.NEXT_PUBLIC_MAPTILER_KEY || 'JvE0pgXaS08d4UdqrGFR';

  useImperativeHandle(ref, () => ({
    getScreenshot: () => {
      if (!map.current) return null;
      return map.current.getCanvas().toDataURL('image/png');
    }
  }));

  useEffect(() => {
    if (map.current || !mapContainer.current) return;

    try {
      map.current = new maplibregl.Map({
        container: mapContainer.current,
        style: `https://api.maptiler.com/maps/hybrid/style.json?key=${maptilerKey}`,
        center: [0, 20],
        zoom: 1.8,
        pitch: 45, // Default 3D pitch
        bearing: 0,
        antialias: true,
        hash: false,
        projection: { name: 'globe' } as any,
        preserveDrawingBuffer: true 
      });

      map.current.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
      
      map.current.on('load', () => {
        if (!map.current) return;

        // Custom 3D atmosphere
        map.current.setFog({
          color: 'rgb(5, 5, 6)',
          highColor: 'rgb(220, 38, 38)',
          horizonBlend: 0.1,
          spaceColor: 'rgb(0, 0, 0)',
          starIntensity: 0.5
        } as any);

        map.current.addSource('active-burn', {
          'type': 'geojson',
          'data': { 'type': 'Feature', 'geometry': { 'type': 'Polygon', 'coordinates': [] } }
        });
        map.current.addLayer({
          'id': 'active-burn-layer',
          'type': 'fill',
          'source': 'active-burn',
          'paint': { 
            'fill-color': '#991b1b', 
            'fill-opacity': 0.7,
            'fill-outline-color': '#dc2626'
          }
        });

        map.current.addSource('predicted-spread', {
          'type': 'geojson',
          'data': { 'type': 'Feature', 'geometry': { 'type': 'Polygon', 'coordinates': [] } }
        });
        map.current.addLayer({
          'id': 'predicted-spread-layer',
          'type': 'fill',
          'source': 'predicted-spread',
          'paint': { 'fill-color': '#ef4444', 'fill-opacity': 0.25 }
        });

        map.current.addSource('evacuation-routes', {
          'type': 'geojson',
          'data': { 'type': 'FeatureCollection', 'features': [] }
        });
        map.current.addLayer({
          'id': 'route-layer',
          'type': 'line',
          'source': 'evacuation-routes',
          'layout': { 'line-join': 'round', 'line-cap': 'round' },
          'paint': { 
            'line-color': '#22c55e', 
            'line-width': 4, 
            'line-opacity': 0.8
          }
        });
      });

    } catch (err) {
      setError('3D Globe Engine failed to initialize.');
    }

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [maptilerKey]);

  const createTacticalPolygon = (center: [number, number], radiusKm: number, windDir = 0) => {
    const points = 32;
    const coords = [];
    const windRad = (windDir * Math.PI) / 180;
    
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * (2 * Math.PI);
      const stretch = 1 + Math.max(0, Math.cos(angle - windRad)) * 1.5;
      const lat = center[1] + (radiusKm * stretch / 111.32) * Math.sin(angle);
      const lng = center[0] + (radiusKm * stretch / (111.32 * Math.cos(center[1] * Math.PI / 180))) * Math.cos(angle);
      coords.push([lng, lat]);
    }
    coords.push(coords[0]);
    return [coords];
  };

  useEffect(() => {
    if (!map.current || !selectedLocation) return;

    map.current.flyTo({
      center: [selectedLocation.longitude, selectedLocation.latitude],
      zoom: 15.8,
      duration: 3000,
      pitch: 65,
      bearing: 30, // Tilted view for better 3D depth
      essential: true
    });

    const updateZones = () => {
      if (!map.current || !selectedLocation) return;
      const windDir = selectedLocation.weather?.windDir || 45;
      
      const burnData = createTacticalPolygon([selectedLocation.longitude, selectedLocation.latitude], 0.6, windDir);
      const activeBurnSource = map.current.getSource('active-burn') as any;
      if (activeBurnSource) {
        activeBurnSource.setData({
          'type': 'Feature',
          'geometry': { 'type': 'Polygon', 'coordinates': burnData }
        });
      }

      const spreadData = createTacticalPolygon([selectedLocation.longitude, selectedLocation.latitude], simSpreadRadius, windDir);
      const predictedSpreadSource = map.current.getSource('predicted-spread') as any;
      if (predictedSpreadSource) {
        predictedSpreadSource.setData({
          'type': 'Feature',
          'geometry': { 'type': 'Polygon', 'coordinates': spreadData }
        });
      }
    };

    setTimeout(updateZones, 2000);
  }, [selectedLocation]);

  useEffect(() => {
    if (!map.current || !selectedLocation) return;
    const windDir = selectedLocation.weather?.windDir || 45;
    const spreadData = createTacticalPolygon([selectedLocation.longitude, selectedLocation.latitude], simSpreadRadius, windDir);
    const predictedSpreadSource = map.current.getSource('predicted-spread') as any;
    if (predictedSpreadSource) {
      predictedSpreadSource.setData({
        'type': 'Feature',
        'geometry': { 'type': 'Polygon', 'coordinates': spreadData }
      });
    }
  }, [simSpreadRadius]);

  useEffect(() => {
    if (!map.current) return;
    
    const routeSource = map.current.getSource('evacuation-routes') as any;
    if (!routeSource) return;

    if (!evacuationPlan) {
      routeSource.setData({ 'type': 'FeatureCollection', 'features': [] });
      return;
    }

    const routeFeature = {
      'type': 'Feature',
      'geometry': {
        'type': 'LineString',
        'coordinates': evacuationPlan.route.map(p => [p.lng, p.lat])
      }
    };

    routeSource.setData({
      'type': 'FeatureCollection',
      'features': [routeFeature]
    });

    const bounds = new maplibregl.LngLatBounds();
    evacuationPlan.route.forEach(c => bounds.extend([c.lng, c.lat]));
    map.current.fitBounds(bounds, { padding: 50, duration: 2500, pitch: 55, bearing: 15 });
  }, [evacuationPlan]);

  const markers = useRef<maplibregl.Marker[]>([]);
  useEffect(() => {
    if (!map.current) return;
    markers.current.forEach(m => m.remove());
    markers.current = [];

    hotspots.forEach(hs => {
      const el = document.createElement('div');
      el.className = 'w-4 h-4 bg-red-600 rounded-full border-2 border-white/50 shadow-[0_0_20px_rgba(255,0,0,0.9)] cursor-pointer animate-pulse-slow';
      
      el.onclick = (e) => {
        e.stopPropagation();
        const found = locations.find(l => l.id === hs.locationId);
        if (found) onLocationSelect(found);
      };
      
      const m = new maplibregl.Marker({ element: el })
        .setLngLat([hs.longitude, hs.latitude])
        .addTo(map.current!);
      markers.current.push(m);
    });
  }, [hotspots, locations, onLocationSelect]);

  return (
    <div className="w-full h-full relative bg-black rounded-xl overflow-hidden shadow-2xl">
      <div ref={mapContainer} className="w-full h-full" />
      
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
        <Button 
          variant="secondary" 
          size="sm" 
          className="bg-black/90 hover:bg-black text-[8px] font-black uppercase px-3 h-7 rounded-lg border border-white/20 backdrop-blur-xl shadow-2xl"
          onClick={() => {
            if(navigator.geolocation) {
              navigator.geolocation.getCurrentPosition(p => {
                map.current?.flyTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 14, pitch: 60 });
              });
            }
          }}
        >
          <Crosshair className="w-3 h-3 mr-2" /> Locate
        </Button>
      </div>

      <div className="absolute bottom-4 left-4 z-10 p-2.5 bg-black/80 backdrop-blur-md border border-white/10 rounded-lg space-y-1 text-[7px] font-black uppercase tracking-[0.1em] shadow-2xl">
         <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-red-900 border border-red-600 rounded-sm" />
            <span className="text-white/60">Burn Core</span>
         </div>
         <div className="flex items-center gap-2">
            <div className="w-2 h-2 border border-red-500 rounded-sm" />
            <span className="text-white/60">Risk Vector</span>
         </div>
      </div>

      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 z-50 text-red-500 text-[9px] font-black uppercase text-center p-6">
          <AlertTriangle className="w-6 h-6 mb-2 animate-bounce" /> 
          <div>Signal Lost</div>
        </div>
      )}
    </div>
  );
});

GisMap.displayName = 'GisMap';
export default GisMap;
