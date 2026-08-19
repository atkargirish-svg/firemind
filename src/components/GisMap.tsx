
'use client';

import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { type EvacuationOutput } from '@/ai/flows/evacuation-flow';
import { Crosshair, AlertTriangle, Box, Globe as GlobeIcon, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface MapProps {
  locations: any[];
  hotspots: any[];
  populationZones: any[];
  evacuationPlan: EvacuationOutput | null;
  onLocationSelect: (loc: any) => void;
  selectedLocation: any | null;
  simSpreadRadius?: number; // New prop for dynamic spread
}

export default function GisMap({ 
  locations, 
  hotspots, 
  evacuationPlan, 
  onLocationSelect,
  selectedLocation,
  simSpreadRadius = 2.5
}: MapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [error, setError] = useState<string | null>(null);

  const maptilerKey = process.env.NEXT_PUBLIC_MAPTILER_KEY || 'JvE0pgXaS08d4UdqrGFR';

  useEffect(() => {
    if (map.current || !mapContainer.current) return;

    try {
      map.current = new maplibregl.Map({
        container: mapContainer.current,
        style: `https://api.maptiler.com/maps/hybrid/style.json?key=${maptilerKey}`,
        center: [0, 20],
        zoom: 1.5,
        pitch: 0,
        bearing: 0,
        antialias: true,
        hash: false,
        projection: { name: 'globe' } as any
      });

      map.current.addControl(new maplibregl.NavigationControl(), 'top-right');
      
      map.current.on('load', () => {
        if (!map.current) return;

        try {
          if (map.current.getLayer('background')) {
            map.current.setPaintProperty('background', 'background-color', '#000000');
          }
        } catch (e) {}

        const style = map.current.getStyle();
        const layers = style.layers;
        const labelLayerId = layers?.find(l => l.type === 'symbol' && l.layout && (l.layout as any)['text-field'])?.id;

        const sources = style.sources;
        const buildingSourceId = Object.keys(sources).find(s => s.includes('maptiler_planet') || s.includes('building'));
        
        if (buildingSourceId) {
          map.current.addLayer({
            'id': '3d-buildings',
            'source': buildingSourceId,
            'source-layer': 'building',
            'type': 'fill-extrusion',
            'minzoom': 14,
            'paint': {
              'fill-extrusion-color': [
                'interpolate', ['linear'], ['get', 'render_height'],
                0, '#444',
                100, '#666'
              ],
              'fill-extrusion-height': ['get', 'render_height'],
              'fill-extrusion-base': ['get', 'render_min_height'],
              'fill-extrusion-opacity': 0.7
            }
          }, labelLayerId);
        }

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
        map.current.addLayer({
          'id': 'predicted-spread-outline',
          'type': 'line',
          'source': 'predicted-spread',
          'paint': { 
            'line-color': '#f87171', 
            'line-width': 3, 
            'line-dasharray': [2, 2] 
          }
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
            'line-width': 5, 
            'line-opacity': 0.8,
            'line-blur': 0.5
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
    const points = 64;
    const coords = [];
    const windRad = (windDir * Math.PI) / 180;
    
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * (2 * Math.PI);
      const stretch = 1 + Math.max(0, Math.cos(angle - windRad)) * 1.5;
      const randomness = 0.9 + (Math.random() * 0.2);
      
      const lat = center[1] + (radiusKm * stretch * randomness / 111.32) * Math.sin(angle);
      const lng = center[0] + (radiusKm * stretch * randomness / (111.32 * Math.cos(center[1] * Math.PI / 180))) * Math.cos(angle);
      coords.push([lng, lat]);
    }
    coords.push(coords[0]);
    return [coords];
  };

  useEffect(() => {
    if (!map.current || !selectedLocation) return;

    map.current.flyTo({
      center: [selectedLocation.longitude, selectedLocation.latitude],
      zoom: 16.5,
      duration: 3500,
      pitch: 65,
      bearing: -15,
      essential: true
    });

    const updateZones = () => {
      if (!map.current || !selectedLocation) return;
      const windDir = selectedLocation.weather?.windDir || 45;
      
      const burnData = createTacticalPolygon([selectedLocation.longitude, selectedLocation.latitude], 0.8, windDir);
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

    setTimeout(updateZones, 3200);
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
    map.current.fitBounds(bounds, { padding: 120, duration: 2500, pitch: 45 });
  }, [evacuationPlan]);

  const markers = useRef<maplibregl.Marker[]>([]);
  useEffect(() => {
    if (!map.current) return;
    markers.current.forEach(m => m.remove());
    markers.current = [];

    hotspots.forEach(hs => {
      const el = document.createElement('div');
      el.className = 'w-7 h-7 bg-red-600 rounded-full border-[3px] border-white shadow-[0_0_20px_rgba(255,0,0,1)] cursor-pointer animate-pulse flex items-center justify-center';
      el.innerHTML = '<div class="w-2 h-2 bg-white rounded-full"></div>';
      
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
    <div className="w-full h-full relative bg-black group rounded-3xl overflow-hidden">
      <div ref={mapContainer} className="w-full h-full" />
      
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
        <Button 
          variant="secondary" 
          size="sm" 
          className="bg-black/90 hover:bg-black text-[10px] font-black uppercase px-4 rounded-xl border border-white/10 backdrop-blur-xl shadow-2xl"
          onClick={() => {
            if(navigator.geolocation) {
              navigator.geolocation.getCurrentPosition(p => {
                map.current?.flyTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 14, pitch: 60 });
              });
            }
          }}
        >
          <Crosshair className="w-3.5 h-3.5 mr-2" /> Locate Ops
        </Button>
        <Button 
          variant="secondary" 
          size="sm" 
          className="bg-black/90 hover:bg-black text-[10px] font-black uppercase px-4 rounded-xl border border-white/10 backdrop-blur-xl shadow-2xl"
          onClick={() => {
            map.current?.flyTo({ center: [0, 20], zoom: 1.5, pitch: 0, bearing: 0, duration: 2500 });
          }}
        >
          <GlobeIcon className="w-3.5 h-3.5 mr-2" /> Planet View
        </Button>
      </div>

      <div className="absolute bottom-6 left-6 z-10 p-4 bg-black/90 backdrop-blur-2xl border border-white/10 rounded-2xl space-y-2 text-[9px] font-black uppercase tracking-[0.2em] shadow-2xl border-l-4 border-l-red-600">
         <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-red-900 border border-red-600 rounded" />
            <span className="text-white/80">3D Burn Perimeter</span>
         </div>
         <div className="flex items-center gap-3">
            <div className="w-3 h-3 border-2 border-red-500 border-dashed rounded" />
            <span className="text-white/80">AI Expansion Vector</span>
         </div>
         <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-[0_0_10px_#22c55e]" />
            <span className="text-white/80">Tactical Safe Zone</span>
         </div>
         <div className="mt-2 pt-2 border-t border-white/10 text-[8px] opacity-40 flex items-center gap-2">
           <Zap className="w-3 h-3" /> Real-time Telemetry Active
         </div>
      </div>

      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 z-50 text-red-500 text-[10px] font-black uppercase text-center p-10">
          <AlertTriangle className="w-12 h-12 mb-4 animate-bounce" /> 
          <div>Globe Visualization Failure</div>
          <div className="text-[8px] opacity-50 mt-2">{error}</div>
        </div>
      )}
    </div>
  );
}
