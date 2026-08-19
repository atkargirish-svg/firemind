
"use client";

import { ClipboardList, Pill, Thermometer, Droplets, Heart, Clock, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";

export function NurseDashboard() {
  const { toast } = useToast();

  const handleMedicationAdministered = (med: string) => {
    toast({
      title: "Medication Logged",
      description: `${med} administered successfully.`,
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <header>
        <h1 className="text-3xl font-bold tracking-tight font-headline">Nurse Station</h1>
        <p className="text-muted-foreground">Patient monitoring and medication tracking.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Continuous Monitoring</CardTitle>
              <CardDescription>Real-time vitals for assigned ward patients.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { name: "Rahul Verma", room: "402", bp: "110/70", hr: 82, o2: 98 },
                  { name: "Sneha Reddy", room: "405", bp: "120/80", hr: 74, o2: 99 }
                ].map((p, i) => (
                  <div key={i} className="p-4 bg-muted/20 rounded-2xl border border-border/50">
                    <div className="flex justify-between items-center mb-3">
                      <p className="font-bold">{p.name} <span className="text-xs text-muted-foreground font-normal ml-2">Room {p.room}</span></p>
                      <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-emerald-100">Vitals Normal</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="text-center p-2 bg-white rounded-lg border">
                        <Heart className="h-3 w-3 mx-auto text-red-500 mb-1" />
                        <p className="text-xs font-bold">{p.hr}</p>
                        <p className="text-[10px] text-muted-foreground">BPM</p>
                      </div>
                      <div className="text-center p-2 bg-white rounded-lg border">
                        <Droplets className="h-3 w-3 mx-auto text-blue-500 mb-1" />
                        <p className="text-xs font-bold">{p.o2}%</p>
                        <p className="text-[10px] text-muted-foreground">O2</p>
                      </div>
                      <div className="text-center p-2 bg-white rounded-lg border">
                        <Thermometer className="h-3 w-3 mx-auto text-orange-500 mb-1" />
                        <p className="text-xs font-bold">98.6</p>
                        <p className="text-[10px] text-muted-foreground">Temp</p>
                      </div>
                    </div>
                    <Button size="sm" variant="ghost" className="w-full mt-3 h-8 text-xs text-primary hover:bg-primary/5">
                      Update Vitals
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Routine Care Tasks</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4 p-3 bg-accent/5 border border-accent/20 rounded-xl">
                <div className="h-10 w-10 rounded-full bg-accent/20 flex items-center justify-center text-accent-foreground">
                  <Droplets className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm">IV Fluid Change - Room 402</p>
                  <p className="text-xs text-muted-foreground">Due at 11:30 AM</p>
                </div>
                <Button size="sm" variant="outline" className="rounded-full">Mark Done</Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              Medication Schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              {[
                { time: "10:00 AM", med: "Aspirin (75mg)", patient: "Rahul Verma", status: "Due" },
                { time: "10:30 AM", med: "Insulin (10 Units)", patient: "Amit Singh", status: "Upcoming" }
              ].map((m, i) => (
                <div key={i} className="relative pl-6 before:absolute before:left-2 before:top-2 before:bottom-0 before:w-px before:bg-border last:before:hidden">
                  <div className="absolute left-0 top-1 h-4 w-4 rounded-full border-2 border-primary bg-background"></div>
                  <div>
                    <p className="text-xs font-bold text-primary">{m.time}</p>
                    <p className="font-semibold text-sm">{m.med}</p>
                    <p className="text-xs text-muted-foreground">{m.patient}</p>
                    {m.status === "Due" && (
                      <Button 
                        size="sm" 
                        variant="link" 
                        className="p-0 h-auto text-xs mt-1"
                        onClick={() => handleMedicationAdministered(m.med)}
                      >
                        Confirm Admin
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            
            <div className="pt-6 border-t">
              <p className="text-xs font-bold mb-3 uppercase tracking-wider text-muted-foreground">Shift Progress</p>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span>Task Completion</span>
                  <span>72%</span>
                </div>
                <Progress value={72} className="h-1.5" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
