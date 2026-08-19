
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
  Download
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
    <div className="flex flex-col items-center justify-center h-full opacity-40 bg-[#0a0a0b]">
      <MapIcon className="w-16 h-16 mb-4 animate-pulse text-red-500" />
      <p className="font-headline font-bold uppercase tracking-[0.2em] text-xs text-white text-center">Initializing 3D Satellite Link...</p>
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
      toast({ variant: "destructive", title: "Simulation Error" });
    } finally {
      setIsSimulating(false);
    }
  };

  const handleDownloadReport = async () => {
    if (!selectedLocation) return;
    
    toast({ title: "Generating Tactical Report", description: "Assembling mission intelligence..." });

    try {
      const doc = new jsPDF('p', 'mm', 'a4');
      const mapImage = mapRef.current?.getScreenshot();
      const risk = simResult || selectedLocation.ai;
      const riskColor = risk?.riskScore > 70 ? [220, 38, 38] : risk?.riskScore > 40 ? [234, 179, 8] : [34, 197, 94];

      doc.setFillColor(10, 10, 12);
      doc.rect(0, 0, 210, 50, 'F');
      
      doc.setFillColor(riskColor[0], riskColor[1], riskColor[2]);
      doc.rect(10, 10, 2, 30, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(26);
      doc.setFont("helvetica", "bold");
      doc.text("FIREMIND", 20, 28);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(150, 150, 150);
      doc.text("TACTICAL MISSION BRIEFING // V2.0.4", 20, 38);
      
      doc.setFontSize(8);
      doc.text(`UID: ${selectedLocation.id.toUpperCase()}`, 190, 18, { align: 'right' });
      doc.text(`TIMESTAMP: ${new Date().toISOString()}`, 190, 24, { align: 'right' });
      doc.text(`SECURITY: CLASSIFIED`, 190, 30, { align: 'right' });

      doc.setFillColor(245, 245, 247);
      doc.rect(10, 60, 190, 35, 'F');
      
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(selectedLocation.name.toUpperCase(), 15, 75);
      
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 100, 100);
      doc.text(`LATITUDE: ${selectedLocation.latitude.toFixed(6)}`, 15, 83);
      doc.text(`LONGITUDE: ${selectedLocation.longitude.toFixed(6)}`, 15, 89);

      doc.setFillColor(230, 230, 235);
      doc.rect(140, 65, 55, 25, 'F');
      doc.setTextColor(riskColor[0], riskColor[1], riskColor[2]);
      doc.setFontSize(22);
      doc.setFont("helvetica", "bold");
      doc.text(`${risk?.riskScore || 0}%`, 167.5, 83, { align: 'center' });
      doc.setFontSize(8);
      doc.text(risk?.classification?.toUpperCase() || "PENDING", 167.5, 88, { align: 'center' });

      doc.setTextColor(10, 10, 12);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text("TARGET SECTOR VISUAL", 10, 105);
      
      if (mapImage) {
        doc.setDrawColor(200, 200, 200);
        doc.rect(9.5, 109.5, 191, 81);
        doc.addImage(mapImage, 'PNG', 10, 110, 190, 80);
      }

      let yPos = 205;
      
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text("ATMOSPHERIC METRICS", 15, yPos);
      doc.setFont("helvetica", "normal");
      doc.text(`Temperature: ${selectedLocation.weather?.temp?.toFixed(1) || '--'}°C`, 15, yPos + 8);
      doc.text(`Humidity: ${selectedLocation.weather?.humidity || '--'}%`, 15, yPos + 15);
      doc.text(`Wind Speed: ${selectedLocation.weather?.wind?.toFixed(1) || '--'} km/h`, 15, yPos + 22);

      doc.save(`FIREMIND_BRIEF_${selectedLocation.name.replace(/\s/g, '_')}_${Date.now()}.pdf`);
      toast({ title: "Report Ready", description: "Tactical briefing saved to device." });
    } catch (err) {
      console.error(err);
      toast({ variant: "destructive", title: "Report Error" });
    }
  };

  const handleSeedSnapshot = async () => {
    setIsSeeding(true);
    try {
      await seedDemoData(db);
      toast({ title: "Snapshot Ready", description: "Global thermal incidents synchronized." });
    } catch (e: any) {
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
        batch.set(hsRef, {
          id: `hs-${point.id}`,
          locationId: point.id,
          latitude: point.latitude,
          longitude: point.longitude,
          intensity: point.intensity,
          isActive: true,
          detectionTime: point.detectionTime
        });
      });

      await batch.commit();
      toast({ title: "Satellite Sync Ready" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Sync Failed" });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleEvacuationPlan = async () => {
    if (!selectedLocation) return;
    setIsPlanning(true);
    try {
      const hotspotsForAI = hotspots?.map(h => ({ lat: h.latitude, lng: h.longitude })) || [];
      const plan = await generateEvacuationRoute({
        origin: { lat: selectedLocation.latitude, lng: selectedLocation.longitude, name: selectedLocation.name },
        hotspots: hotspotsForAI
      });
      setEvacuationPlan(plan);
      toast({ title: "Tactical Routes Ready" });
    } catch (e) {
      toast({ variant: "destructive", title: "Planning Failed" });
    } finally {
      setIsPlanning(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050506] text-white flex flex-col font-body overflow-hidden">
      <header className="border-b border-white/5 bg-black/80 backdrop-blur-2xl sticky top-0 z-50 shrink-0">
        <div className="max-w-[1920px] mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:opacity-70 transition-opacity">
              <ChevronLeft className="w-5 h-5 text-white/50" />
            </Link>
            <div className="bg-red-600 p-1.5 rounded-lg shadow-[0_0_15px_rgba(220,38,38,0.3)]">
              <Flame className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-xl font-black tracking-tighter font-headline uppercase">
              FIREMIND
              <span className="hidden sm:inline-block ml-3 text-[9px] bg-white/5 border border-white/10 px-2 py-0.5 rounded-full font-mono text-muted-foreground">
                OPS v2.0
              </span>
            </h1>
          </div>
          
          <div className="flex items-center gap-3">
            <Button 
              size="sm" 
              variant="outline"
              className="h-8 rounded-lg text-[9px] font-black uppercase tracking-widest px-3 border-white/10 bg-white/5 hover:bg-white/10"
              onClick={handleSeedSnapshot}
              disabled={isSeeding}
            >
              <Database className={`w-3 h-3 mr-2 ${isSeeding ? 'animate-spin' : ''}`} />
              Snapshot
            </Button>
            <Button 
              size="sm" 
              className={`h-8 rounded-lg text-[9px] font-black uppercase tracking-widest px-4 transition-all ${isSyncing ? 'bg-blue-900 animate-pulse' : 'bg-blue-600 hover:bg-blue-700'}`}
              onClick={handleGlobalSync}
              disabled={isSyncing}
            >
              {isSyncing ? <RefreshCw className="w-3 h-3 mr-2 animate-spin" /> : <Radio className="w-3 h-3 mr-2" />}
              {isSyncing ? 'Syncing' : 'Sync Link'}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1920px] mx-auto w-full p-4 grid grid-cols-12 gap-4 lg:h-[calc(100vh-56px)] overflow-hidden">
        
        {/* Left Sidebar: Registry - Slimmer & Darker */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-4 h-full overflow-hidden order-2 lg:order-1">
          <Card className="bg-white/[0.01] border-white/5 flex-1 flex flex-col overflow-hidden rounded-2xl shadow-2xl backdrop-blur-xl border border-white/10">
            <CardHeader className="p-3 border-b border-white/5 flex flex-row items-center justify-between shrink-0 bg-white/[0.02]">
              <CardTitle className="text-[9px] font-black uppercase tracking-[0.2em] flex items-center gap-2 text-blue-400">
                <Activity className="w-3.5 h-3.5" /> Thermal Registry
              </CardTitle>
              <Badge variant="outline" className="text-[8px] bg-red-500/10 text-red-500 border-red-500/20 px-1.5 py-0">
                {locations?.length || 0} Sectors
              </Badge>
            </CardHeader>
            <CardContent className="p-0 flex-1 overflow-hidden">
              <ScrollArea className="h-full">
                <div className="p-3 space-y-2">
                  {locations?.map((loc) => (
                    <motion.div 
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.98 }}
                      key={loc.id} 
                      onClick={() => { setSelectedLocation(loc); setEvacuationPlan(null); setSimResult(null); }}
                      className={`p-3 rounded-xl border transition-all cursor-pointer relative overflow-hidden ${selectedLocation?.id === loc.id ? 'bg-red-600/10 border-red-500/40 shadow-[inset_0_0_20px_rgba(220,38,38,0.1)]' : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.05]'}`}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[7px] font-mono opacity-30 uppercase tracking-widest">{loc.detectionTime}</span>
                        <div className={`w-1 h-1 rounded-full ${loc.ai?.riskScore > 75 ? 'bg-red-500 animate-pulse' : 'bg-green-500'}`} />
                      </div>
                      <h4 className="text-[11px] font-bold truncate mb-1.5 uppercase tracking-tight">{loc.name}</h4>
                      <div className="flex gap-3 text-[9px] font-mono opacity-60">
                        <div className="flex items-center gap-1"><Thermometer className="w-3 h-3 text-red-500/70" /> {loc.weather?.temp?.toFixed(0)}°</div>
                        <div className="flex items-center gap-1"><Wind className="w-3 h-3 text-blue-400/70" /> {loc.weather?.wind?.toFixed(0)}km</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Center: Tactical 3D Map - Perfect Box View */}
        <div className="col-span-12 lg:col-span-6 flex flex-col gap-4 h-full overflow-hidden order-1 lg:order-2">
          <Card className="flex-[4] bg-black/40 border-white/10 overflow-hidden relative shadow-[0_20px_50px_rgba(0,0,0,0.5)] rounded-2xl border-2 group perspective-1000">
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
            {/* 3D HUD Overlays */}
            <div className="absolute top-3 left-3 z-10 pointer-events-none">
              <div className="bg-black/80 backdrop-blur-md border border-white/20 px-3 py-1.5 rounded-lg shadow-2xl">
                <div className="flex items-center gap-2 text-[8px] font-black uppercase tracking-widest text-blue-500">
                  <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-ping" />
                  Live Satellite Stream
                </div>
              </div>
            </div>
          </Card>
          
          <Card className="flex-1 min-h-[8rem] bg-white/[0.01] border-white/5 rounded-2xl overflow-hidden hidden lg:block border border-white/10 shadow-2xl">
            <CardHeader className="p-3 py-1.5 border-b border-white/5 flex flex-row items-center justify-between bg-white/[0.02]">
              <CardTitle className="text-[8px] font-black uppercase tracking-[0.3em] flex items-center gap-2 text-red-500">
                <ShieldAlert className="w-3 h-3" /> Tactical Stream
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-32">
                <div className="p-3 space-y-1.5">
                  {alerts?.slice(0, 4).map((alert) => (
                    <div key={alert.id} className="flex gap-3 text-[9px] p-2 rounded-lg bg-red-500/5 border border-red-500/10 items-center animate-in fade-in duration-500">
                      <AlertTriangle className="w-2.5 h-2.5 text-red-500 shrink-0" />
                      <p className="text-white/70 font-bold truncate tracking-tight">{alert.message}</p>
                      <span className="ml-auto text-[7px] opacity-30 font-mono italic">{new Date(alert.timestamp).toLocaleTimeString()}</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Right Panel: 3D Intelligence Analysis */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-4 h-full overflow-hidden order-3 lg:order-3">
          <Card className="bg-white/[0.01] border-white/10 flex-1 shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-2xl rounded-2xl overflow-hidden flex flex-col border transition-all duration-500 hover:border-white/20">
            <Tabs defaultValue="analysis" className="flex-1 flex flex-col">
              <TabsList className="bg-white/5 w-full rounded-none h-10 border-b border-white/10 p-1">
                <TabsTrigger value="analysis" className="flex-1 text-[8px] font-black uppercase tracking-widest rounded-lg data-[state=active]:bg-white/10 data-[state=active]:text-white">Intel</TabsTrigger>
                <TabsTrigger value="simulator" className="flex-1 text-[8px] font-black uppercase tracking-widest rounded-lg data-[state=active]:bg-white/10 data-[state=active]:text-white">Sim</TabsTrigger>
              </TabsList>
              
              <TabsContent value="analysis" className="flex-1 overflow-hidden m-0 p-0">
                <ScrollArea className="h-full">
                  <div className="p-4 space-y-5">
                    {selectedLocation ? (
                      <div className="space-y-5 animate-in slide-in-from-right-10 duration-500">
                        <div className="space-y-3">
                          <h3 className="text-sm font-black uppercase tracking-tight leading-tight border-l-2 border-red-600 pl-3">{selectedLocation.name}</h3>
                          <div className="bg-black/40 p-4 rounded-xl border border-white/5 shadow-inner relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                              <Brain className="w-12 h-12" />
                            </div>
                            <div className="flex justify-between text-[9px] uppercase font-black mb-2 tracking-widest">
                              <span className="text-muted-foreground">Tactical Risk Probability</span>
                              <span className={selectedLocation.ai?.riskScore > 70 ? 'text-red-500' : 'text-blue-400'}>
                                {simResult?.riskScore || selectedLocation.ai?.riskScore || 0}%
                              </span>
                            </div>
                            <Progress value={simResult?.riskScore || selectedLocation.ai?.riskScore || 0} className="h-1 bg-white/5" />
                          </div>
                        </div>

                        <div className="space-y-3">
                          <h5 className="text-[8px] font-black text-muted-foreground uppercase tracking-[0.3em] flex items-center gap-2">
                            <Activity className="w-3 h-3 text-purple-500" /> Neural insights
                          </h5>
                          <div className="grid gap-2">
                            {(simResult?.contributingFactors || selectedLocation.ai?.contributingFactors)?.map((f: string, i: number) => (
                              <div key={i} className="text-[9px] p-2.5 rounded-lg bg-white/[0.03] border border-white/5 font-bold leading-relaxed shadow-lg flex items-start gap-2">
                                <span className="text-red-600 text-[10px]">›</span>
                                {f}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <Button 
                            className="h-10 bg-white text-black hover:bg-white/90 font-black uppercase tracking-widest text-[9px] rounded-xl shadow-2xl transition-all"
                            onClick={handleEvacuationPlan}
                            disabled={isPlanning}
                          >
                            {isPlanning ? <RefreshCw className="w-3 h-3 mr-2 animate-spin" /> : <Navigation className="w-3 h-3 mr-2" />}
                            Evac
                          </Button>
                          <Button 
                            variant="outline"
                            className="h-10 border-white/10 hover:bg-white/5 font-black uppercase tracking-widest text-[9px] rounded-xl text-white/70"
                            onClick={handleDownloadReport}
                          >
                            <Download className="w-3 h-3 mr-2" />
                            Report
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-20 opacity-10 flex flex-col items-center justify-center h-full space-y-4">
                        <Activity className="w-12 h-12 animate-pulse" />
                        <p className="text-[8px] uppercase font-black tracking-[0.5em]">Awaiting Uplink</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="simulator" className="flex-1 overflow-hidden m-0 p-0">
                <ScrollArea className="h-full">
                  <div className="p-4 space-y-6">
                    <div className="bg-black/20 p-4 rounded-xl border border-white/5 space-y-6">
                      <div className="space-y-4">
                        <div className="flex justify-between text-[8px] font-black uppercase tracking-widest text-red-500/80">
                          <span>Thermal Index</span>
                          <span>{simValues.temp}°C</span>
                        </div>
                        <Slider value={[simValues.temp]} onValueChange={([v]) => setSimValues(s => ({...s, temp: v}))} max={50} step={1} />
                      </div>
                      <div className="space-y-4">
                        <div className="flex justify-between text-[8px] font-black uppercase tracking-widest text-blue-400/80">
                          <span>Wind Momentum</span>
                          <span>{simValues.wind} km/h</span>
                        </div>
                        <Slider value={[simValues.wind]} onValueChange={([v]) => setSimValues(s => ({...s, wind: v}))} max={100} step={1} />
                      </div>
                      <div className="space-y-4">
                        <div className="flex justify-between text-[8px] font-black uppercase tracking-widest text-green-500/80">
                          <span>Humidity Deficit</span>
                          <span>{simValues.humidity}%</span>
                        </div>
                        <Slider value={[simValues.humidity]} onValueChange={([v]) => setSimValues(s => ({...s, humidity: v}))} max={100} step={1} />
                      </div>
                    </div>
                    <Button 
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-2xl border-b-4 border-blue-800 active:border-b-0 transition-all"
                      onClick={handleRunSimulation}
                      disabled={isSimulating}
                    >
                      {isSimulating ? <RefreshCw className="w-3 h-3 mr-2 animate-spin" /> : <Brain className="w-3 h-3 mr-2" />}
                      Recalculate AI Vectors
                    </Button>
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </Card>
        </div>
      </main>
      
      <footer className="h-8 border-t border-white/5 bg-black/90 px-4 flex items-center justify-between text-[8px] text-muted-foreground font-mono uppercase tracking-[0.2em] backdrop-blur-xl shrink-0">
        <div className="flex items-center gap-6">
          <span className="flex items-center gap-2 text-green-500/50"><div className="w-1 h-1 rounded-full bg-green-500 animate-pulse" /> VIIRS Link Online</span>
          <span className="flex items-center gap-2 text-blue-500/50"><div className="w-1 h-1 rounded-full bg-blue-500" /> Neural Engine Active</span>
        </div>
        <div className="opacity-20 font-black italic">FIREMIND COMMAND SYSTEM</div>
      </footer>
    </div>
  );
}
