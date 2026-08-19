
"use client";

import React, { useState, useMemo, useRef } from 'react';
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
  Activity,
  Navigation,
  AlertTriangle,
  Database,
  ChevronLeft,
  Download,
  Crosshair,
  Clock,
  Zap,
  TrendingUp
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
import type { GisMapHandle } from '@/components/GisMap';
import { jsPDF } from 'jspdf';
import { motion, AnimatePresence } from 'framer-motion';

const GisMap = dynamic(() => import('@/components/GisMap'), { 
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center justify-center h-full opacity-40 bg-black/20 backdrop-blur-md rounded-3xl">
      <MapIcon className="w-16 h-16 mb-4 animate-pulse text-red-500" />
      <p className="font-headline font-bold uppercase tracking-[0.2em] text-xs text-white text-center">Satellite Uplink Initializing...</p>
    </div>
  )
});

export default function MissionControlDashboard() {
  const db = useFirestore();
  const { toast } = useToast();
  const mapRef = useRef<GisMapHandle>(null);
  const [selectedLocation, setSelectedLocation] = useState<any>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isPlanning, setIsPlanning] = useState(false);
  const [evacuationPlan, setEvacuationPlan] = useState<EvacuationOutput | null>(null);

  const [simValues, setSimValues] = useState({ temp: 35, humidity: 15, wind: 25 });
  const [simResult, setSimResult] = useState<any>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const spreadRadius = useMemo(() => {
    const base = 2.0;
    const tempFactor = Math.max(0, (simValues.temp - 20) * 0.15);
    const windFactor = simValues.wind * 0.08;
    const humidityFactor = Math.max(0, (50 - simValues.humidity) * 0.05);
    return Math.max(1.0, Math.min(10.0, base + tempFactor + windFactor + humidityFactor));
  }, [simValues]);

  const locationsQuery = useMemoFirebase(() => query(collection(db, 'locations'), orderBy('intensity', 'desc')), [db]);
  const { data: locations } = useCollection(locationsQuery);

  const hotspotsQuery = useMemoFirebase(() => collection(db, 'hotspots'), [db]);
  const { data: hotspots } = useCollection(hotspotsQuery);

  const alertsQuery = useMemoFirebase(() => query(collection(db, 'alerts'), orderBy('timestamp', 'desc'), limit(15)), [db]);
  const { data: alerts } = useCollection(alertsQuery);

  const handleRunSimulation = async () => {
    setIsSimulating(true);
    try {
      const result = await predictWildfireRisk({
        temperature: simValues.temp,
        humidity: simValues.humidity,
        windSpeed: simValues.wind,
        vegetationCondition: 'Critical',
        rainfall: 0,
      });
      setSimResult(result);
      toast({ title: "Simulation Optimized", description: `Spread Velocity: ${result.estimatedSpreadTime}` });
    } catch (e) {
      toast({ variant: "destructive", title: "Simulation Interrupted" });
    } finally {
      setIsSimulating(false);
    }
  };

  const handleDownloadReport = async () => {
    if (!selectedLocation) return;
    toast({ title: "Generating Mission Report", description: "Assembling tactical brief..." });

    try {
      const doc = new jsPDF('p', 'mm', 'a4');
      const mapImage = mapRef.current?.getScreenshot();
      const risk = simResult || selectedLocation.ai;
      const riskColor = risk?.riskScore > 70 ? [220, 38, 38] : risk?.riskScore > 40 ? [234, 179, 8] : [34, 197, 94];

      // Professional Tactical Header
      doc.setFillColor(10, 10, 12);
      doc.rect(0, 0, 210, 50, 'F');
      doc.setFillColor(riskColor[0], riskColor[1], riskColor[2]);
      doc.rect(10, 10, 2, 30, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(26);
      doc.setFont("helvetica", "bold");
      doc.text("FIREMIND", 20, 28);
      doc.setFontSize(10);
      doc.text("TACTICAL MISSION BRIEFING // GLOBAL DEFENSE UNIT", 20, 38);

      // Section: Mission Intel
      doc.setFillColor(245, 245, 247);
      doc.rect(10, 60, 190, 45, 'F');
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(14);
      doc.text(selectedLocation.name.toUpperCase(), 15, 75);
      doc.setFontSize(10);
      doc.text(`COORDINATES: ${selectedLocation.latitude.toFixed(4)}, ${selectedLocation.longitude.toFixed(4)}`, 15, 82);
      doc.text(`RISK CLASSIFICATION: ${risk?.classification || 'UNKNOWN'}`, 15, 87);
      doc.text(`SPREAD ESTIMATE: ${risk?.estimatedSpreadTime || 'N/A'}`, 15, 92);
      
      // Satellite Visuals
      if (mapImage) {
        doc.setFillColor(0, 0, 0);
        doc.rect(10, 115, 190, 85, 'F');
        doc.addImage(mapImage, 'PNG', 10, 115, 190, 85);
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(8);
        doc.text("TARGET SECTOR VISUAL - SATELLITE VIIRS NRT", 15, 122);
      }

      // Evacuation Reasoning
      if (evacuationPlan) {
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(12);
        doc.text("THERMAL-AWARE ROUTING LOGIC", 15, 215);
        doc.setFontSize(9);
        const splitText = doc.splitTextToSize(evacuationPlan.aiReasoning, 180);
        doc.text(splitText, 15, 222);
      }

      doc.save(`FIREMIND_MISSION_REPORT_${selectedLocation.id}.pdf`);
      toast({ title: "Report Ready", description: "Tactical brief saved to device." });
    } catch (err) {
      toast({ variant: "destructive", title: "Report Generation Failed" });
    }
  };

  const handleSeedSnapshot = async () => {
    setIsSeeding(true);
    try {
      await seedDemoData(db);
      toast({ title: "Snapshot Synced", description: "Global thermal registry updated." });
    } catch (e) {
      toast({ variant: "destructive", title: "Seeding Failed" });
    } finally {
      setIsSeeding(false);
    }
  };

  const handleGlobalSync = async () => {
    setIsSyncing(true);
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
        batch.set(hsRef, { ...point, id: `hs-${point.id}`, locationId: point.id, isActive: true });
      });
      await batch.commit();
      toast({ title: "Live Satellite Sync Complete" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Global Sync Interrupted" });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleEvacuationPlan = async () => {
    if (!selectedLocation) return;
    setIsPlanning(true);
    try {
      const hotspotsForAI = hotspots?.map(h => ({ 
        lat: h.latitude, 
        lng: h.longitude,
        intensity: h.intensity || 50
      })) || [];
      
      const plan = await generateEvacuationRoute({
        origin: { lat: selectedLocation.latitude, lng: selectedLocation.longitude, name: selectedLocation.name },
        hotspots: hotspotsForAI
      });
      setEvacuationPlan(plan);
      toast({ title: "Thermal Avoidance Routing Active" });
    } catch (e) {
      toast({ variant: "destructive", title: "Routing Logic Failed" });
    } finally {
      setIsPlanning(false);
    }
  };

  return (
    <div className="h-screen bg-[#050506] text-white flex flex-col font-body overflow-hidden">
      <header className="relative z-50 h-16 glass-bubble m-4 mb-2 rounded-[2rem] flex items-center justify-between px-6 border border-white/10 shrink-0 shadow-2xl">
        <div className="flex items-center gap-4">
          <Link href="/" className="hover:opacity-70 transition-opacity">
            <div className="bg-white/10 p-2 rounded-full backdrop-blur-md border border-white/10">
              <ChevronLeft className="w-4 h-4 text-white/50" />
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <div className="bg-red-600 p-2 rounded-xl shadow-[0_0_20px_rgba(220,38,38,0.4)]">
              <Flame className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-xl font-black tracking-tighter uppercase font-headline hidden sm:block text-transparent bg-clip-text bg-gradient-to-r from-white to-white/60">FIREMIND OPS</h1>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            className="h-10 rounded-full text-[10px] font-black uppercase tracking-widest px-6 glass-bubble border-white/5 hidden md:flex"
            onClick={handleSeedSnapshot}
            disabled={isSeeding}
          >
            <Database className={`w-3.5 h-3.5 mr-2 ${isSeeding ? 'animate-spin' : ''}`} />
            Snapshot
          </Button>
          <Button 
            className={`h-10 rounded-full text-[10px] font-black uppercase tracking-widest px-6 ${isSyncing ? 'bg-blue-900 animate-pulse' : 'bg-blue-600 hover:bg-blue-700'} shadow-lg`}
            onClick={handleGlobalSync}
            disabled={isSyncing}
          >
            {isSyncing ? <RefreshCw className="w-3.5 h-3.5 mr-2 animate-spin" /> : <Radio className="w-3.5 h-3.5 mr-2" />}
            Sync Link
          </Button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full px-4 grid grid-cols-12 gap-4 overflow-hidden mb-4">
        
        {/* Left Sidebar: Thermal Registry */}
        <div className="col-span-12 lg:col-span-3 flex flex-col h-[30%] lg:h-full overflow-hidden order-2 lg:order-1">
          <Card className="glass-bubble rounded-[2.5rem] flex-1 flex flex-col overflow-hidden border-white/10 shadow-xl">
            <CardHeader className="p-5 border-b border-white/5 bg-white/5 shrink-0">
              <div className="flex items-center justify-between">
                <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2 text-blue-400">
                  <Activity className="w-4 h-4" /> Thermal Registry
                </CardTitle>
                <Badge className="bg-red-500/20 text-red-500 border-red-500/30 text-[9px] rounded-full px-3">
                  {locations?.length || 0} SECTORS
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0 flex-1 overflow-hidden">
              <ScrollArea className="h-full">
                <div className="p-4 space-y-3">
                  {locations?.map((loc) => (
                    <motion.div 
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      key={loc.id} 
                      onClick={() => { setSelectedLocation(loc); setEvacuationPlan(null); setSimResult(null); }}
                      className={`p-4 rounded-[2rem] border transition-all cursor-pointer relative overflow-hidden glass-bubble-hover ${selectedLocation?.id === loc.id ? 'bg-red-600/20 border-red-500/50 ring-1 ring-red-500/50' : 'bg-white/5 border-white/5'}`}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[8px] font-mono opacity-40 uppercase tracking-widest">{loc.detectionTime}</span>
                        <div className={`w-2 h-2 rounded-full ${loc.ai?.riskScore > 75 ? 'bg-red-500 animate-pulse neon-glow-red' : 'bg-green-500'}`} />
                      </div>
                      <h4 className="text-[12px] font-black truncate mb-2 uppercase tracking-tight">{loc.name}</h4>
                      <div className="flex gap-4 text-[10px] font-mono opacity-60">
                        <div className="flex items-center gap-1.5"><Wind className="w-3.5 h-3.5 text-blue-400" /> {loc.weather?.wind?.toFixed(0)}KM</div>
                        <div className="flex items-center gap-1.5"><Thermometer className="w-3.5 h-3.5 text-red-500" /> {loc.weather?.temp?.toFixed(0)}°C</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Center: Map Hub */}
        <div className="col-span-12 lg:col-span-6 flex flex-col gap-4 h-[40%] lg:h-full overflow-hidden order-1 lg:order-2">
          <div className="flex-1 glass-bubble rounded-[3rem] overflow-hidden border-2 border-white/10 relative shadow-2xl">
            <GisMap 
              ref={mapRef}
              locations={locations || []} 
              hotspots={hotspots || []} 
              populationZones={[]}
              evacuationPlan={evacuationPlan}
              onLocationSelect={(loc) => { setSelectedLocation(loc); setEvacuationPlan(null); setSimResult(null); }}
              selectedLocation={selectedLocation}
              simSpreadRadius={spreadRadius}
            />
          </div>
          
          <Card className="h-40 glass-bubble rounded-[2.5rem] overflow-hidden hidden lg:flex flex-col border-white/10 shrink-0">
            <CardHeader className="p-4 border-b border-white/5 bg-white/5 shrink-0">
              <CardTitle className="text-[9px] font-black uppercase tracking-[0.3em] flex items-center gap-2 text-red-500">
                <ShieldAlert className="w-3.5 h-3.5" /> Tactical Intel Stream
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 flex-1 overflow-hidden">
              <ScrollArea className="h-full">
                <div className="p-4 space-y-2">
                  {alerts?.map((alert) => (
                    <div key={alert.id} className="flex gap-4 text-[10px] p-3 rounded-2xl bg-white/5 border border-white/5 items-center">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                      <p className="text-white/80 font-bold truncate tracking-tight">{alert.message}</p>
                      <span className="ml-auto text-[8px] opacity-30 font-mono">{new Date(alert.timestamp).toLocaleTimeString()}</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Right Panel: AI & Simulation */}
        <div className="col-span-12 lg:col-span-3 flex flex-col h-[30%] lg:h-full overflow-hidden order-3 lg:order-3">
          <Card className="glass-bubble rounded-[2.5rem] flex-1 overflow-hidden flex flex-col border-white/10 shadow-xl">
            <Tabs defaultValue="analysis" className="flex-1 flex flex-col overflow-hidden">
              <TabsList className="bg-white/5 w-full rounded-none h-14 border-b border-white/10 p-2 shrink-0">
                <TabsTrigger value="analysis" className="flex-1 text-[10px] font-black uppercase tracking-widest rounded-full data-[state=active]:bg-white/10 data-[state=active]:text-red-500">Mission Intel</TabsTrigger>
                <TabsTrigger value="simulator" className="flex-1 text-[10px] font-black uppercase tracking-widest rounded-full data-[state=active]:bg-white/10 data-[state=active]:text-blue-500">Spread Simulator</TabsTrigger>
              </TabsList>
              
              <TabsContent value="analysis" className="flex-1 overflow-hidden m-0 p-0">
                <ScrollArea className="h-full">
                  <div className="p-6 space-y-6">
                    {selectedLocation ? (
                      <div className="space-y-6">
                        <div className="space-y-3">
                          <h3 className="text-lg font-black uppercase tracking-tighter border-l-4 border-red-600 pl-4 leading-none">{selectedLocation.name}</h3>
                          <div className="grid grid-cols-2 gap-2 text-[8px] font-mono opacity-40 uppercase tracking-widest">
                            <span>LAT: {selectedLocation.latitude.toFixed(4)}°</span>
                            <span>LNG: {selectedLocation.longitude.toFixed(4)}°</span>
                          </div>
                        </div>

                        <div className="glass-bubble p-5 rounded-[2rem] border-white/5 space-y-4">
                           <div className="flex justify-between text-[10px] uppercase font-black tracking-[0.2em]">
                              <span className="text-muted-foreground">Tactical Risk Index</span>
                              <span className={selectedLocation.ai?.riskScore > 70 ? 'text-red-500' : 'text-blue-400'}>
                                {simResult?.riskScore || selectedLocation.ai?.riskScore || 0}%
                              </span>
                            </div>
                            <Progress value={simResult?.riskScore || selectedLocation.ai?.riskScore || 0} className="h-2 bg-white/10 rounded-full" />
                            
                            {(simResult?.estimatedSpreadTime || selectedLocation.ai?.estimatedSpreadTime) && (
                              <div className="flex items-center gap-2 text-[9px] font-black text-blue-400 uppercase tracking-widest pt-2">
                                <Clock className="w-3.5 h-3.5" /> 
                                Spread Time: {simResult?.estimatedSpreadTime || selectedLocation.ai?.estimatedSpreadTime}
                              </div>
                            )}
                        </div>

                        <div className="space-y-4">
                          <h5 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] flex items-center gap-2">
                            <Brain className="w-4 h-4 text-purple-500" /> Neural Analysis
                          </h5>
                          <div className="grid gap-2">
                            {(simResult?.contributingFactors || selectedLocation.ai?.contributingFactors)?.map((f: string, i: number) => (
                              <div key={i} className="text-[9px] p-3 rounded-[1.5rem] bg-white/5 border border-white/5 font-bold leading-relaxed flex items-start gap-3">
                                <Zap className="w-3 h-3 text-red-500 mt-0.5" />
                                {f}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="grid gap-3 pt-4">
                          <Button 
                            className="h-12 bg-white text-black hover:bg-white/90 font-black uppercase tracking-widest text-[9px] rounded-2xl shadow-xl w-full"
                            onClick={handleEvacuationPlan}
                            disabled={isPlanning}
                          >
                            {isPlanning ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Navigation className="w-4 h-4 mr-2" />}
                            Plan Evacuation (Thermal Aware)
                          </Button>
                          <Button 
                            variant="ghost"
                            className="h-12 glass-bubble border-white/10 hover:bg-white/10 font-black uppercase tracking-widest text-[9px] rounded-2xl text-white w-full"
                            onClick={handleDownloadReport}
                          >
                            <Download className="w-4 h-4 mr-2" />
                            Download Mission Brief
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-20 opacity-20 flex flex-col items-center justify-center h-full space-y-6">
                        <Activity className="w-16 h-16" />
                        <p className="text-[10px] uppercase font-black tracking-[0.5em]">Awaiting Satellite Telemetry</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="simulator" className="flex-1 overflow-hidden m-0 p-0">
                <ScrollArea className="h-full">
                  <div className="p-6 space-y-8">
                    <div className="glass-bubble p-6 rounded-[2.5rem] border-white/10 space-y-8">
                      <div className="space-y-4">
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-red-500/80">
                          <span>Thermal Index</span>
                          <span>{simValues.temp}°C</span>
                        </div>
                        <Slider value={[simValues.temp]} onValueChange={([v]) => setSimValues(s => ({...s, temp: v}))} max={50} step={1} className="py-2" />
                      </div>
                      <div className="space-y-4">
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-blue-400/80">
                          <span>Wind Velocity</span>
                          <span>{simValues.wind} km/h</span>
                        </div>
                        <Slider value={[simValues.wind]} onValueChange={([v]) => setSimValues(s => ({...s, wind: v}))} max={100} step={1} className="py-2" />
                      </div>
                      <div className="space-y-4">
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-green-500/80">
                          <span>Humidity Deficit</span>
                          <span>{simValues.humidity}%</span>
                        </div>
                        <Slider value={[simValues.humidity]} onValueChange={([v]) => setSimValues(s => ({...s, humidity: v}))} max={100} step={1} className="py-2" />
                      </div>
                    </div>

                    {simResult && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }} 
                        animate={{ opacity: 1, y: 0 }}
                        className="glass-bubble p-4 rounded-2xl border-blue-500/20 space-y-2"
                      >
                         <div className="text-[9px] font-black uppercase text-blue-400 tracking-widest flex items-center gap-2">
                           <ShieldAlert className="w-3.5 h-3.5" /> Simulation Result
                         </div>
                         <p className="text-[10px] font-bold text-white/80">{simResult.estimatedSpreadTime}</p>
                      </motion.div>
                    )}

                    <Button 
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white h-16 rounded-[2rem] text-[10px] font-black uppercase tracking-widest shadow-2xl transition-transform active:scale-95"
                      onClick={handleRunSimulation}
                      disabled={isSimulating}
                    >
                      {isSimulating ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Brain className="w-4 h-4 mr-2" />}
                      Predict Spread Vectors
                    </Button>
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </Card>
        </div>
      </main>
      
      <footer className="h-10 glass-bubble mx-4 mb-4 rounded-full px-6 flex items-center justify-between text-[9px] text-muted-foreground font-mono uppercase tracking-[0.2em] shrink-0 border border-white/5 shadow-lg">
        <div className="flex items-center gap-6">
          <span className="flex items-center gap-2 text-green-500/50"><div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> SATELLITE LINK ACTIVE</span>
          <span className="flex items-center gap-2 text-blue-500/50"><div className="w-1.5 h-1.5 rounded-full bg-blue-500" /> NEURAL CORE ONLINE</span>
        </div>
        <div className="opacity-30 font-black italic tracking-tighter">FIREMIND COMMAND SYSTEM v2.5 // THERMAL AVOIDANCE MODULE ACTIVE</div>
      </footer>
    </div>
  );
}
