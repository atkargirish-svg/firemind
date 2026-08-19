'use client';

import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { type EvacuationOutput } from '@/ai/flows/evacuation-flow';
import { Crosshair, AlertTriangle, Globe } from 'lucide-react';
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
        pitch: 0,
        bearing: 0,
        antialias: true,
        preserveDrawingBuffer: true 
      });

      map.current.addControl(new maplibregl.NavigationControl(), 'bottom-right');
      
      map.current.on('load', () => {
        if (!map.current) return;

        map.current.addSource('active-burn', {
          'type': 'geojson',
          'data': { 'type': 'Feature', 'geometry': { 'type': 'Polygon', 'coordinates': [] } } as any
        });
        
        map.current.addLayer({
          'id': 'active-burn-layer',
          'type': 'fill',
          'source': 'active-burn',
          'paint': { 
            'fill-color': '#991b1b', 
            'fill-opacity': 0.8,
            'fill-outline-color': '#dc2626'
          }
        });

        map.current.addSource('predicted-spread', {
          'type': 'geojson',
          'data': { 'type': 'Feature', 'geometry': { 'type': 'Polygon', 'coordinates': [] } } as any
        });
        
        map.current.addLayer({
          'id': 'predicted-spread-layer',
          'type': 'fill',
          'source': 'predicted-spread',
          'paint': { 
            'fill-color': '#ef4444', 
            'fill-opacity': 0.3 
          }
        });

        map.current.addSource('evacuation-routes', {
          'type': 'geojson',
          'data': { 'type': 'FeatureCollection', 'features': [] } as any
        });
        
        map.current.addLayer({
          'id': 'route-layer',
          'type': 'line',
          'source': 'evacuation-routes',
          'layout': { 'line-join': 'round', 'line-cap': 'round' },
          'paint': { 
            'line-color': '#22c55e', 
            'line-width': 6, 
            'line-opacity': 0.9,
            'line-dasharray': [1, 2]
          }
        });
      });

    } catch (err) {
      setError('Map engine failed to initialize.');
    }

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [maptilerKey]);

  const createTacticalPolygon = (center: [number, number], radiusKm: number, windDir = 0) => {
    const points = 64;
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

  const updateMapLayers = () => {
    if (!map.current || !selectedLocation) return;
    
    const windDir = selectedLocation.weather?.windDir || 45;
    const center: [number, number] = [selectedLocation.longitude, selectedLocation.latitude];

    const burnSource = map.current.getSource('active-burn') as maplibregl.GeoJSONSource;
    if (burnSource) {
      burnSource.setData({
        'type': 'Feature',
        'geometry': { 'type': 'Polygon', 'coordinates': createTacticalPolygon(center, 0.6, windDir) }
      } as any);
    }

    const spreadSource = map.current.getSource('predicted-spread') as maplibregl.GeoJSONSource;
    if (spreadSource) {
      spreadSource.setData({
        'type': 'Feature',
        'geometry': { 'type': 'Polygon', 'coordinates': createTacticalPolygon(center, simSpreadRadius, windDir) }
      } as any);
    }
  };

  useEffect(() => {
    if (!map.current || !selectedLocation) return;

    map.current.flyTo({
      center: [selectedLocation.longitude, selectedLocation.latitude],
      zoom: 14.5,
      duration: 3500,
      pitch: 55,
      bearing: selectedLocation.weather?.windDir || 0,
      essential: true
    });

    const timer = setTimeout(updateMapLayers, 800);
    return () => clearTimeout(timer);
  }, [selectedLocation]);

  useEffect(() => {
    updateMapLayers();
  }, [simSpreadRadius]);

  useEffect(() => {
    if (!map.current) return;
    
    const routeSource = map.current.getSource('evacuation-routes') as maplibregl.GeoJSONSource;
    if (!routeSource) return;

    if (!evacuationPlan) {
      routeSource.setData({ 'type': 'FeatureCollection', 'features': [] } as any);
      return;
    }

    routeSource.setData({
      'type': 'FeatureCollection',
      'features': [{
        'type': 'Feature',
        'geometry': {
          'type': 'LineString',
          'coordinates': evacuationPlan.route.map(p => [p.lng, p.lat])
        }
      }]
    } as any);

    const bounds = new maplibregl.LngLatBounds();
    evacuationPlan.route.forEach(c => bounds.extend([c.lng, c.lat]));
    map.current.fitBounds(bounds, { padding: 80, duration: 3000 });
  }, [evacuationPlan]);

  const markers = useRef<maplibregl.Marker[]>([]);
  useEffect(() => {
    if (!map.current) return;
    markers.current.forEach(m => m.remove());
    markers.current = [];

    hotspots.forEach(hs => {
      const el = document.createElement('div');
      el.className = 'w-6 h-6 bg-red-600 rounded-full border-2 border-white/40 shadow-[0_0_20px_rgba(239,68,68,0.8)] cursor-pointer hover:scale-150 transition-transform active:scale-90';
      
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

  const handleLocateMe = () => {
    if(navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(p => {
        map.current?.flyTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 12, pitch: 0, bearing: 0, duration: 2500 });
      });
    }
  };

  const handleViewPlanet = () => {
    map.current?.flyTo({
      center: [0, 20],
      zoom: 1.8,
      pitch: 0,
      bearing: 0,
      duration: 3500
    });
  };

  return (
    <div className="w-full h-full relative bg-black rounded-[3rem] overflow-hidden shadow-2xl border border-white/10">
      <div ref={mapContainer} className="w-full h-full" />
      
      {/* HUD Controls */}
      <div className="absolute top-6 left-6 z-10 flex flex-col gap-3">
        <Button 
          variant="secondary" 
          size="sm" 
          className="glass-bubble hover:bg-white/20 text-[10px] font-black uppercase tracking-widest px-6 h-12 rounded-2xl border border-white/10 backdrop-blur-xl shadow-2xl flex items-center justify-center min-w-[120px]"
          onClick={handleLocateMe}
        >
          <Crosshair className="w-4 h-4 mr-3 text-blue-400" /> Locate
        </Button>
        <Button 
          variant="secondary" 
          size="sm" 
          className="glass-bubble hover:bg-white/20 text-[10px] font-black uppercase tracking-widest px-6 h-12 rounded-2xl border border-white/10 backdrop-blur-xl shadow-2xl flex items-center justify-center min-w-[120px]"
          onClick={handleViewPlanet}
        >
          <Globe className="w-4 h-4 mr-3 text-green-400" /> View Planet
        </Button>
      </div>

      {/* Glass Legend */}
      <div className="absolute bottom-6 left-6 z-10 p-5 glass-bubble rounded-[2rem] border border-white/10 space-y-2.5 text-[9px] font-black uppercase tracking-widest shadow-2xl">
         <div className="flex items-center gap-3">
            <div className="w-3.5 h-3.5 bg-red-900/80 border border-red-600 rounded-md" />
            <span className="text-white/80">Active Burn Core</span>
         </div>
         <div className="flex items-center gap-3">
            <div className="w-3.5 h-3.5 bg-red-500/20 border border-red-500 rounded-md" />
            <span className="text-white/80">AI Spread Vector</span>
         </div>
         {evacuationPlan && (
           <div className="flex items-center gap-3">
             <div className="w-3.5 h-3.5 bg-green-500 rounded-md neon-glow-green" />
             <span className="text-green-500">Safe Evac Path</span>
           </div>
         )}
      </div>

      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-50 text-red-500 text-xs font-bold p-8 text-center backdrop-blur-xl">
          <AlertTriangle className="w-12 h-12 mb-4 animate-pulse" /> 
          <div>{error}</div>
        </div>
      )}
    </div>
  );
});

GisMap.displayName = 'GisMap';
export default GisMap;