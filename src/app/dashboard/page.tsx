
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { 
  Flame, 
  ShieldAlert, 
  Map as MapIcon, 
  Wind, 
  Thermometer, 
  Radio,
  RefreshCw,
  Brain,
  Globe,
  Activity,
  Navigation,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Database,
  SlidersHorizontal,
  Info,
  Zap,
  ChevronLeft,
  Droplets,
  CloudRain,
  Sun
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit, writeBatch, doc, serverTimestamp, getDocs } from 'firebase/firestore';
import { syncRealWorldData } from '@/lib/real-time-sync';
import { generateEvacuationRoute, type EvacuationOutput } from '@/ai/flows/evacuation-flow';
import { predictWildfireRisk } from '@/ai/flows/predict-wildfire-flow';
import { useToast } from '@/hooks/use-toast';
import { seedDemoData } from '@/lib/demo-data-seeder';
import { Separator } from '@/components/ui/separator';

const GisMap = dynamic(() => import('@/components/GisMap'), { 
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center justify-center h-full opacity-40 bg-[#0a0a0b]">
      <MapIcon className="w-16 h-16 mb-4 animate-pulse text-red-500" />
      <p className="font-headline font-bold uppercase tracking-[0.2em] text-xs text-white">Initializing 3D Satellite Link...</p>
    </div>
  )
});

