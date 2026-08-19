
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
      } else {
        doc.setFillColor(240, 240, 240);
        doc.rect(10, 110, 190, 80, 'F');
        doc.text("SATELLITE IMAGE NOT AVAILABLE", 105, 150, { align: 'center' });
      }

      let yPos = 205;
      
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text("ATMOSPHERIC METRICS", 15, yPos);
      doc.setFont("helvetica", "normal");
      doc.text(`Temperature: ${selectedLocation.weather?.temp?.toFixed(1) || '--'}°C`, 15, yPos + 8);
      doc.text(`Humidity: ${selectedLocation.weather?.humidity || '--'}%`, 15, yPos + 15);
      doc.text(`Wind Speed: ${selectedLocation.weather?.wind?.toFixed(1) || '--'} km/h`, 15, yPos + 22);

      doc.setFont("helvetica", "bold");
      doc.text("EXPLAINABLE AI INSIGHTS", 80, yPos);
      doc.setFont("helvetica", "normal");
      const factors = risk?.contributingFactors || [];
      factors.slice(0, 3).forEach((f: string, i: number) => {
        doc.text(`> ${f}`, 80, yPos + 8 + (i * 7));
      });

      doc.setFont("helvetica", "bold");
      doc.text("MISSION RECOMMENDATION", 145, yPos);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      const recommendation = risk?.riskScore > 70 
        ? "Deploy immediate aerial suppression. Evacuate radius 5km." 
        : risk?.riskScore > 40 
        ? "Maintain satellite watch. Prepare local fire crews."
        : "Standard monitoring active. No critical anomalies.";
      doc.text(doc.splitTextToSize(recommendation, 55), 145, yPos + 8);

      doc.setDrawColor(220, 220, 220);
      doc.line(10, 275, 200, 275);
      doc.setFontSize(7);
      doc.setTextColor(150, 150, 150);
      doc.text("DOCUMENT PROPERTY OF FIREMIND TACTICAL UNIT // DO NOT DISTRIBUTE // SATELLITE ENCRYPTED TRANSMISSION", 105, 285, { align: 'center' });

      doc.save(`FIREMIND_BRIEF_${selectedLocation.name.replace(/\s/g, '_')}_${Date.now()}.pdf`);
      toast({ title: "Report Ready", description: "Tactical briefing saved to device." });
    } catch (err) {
      console.error(err);
      toast({ variant: "destructive", title: "Report Error", description: "Failed to assemble mission intelligence." });
    }
  };

  const handleSeedSnapshot = async () => {
    setIsSeeding(true);
    toast({ title: "SNAPSHOT LOADING", description: "Injecting Global Wildfire Snapshot..." });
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
      toast({ title: "Satellite Sync Ready", description: `${result.data.length} points detected.` });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Sync Failed", description: e.message });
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
    <div className="min-h-screen bg-[#050506] text-white flex flex-col font-body overflow-x-hidden">
      <header className="border-b border-white/5 bg-black/80 backdrop-blur-2xl sticky top-0 z-50 shrink-0">
        <div className="max-w-[1920px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 md:gap-6">
            <Link href="/" className="hover:opacity-70 transition-opacity">
              <ChevronLeft className="w-5 h-5 text-white/50" />
            </Link>
            <div className="bg-red-600 p-2 rounded-xl shadow-[0_0_20px_rgba(220,38,38,0.3)]">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg md:text-2xl font-black tracking-tighter font-headline flex items-center gap-2 md:gap-3 uppercase">
                FIREMIND
                <span className="hidden sm:inline-block text-[10px] bg-white/10 border border-white/10 px-2 py-0.5 rounded-full font-mono text-muted-foreground uppercase">
                  Tactical AI Ops
                </span>
              </h1>
            </div>
          </div>
          
          <div className="flex items-center gap-2 md:gap-4">
            <Button 
              size="sm" 
              variant="outline"
              className="hidden sm:flex rounded-xl h-9 text-[10px] font-black uppercase tracking-widest px-4 border-white/10 hover:bg-white/5"
              onClick={handleSeedSnapshot}
              disabled={isSeeding}
            >
              <Database className={`w-3.5 h-3.5 mr-2 ${isSeeding ? 'animate-spin' : ''}`} />
              Snapshot
            </Button>
            <Button 
              size="sm" 
              className={`rounded-xl h-9 text-[10px] font-black uppercase tracking-widest px-4 md:px-8 transition-all ${isSyncing ? 'bg-blue-900 animate-pulse' : 'bg-blue-600 hover:bg-blue-700'}`}
              onClick={handleGlobalSync}
              disabled={isSyncing}
            >
              {isSyncing ? <RefreshCw className="w-3.5 h-3.5 mr-2 animate-spin" /> : <Radio className="w-3.5 h-3.5 mr-2" />}
              {isSyncing ? 'Syncing' : 'Sync'}
            </Button>
          </div>
        </div>
      </header>

      {/* Optimized Laptop Grid Container */}
      <main className="flex-1 max-w-[1920px] mx-auto w-full p-4 md:p-6 grid grid-cols-12 gap-4 md:gap-6 lg:h-[calc(100vh-64px)] overflow-hidden">
        
        {/* Left Sidebar: Registry - Boxed & Professional */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-6 h-full overflow-hidden order-2 lg:order-1">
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
                      onClick={() => { setSelectedLocation(loc); setEvacuationPlan(null); setSimResult(null); }}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer group relative overflow-hidden ${selectedLocation?.id === loc.id ? 'bg-red-600/10 border-red-500/40 shadow-inner' : 'bg-white/[0.03] border-white/5 hover:bg-white/[0.07]'}`}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[8px] font-mono opacity-40 uppercase tracking-widest">{loc.detectionTime || 'Real-Time'}</span>
                        <Badge className={`text-[9px] font-black px-2 py-0.5 ${loc.ai?.classification === 'CRITICAL' ? 'bg-red-600' : 'bg-orange-600'}`}>
                          {loc.ai?.classification || 'ANALYZING'}
                        </Badge>
                      </div>
                      <h4 className="text-[12px] font-bold truncate mb-2">{loc.name}</h4>
                      <div className="flex gap-4 text-[10px] font-mono opacity-80">
                        <div className="flex items-center gap-1.5"><Thermometer className="w-3 h-3 text-red-500" /> {loc.weather?.temp?.toFixed(1) || '--'}°C</div>
                        <div className="flex items-center gap-1.5"><Wind className="w-3 h-3 text-blue-400" /> {loc.weather?.wind?.toFixed(0) || '--'} km/h</div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Center: The Map Box - Optimized for Laptop View */}
        <div className="col-span-12 lg:col-span-6 flex flex-col gap-6 h-full overflow-hidden order-1 lg:order-2">
          <Card className="flex-1 bg-white/[0.02] border-white/5 overflow-hidden relative shadow-2xl rounded-3xl border border-white/10 group">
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
            {/* Minimalist Overlay for Professional Vibe */}
            <div className="absolute top-4 right-14 z-10 hidden lg:block">
              <div className="bg-black/80 backdrop-blur-xl border border-white/10 px-4 py-2 rounded-2xl text-[9px] font-black uppercase tracking-widest flex items-center gap-3">
                <span className="text-muted-foreground">Status:</span>
                <span className="text-green-500 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> Satellite Active
                </span>
              </div>
            </div>
          </Card>
          
          {/* Tactical Stream - Compacted for Laptop Heights */}
          <Card className="h-32 bg-white/[0.02] border-white/5 rounded-3xl overflow-hidden hidden lg:block shrink-0">
            <CardHeader className="p-4 py-2 border-b border-white/5 flex flex-row items-center justify-between">
              <CardTitle className="text-[9px] font-black uppercase tracking-[0.3em] flex items-center gap-2 text-red-500">
                <ShieldAlert className="w-3.5 h-3.5" /> Tactical Alerts
              </CardTitle>
              <span className="text-[8px] font-mono opacity-40 uppercase">Live Stream</span>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-20">
                <div className="p-4 space-y-2">
                  {alerts?.slice(0, 5).map((alert) => (
                    <div key={alert.id} className="flex gap-4 text-[10px] p-2 px-3 rounded-xl bg-red-500/5 border border-red-500/10 items-center">
                      <AlertTriangle className="w-3 h-3 text-red-500 shrink-0" />
                      <p className="text-white/80 font-bold truncate">{alert.message}</p>
                      <span className="ml-auto text-[8px] opacity-40 font-mono">{new Date(alert.timestamp).toLocaleTimeString()}</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Right Panel: Intelligence & Analysis - Boxed */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-6 h-full overflow-hidden order-3 lg:order-3">
          <Card className="bg-white/[0.02] border-white/5 flex-1 shadow-2xl backdrop-blur-md rounded-3xl overflow-hidden flex flex-col">
            <Tabs defaultValue="analysis" className="flex-1 flex flex-col">
              <TabsList className="bg-white/5 w-full rounded-none h-12 border-b border-white/5 p-1">
                <TabsTrigger value="analysis" className="flex-1 text-[9px] font-black uppercase tracking-widest rounded-xl data-[state=active]:bg-white/10">Intelligence</TabsTrigger>
                <TabsTrigger value="simulator" className="flex-1 text-[9px] font-black uppercase tracking-widest rounded-xl data-[state=active]:bg-white/10">Scenario</TabsTrigger>
              </TabsList>
              
              <TabsContent value="analysis" className="flex-1 overflow-hidden m-0 p-0">
                <ScrollArea className="h-full">
                  <div className="p-6 space-y-6">
                    {selectedLocation ? (
                      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="space-y-4">
                          <h3 className="text-lg font-black uppercase tracking-tight leading-tight">{selectedLocation.name}</h3>
                          <div className="space-y-2">
                            <div className="flex justify-between text-[10px] uppercase font-black opacity-60">
                              <span>AI Risk Probability</span>
                              <span className={selectedLocation.ai?.riskScore > 70 ? 'text-red-500' : 'text-blue-400'}>
                                {simResult?.riskScore || selectedLocation.ai?.riskScore || 0}%
                              </span>
                            </div>
                            <Progress value={simResult?.riskScore || selectedLocation.ai?.riskScore || 0} className="h-1.5 bg-white/5" />
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h5 className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.3em] border-b border-white/5 pb-2 flex items-center gap-2">
                            <Brain className="w-3.5 h-3.5 text-purple-500" /> Tactical Insights
                          </h5>
                          <div className="space-y-2">
                            {(simResult?.contributingFactors || selectedLocation.ai?.contributingFactors)?.map((f: string, i: number) => (
                              <div key={i} className="text-[10px] p-3 rounded-2xl bg-white/[0.04] border border-white/5 font-bold leading-relaxed">
                                {f}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2">
                          <Button 
                            className="h-12 bg-white text-black hover:bg-white/90 font-black uppercase tracking-widest text-[9px] rounded-2xl shadow-xl transition-all"
                            onClick={handleEvacuationPlan}
                            disabled={isPlanning}
                          >
                            {isPlanning ? <RefreshCw className="w-3.5 h-3.5 mr-2 animate-spin" /> : <Navigation className="w-3.5 h-3.5 mr-2" />}
                            Evac
                          </Button>
                          <Button 
                            variant="outline"
                            className="h-12 border-white/10 hover:bg-white/5 font-black uppercase tracking-widest text-[9px] rounded-2xl"
                            onClick={handleDownloadReport}
                          >
                            <Download className="w-3.5 h-3.5 mr-2" />
                            Report
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-20 opacity-20 flex flex-col items-center justify-center h-full">
                        <Activity className="w-12 h-12 mb-4 animate-pulse" />
                        <p className="text-[9px] uppercase font-black tracking-[0.4em]">Sector Analysis Pending</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="simulator" className="flex-1 overflow-hidden m-0 p-0">
                <ScrollArea className="h-full">
                  <div className="p-6 space-y-6">
                    <div className="space-y-6">
                      <div className="space-y-4">
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                          <span>Temperature</span>
                          <span className="text-red-500">{simValues.temp}°C</span>
                        </div>
                        <Slider 
                          value={[simValues.temp]} 
                          onValueChange={([v]) => setSimValues(s => ({...s, temp: v}))}
                          max={50} step={1}
                        />
                      </div>
                      <div className="space-y-4">
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                          <span>Wind Momentum</span>
                          <span className="text-blue-400">{simValues.wind} km/h</span>
                        </div>
                        <Slider 
                          value={[simValues.wind]} 
                          onValueChange={([v]) => setSimValues(s => ({...s, wind: v}))}
                          max={100} step={1}
                        />
                      </div>
                      <div className="space-y-4">
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                          <span>Humidity Deficit</span>
                          <span className="text-green-500">{simValues.humidity}%</span>
                        </div>
                        <Slider 
                          value={[simValues.humidity]} 
                          onValueChange={([v]) => setSimValues(s => ({...s, humidity: v}))}
                          max={100} step={1}
                        />
                      </div>
                    </div>
                    <Button 
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white h-14 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-2xl transition-all"
                      onClick={handleRunSimulation}
                      disabled={isSimulating}
                    >
                      {isSimulating ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Brain className="w-4 h-4 mr-2" />}
                      Recalculate Tactical Risk
                    </Button>
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </Card>
        </div>
      </main>
      
      <footer className="h-10 border-t border-white/5 bg-black/80 px-4 md:px-6 flex items-center justify-between text-[7px] md:text-[9px] text-muted-foreground font-mono uppercase tracking-[0.2em] backdrop-blur-xl shrink-0">
        <div className="flex items-center gap-4 md:gap-10">
          <span className="flex items-center gap-1.5 md:gap-2.5 font-bold text-white/40"><div className="w-1 h-1 rounded-full bg-green-500" /> VIIRS Satellite Feed</span>
          <span className="hidden xs:flex items-center gap-1.5 md:gap-2.5 font-bold text-white/40"><div className="w-1 h-1 rounded-full bg-blue-500" /> LPU Inference Active</span>
        </div>
        <div className="opacity-30 tracking-[0.6em] font-black">FIREMIND COMMAND v2.0</div>
      </footer>
    </div>
  );
}