export default function MissionControlDashboard() {
  const db = useFirestore();
  const { toast } = useToast();
  const [selectedLocation, setSelectedLocation] = useState<any>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isPlanning, setIsPlanning] = useState(false);
  const [evacuationPlan, setEvacuationPlan] = useState<EvacuationOutput | null>(null);

  // Scenario Simulator State
  const [simValues, setSimValues] = useState({ temp: 35, humidity: 15, wind: 25 });
  const [simResult, setSimResult] = useState<any>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Dynamic spread radius calculation based on simulation
  const spreadRadius = useMemo(() => {
    // Base radius + factors from temp, wind, and humidity
    const base = 2.0;
    const tempFactor = (simValues.temp - 20) * 0.1;
    const windFactor = simValues.wind * 0.05;
    const humidityFactor = (50 - simValues.humidity) * 0.03;
    return Math.max(1.0, Math.min(8.0, base + tempFactor + windFactor + humidityFactor));
  }, [simValues]);

  const locationsQuery = useMemoFirebase(() => query(collection(db, 'locations'), orderBy('intensity', 'desc')), [db]);
  const { data: locations } = useCollection(locationsQuery);

  const hotspotsQuery = useMemoFirebase(() => collection(db, 'hotspots'), [db]);
  const { data: hotspots } = useCollection(hotspotsQuery);

  const alertsQuery = useMemoFirebase(() => query(collection(db, 'alerts'), orderBy('timestamp', 'desc'), limit(15)), [db]);
  const { data: alerts } = useCollection(alertsQuery);

  const handleRunSimulation = async () => {
    setIsSimulating(true);
    setSimResult(null);
    try {
      const result = await predictWildfireRisk({
        temperature: simValues.temp,
        humidity: simValues.humidity,
        windSpeed: simValues.wind,
        vegetationCondition: 'Critical',
        rainfall: 0,
      });
      setSimResult(result);
      toast({ title: "Simulation Complete", description: `Tactical Risk Score: ${result.riskScore}% recalculated.` });
    } catch (e) {
      toast({ variant: "destructive", title: "Simulation Error", description: "Fail-safe heuristics not available." });
    } finally {
      setIsSimulating(false);
    }
  };

  const handleSeedSnapshot = async () => {
    setIsSeeding(true);
    toast({ title: "SNAPSHOT LOADING", description: "Injecting Global Wildfire Snapshot (Aug 2026)..." });
    try {
      await seedDemoData(db);
      toast({ title: "Snapshot Ready", description: "Global thermal incidents synchronized." });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Seeding Failed", description: e.message });
    } finally {
      setIsSeeding(false);
    }
  };

  const handleGlobalSync = async () => {
    setIsSyncing(true);
    toast({ title: "NASA SATELLITE LINK", description: "Fetching live VIIRS thermal anomalies..." });
    
    try {
      const result = await syncRealWorldData();
      if (!result.success || !result.data) throw new Error(result.error);

      const batch = writeBatch(db);
      const oldHotspots = await getDocs(collection(db, 'hotspots'));
      oldHotspots.forEach(d => batch.delete(d.ref));
      const oldLocations = await getDocs(collection(db, 'locations'));
      oldLocations.forEach(d => batch.delete(d.ref));

      result.data.forEach((point: any) => {
        const locRef = doc(db, 'locations', point.id);
        batch.set(locRef, { ...point, updatedAt: serverTimestamp() });
        const hsRef = doc(db, 'hotspots', `hs-${point.id}`);
        batch.set(hsRef, {
          id: `hs-${point.id}`,
          locationId: point.id,
          latitude: point.latitude,
          longitude: point.longitude,
          intensity: point.intensity,
          isActive: true,
          detectionTime: point.detectionTime
        });

        if (point.ai?.classification === 'CRITICAL') {
          const alertRef = doc(collection(db, 'alerts'));
          batch.set(alertRef, {
            message: `CRITICAL Fire Hazard at ${point.name}. AI Alert triggered.`,
            severity: 'Critical',
            timestamp: new Date().toISOString()
          });
        }
      });

      await batch.commit();
      toast({ title: "Satellite Sync Ready", description: `${result.data.length} thermal points detected.` });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Sync Failed", description: e.message });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleEvacuationPlan = async () => {
    if (!selectedLocation) return;
    setIsPlanning(true);
    toast({ title: "AI Deployment", description: "Calculating safe passage vectors avoiding burn perimeters..." });

    try {
      const hotspotsForAI = hotspots?.map(h => ({ lat: h.latitude, lng: h.longitude })) || [];
      const plan = await generateEvacuationRoute({
        origin: { 
          lat: selectedLocation.latitude, 
          lng: selectedLocation.longitude, 
          name: selectedLocation.name 
        },
        hotspots: hotspotsForAI
      });
      setEvacuationPlan(plan);
      toast({ title: "Tactical Routes Ready", description: `Primary evacuation corridor established.` });
    } catch (e) {
      toast({ variant: "destructive", title: "Planning Failed" });
    } finally {
      setIsPlanning(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050506] text-white flex flex-col font-body overflow-hidden">
      <header className="border-b border-white/5 bg-black/80 backdrop-blur-2xl sticky top-0 z-50 shrink-0">
        <div className="max-w-[1920px] mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="hover:opacity-70 transition-opacity">
              <ChevronLeft className="w-5 h-5 text-white/50" />
            </Link>
            <div className="bg-red-600 p-2.5 rounded-xl shadow-[0_0_20px_rgba(220,38,38,0.3)]">
              <Flame className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tighter font-headline flex items-center gap-3 uppercase">
                FIREMIND
                <span className="text-[10px] bg-white/10 border border-white/10 px-2 py-0.5 rounded-full font-mono text-muted-foreground uppercase">
                  Tactical AI Ops
                </span>
              </h1>
              <div className="flex items-center gap-2 text-[8px] font-bold tracking-[0.4em] uppercase opacity-40">
                <Globe className="w-2.5 h-2.5" /> 3D Globe Visualization Engine
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <Button 
              size="sm" 
              variant="outline"
              className="rounded-xl h-10 text-[10px] font-black uppercase tracking-widest px-6 border-white/10 hover:bg-white/5"
              onClick={handleSeedSnapshot}
              disabled={isSeeding}
            >
              <Database className={`w-4 h-4 mr-2 ${isSeeding ? 'animate-spin' : ''}`} />
              Load Snapshot
            </Button>
            <Button 
              size="sm" 
              className={`rounded-xl h-10 text-[10px] font-black uppercase tracking-widest px-8 transition-all ${isSyncing ? 'bg-blue-900 animate-pulse' : 'bg-blue-600 hover:bg-blue-700'}`}
              onClick={handleGlobalSync}
              disabled={isSyncing}
            >
              {isSyncing ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Radio className="w-4 h-4 mr-2" />}
              {isSyncing ? 'Syncing...' : 'Satellite Feed'}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1920px] mx-auto w-full p-6 grid grid-cols-12 gap-6 overflow-hidden">
        
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-6 overflow-hidden">
          <Card className="bg-white/[0.02] border-white/5 flex-1 flex flex-col overflow-hidden rounded-3xl shadow-2xl backdrop-blur-md">
            <CardHeader className="p-4 border-b border-white/5 flex flex-row items-center justify-between shrink-0">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2 text-blue-400">
                <Activity className="w-4 h-4" /> Thermal Registry
              </CardTitle>
              <Badge variant="outline" className="text-[9px] bg-red-500/10 text-red-500 border-red-500/20 px-2">
                {locations?.length || 0} SECTORS
              </Badge>
            </CardHeader>
            <CardContent className="p-0 flex-1 overflow-hidden">
              <ScrollArea className="h-full">
                <div className="p-4 space-y-3">
                  {locations?.map((loc) => (
                    <div 
                      key={loc.id} 
                      onClick={() => { setSelectedLocation(loc); setEvacuationPlan(null); }}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer group relative overflow-hidden ${selectedLocation?.id === loc.id ? 'bg-red-600/10 border-red-500/40 shadow-inner' : 'bg-white/[0.03] border-white/5 hover:bg-white/[0.07]'}`}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[8px] font-mono opacity-40 uppercase tracking-widest">{loc.detectionTime || 'Real-Time'}</span>
                        <Badge className={`text-[9px] font-black px-2 py-0.5 ${loc.ai?.classification === 'CRITICAL' ? 'bg-red-600' : 'bg-orange-600'}`}>
                          {loc.ai?.classification || 'ANALYZING'}
                        </Badge>
                      </div>
                      <h4 className="text-[12px] font-bold truncate mb-2">{loc.name}</h4>
                      <div className="flex gap-4 mb-2 text-[10px] font-mono opacity-80">
                        <div className="flex items-center gap-1.5"><Thermometer className="w-3 h-3 text-red-500" /> {loc.weather?.temp?.toFixed(1) || '--'}°C</div>
                        <div className="flex items-center gap-1.5"><Wind className="w-3 h-3 text-blue-400" /> {loc.weather?.wind?.toFixed(0) || '--'} km/h</div>
                      </div>
                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5">
                        <span className="text-[8px] opacity-40 uppercase font-bold tracking-widest flex items-center gap-1.5"><Clock className="w-2.5 h-2.5" /> {loc.detectionTime || 'Now'}</span>
                        <span className="text-[8px] font-black text-red-500">{loc.intensity}% HEAT</span>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="col-span-12 lg:col-span-6 flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
          <Card className="aspect-square bg-white/[0.02] border-white/5 overflow-hidden relative shadow-2xl rounded-3xl shrink-0">
            <GisMap 
              locations={locations || []} 
              hotspots={hotspots || []} 
              populationZones={[]}
              evacuationPlan={evacuationPlan}
              onLocationSelect={(loc) => { setSelectedLocation(loc); setEvacuationPlan(null); }}
              selectedLocation={selectedLocation}
              simSpreadRadius={spreadRadius}
            />
          </Card>
          
          <Card className="bg-white/[0.02] border-white/5 rounded-3xl overflow-hidden mt-6">
            <CardHeader className="p-4 py-3 border-b border-white/5">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] flex items-center gap-2 text-red-500">
                <ShieldAlert className="w-4 h-4" /> Tactical Stream
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="p-4 space-y-2">
                {alerts?.map((alert) => (
                  <div key={alert.id} className="flex gap-4 text-[10px] p-3 rounded-2xl bg-red-500/5 border border-red-500/10 items-start">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                    <div className="flex-1">
                      <div className="flex justify-between mb-1 opacity-60 font-mono uppercase text-[8px]">
                        <span>Automated Alert</span>
                        <span>{new Date(alert.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-white/80 leading-relaxed font-bold">{alert.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="col-span-12 lg:col-span-3 flex flex-col gap-6 overflow-hidden">
          <Card className="bg-white/[0.02] border-white/5 flex-1 shadow-2xl backdrop-blur-md rounded-3xl overflow-hidden flex flex-col">
            <Tabs defaultValue="analysis" className="flex-1 flex flex-col">
              <TabsList className="bg-white/5 w-full rounded-none h-12 border-b border-white/5">
                <TabsTrigger value="analysis" className="flex-1 text-[10px] font-black uppercase tracking-widest">Intelligence</TabsTrigger>
                <TabsTrigger value="simulator" className="flex-1 text-[10px] font-black uppercase tracking-widest">Scenario Sim</TabsTrigger>
                <TabsTrigger value="environment" className="flex-1 text-[10px] font-black uppercase tracking-widest">Live Feed</TabsTrigger>
              </TabsList>
              
              <TabsContent value="analysis" className="flex-1 overflow-hidden m-0 p-0">
                <ScrollArea className="h-full">
                  <div className="p-6 space-y-6">
                    {selectedLocation ? (
                      <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-6">
                        <div className="space-y-4">
                          <h3 className="text-xl font-black uppercase tracking-tight">{selectedLocation.name}</h3>
                          <div className="space-y-2">
                            <div className="flex justify-between text-[10px] uppercase font-black opacity-60">
                              <span>AI Risk Probability</span>
                              <span className="text-red-500">{selectedLocation.ai?.riskScore || 0}%</span>
                            </div>
                            <Progress value={selectedLocation.ai?.riskScore || 0} className="h-2 bg-white/5" />
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h5 className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.3em] border-b border-white/5 pb-2 flex items-center gap-2">
                            <Brain className="w-3.5 h-3.5 text-purple-500" /> Explainable AI Factors
                          </h5>
                          <div className="space-y-2">
                            {selectedLocation.ai?.contributingFactors?.map((f: string, i: number) => (
                              <div key={i} className="flex items-center justify-between text-[10px] p-3 rounded-2xl bg-white/[0.04] border border-white/5 font-bold group">
                                <div className="flex items-center gap-3">
                                  <div className="w-1.5 h-1.5 rounded-full bg-red-600 shadow-[0_0_5px_red]" />
                                  <span className="opacity-90">{f}</span>
                                </div>
                                <Info className="w-3 h-3 opacity-0 group-hover:opacity-40 transition-opacity" />
                              </div>
                            ))}
                          </div>
                        </div>

                        {evacuationPlan ? (
                          <div className="p-4 rounded-2xl bg-green-500/10 border border-green-500/20 space-y-3 animate-in zoom-in-95">
                            <div className="flex items-center justify-between">
                              <h6 className="text-[9px] font-black uppercase text-green-500 flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> Tactical Path Active</h6>
                              <Badge variant="outline" className="text-[8px] border-green-500/30 text-green-500">{evacuationPlan.riskLevel}</Badge>
                            </div>
                            <div className="space-y-1">
                              <p className="text-[12px] font-black text-white">{evacuationPlan.safeZoneName}</p>
                              <p className="text-[9px] text-green-400 font-bold uppercase tracking-widest">{evacuationPlan.distance} • {evacuationPlan.estimatedTime}</p>
                            </div>
                            <Separator className="bg-green-500/20" />
                            <p className="text-[9px] leading-relaxed italic opacity-80">{evacuationPlan.aiReasoning}</p>
                          </div>
                        ) : (
                          <Button 
                            className="w-full h-12 bg-white text-black hover:bg-white/90 font-black uppercase tracking-widest text-[10px] rounded-2xl shadow-xl transition-all"
                            onClick={handleEvacuationPlan}
                            disabled={isPlanning}
                          >
                            {isPlanning ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Navigation className="w-4 h-4 mr-2" />}
                            Run Evacuation AI
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-40 opacity-10 flex flex-col items-center">
                        <Activity className="w-12 h-12 mb-4 animate-pulse" />
                        <p className="text-[9px] uppercase font-black tracking-[0.3em]">Select Sector for Telemetry</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="simulator" className="flex-1 overflow-hidden m-0 p-0">
                <ScrollArea className="h-full">
                  <div className="p-6 space-y-8">
                    <div className="space-y-4">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                        <SlidersHorizontal className="w-4 h-4" /> Parameter Simulation
                      </h4>
                      <p className="text-[9px] opacity-60 leading-relaxed italic">Modify variables to predict potential risk expansion.</p>
                    </div>

                    <div className="space-y-6">
                      <div className="space-y-3">
                        <div className="flex justify-between text-[10px] font-black uppercase">
                          <span>Temperature</span>
                          <span className="text-red-500">{simValues.temp}°C</span>
                        </div>
                        <Slider 
                          value={[simValues.temp]} 
                          onValueChange={([v]) => setSimValues(s => ({...s, temp: v}))}
                          max={50} step={1}
                        />
                      </div>
                      <div className="space-y-3">
                        <div className="flex justify-between text-[10px] font-black uppercase">
                          <span>Wind Speed</span>
                          <span className="text-blue-400">{simValues.wind} km/h</span>
                        </div>
                        <Slider 
                          value={[simValues.wind]} 
                          onValueChange={([v]) => setSimValues(s => ({...s, wind: v}))}
                          max={100} step={1}
                        />
                      </div>
                      <div className="space-y-3">
                        <div className="flex justify-between text-[10px] font-black uppercase">
                          <span>Humidity</span>
                          <span className="text-orange-400">{simValues.humidity}%</span>
                        </div>
                        <Slider 
                          value={[simValues.humidity]} 
                          onValueChange={([v]) => setSimValues(s => ({...s, humidity: v}))}
                          max={100} step={1}
                        />
                      </div>
                    </div>

                    <Button 
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12 rounded-2xl text-[10px] font-black uppercase tracking-widest"
                      onClick={handleRunSimulation}
                      disabled={isSimulating}
                    >
                      {isSimulating ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Brain className="w-4 h-4 mr-2" />}
                      Recalculate Probability
                    </Button>

                    {simResult && (
                      <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-4 animate-in slide-in-from-bottom-4">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-black uppercase">Simulated Risk</span>
                          <Badge className={simResult.classification === 'CRITICAL' ? 'bg-red-600' : 'bg-orange-600'}>
                            {simResult.classification}
                          </Badge>
                        </div>
                        <div className="space-y-2">
                          <Progress value={simResult.riskScore} className="h-2" />
                          <p className="text-[24px] font-black tracking-tighter">{simResult.riskScore}%</p>
                        </div>
                        <div className="space-y-2">
                          <p className="text-[8px] font-black uppercase opacity-40">Primary Drivers</p>
                          <div className="flex flex-wrap gap-2">
                            {simResult.contributingFactors.map((f: string, i: number) => (
                              <Badge key={i} variant="outline" className="text-[8px] border-white/10">{f}</Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="environment" className="flex-1 overflow-hidden m-0 p-0">
                <ScrollArea className="h-full">
                  <div className="p-6 space-y-8">
                    {selectedLocation ? (
                      <div className="space-y-8">
                        <div className="space-y-4">
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                            <Radio className="w-4 h-4" /> Live Environment Feed
                          </h4>
                          <p className="text-[9px] opacity-60 leading-relaxed font-bold">Asynchronous OpenWeather Stream for {selectedLocation.name}.</p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/5 space-y-2">
                            <Thermometer className="w-4 h-4 text-red-500" />
                            <p className="text-[8px] font-black uppercase opacity-40">Ambient Temp</p>
                            <p className="text-xl font-black">{selectedLocation.weather?.temp?.toFixed(1)}°C</p>
                          </div>
                          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/5 space-y-2">
                            <Wind className="w-4 h-4 text-blue-400" />
                            <p className="text-[8px] font-black uppercase opacity-40">Wind Velocity</p>
                            <p className="text-xl font-black">{selectedLocation.weather?.wind?.toFixed(1)} km/h</p>
                          </div>
                          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/5 space-y-2">
                            <Droplets className="w-4 h-4 text-orange-400" />
                            <p className="text-[8px] font-black uppercase opacity-40">Humidity</p>
                            <p className="text-xl font-black">{selectedLocation.weather?.humidity}%</p>
                          </div>
                          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/5 space-y-2">
                            <CloudRain className="w-4 h-4 text-purple-400" />
                            <p className="text-[8px] font-black uppercase opacity-40">Condition</p>
                            <p className="text-[12px] font-black uppercase">{selectedLocation.weather?.condition || 'CLEAR'}</p>
                          </div>
                        </div>

                        <div className="p-5 rounded-2xl bg-blue-500/5 border border-blue-500/10 space-y-4">
                          <div className="flex items-center gap-2 text-[10px] font-black uppercase text-blue-400">
                             <Zap className="w-4 h-4" /> Tactical Assessment
                          </div>
                          <p className="text-[11px] leading-relaxed opacity-80 italic">
                            Current atmospheric conditions indicate {selectedLocation.weather?.humidity < 20 ? 'EXTREME' : 'MODERATE'} moisture deficit. Wind vectors suggest dynamic fire spread potential in the next 6-hour window.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-40 opacity-10 flex flex-col items-center">
                        <Sun className="w-12 h-12 mb-4 animate-pulse" />
                        <p className="text-[9px] uppercase font-black tracking-[0.3em]">Awaiting Target Selection</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </Card>
        </div>
      </main>
      
      <footer className="h-10 border-t border-white/5 bg-black/80 px-6 flex items-center justify-between text-[9px] text-muted-foreground font-mono uppercase tracking-[0.2em] backdrop-blur-xl shrink-0">
        <div className="flex items-center gap-10">
          <span className="flex items-center gap-2.5 font-bold"><div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> Satellite Telemetry Active</span>
          <span className="flex items-center gap-2.5 font-bold"><div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" /> Environmental Feed Ready</span>
          <span className="flex items-center gap-2.5 font-bold"><div className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse" /> Gemini Tactical Engine Ready</span>
        </div>
        <div className="opacity-30 text-[8px] tracking-[0.6em] font-black">FireMind Tactical Suite v2.0</div>
      </footer>
    </div>
  );
}
