
"use client";

import { CreditCard, History, Clock, Activity, FileText, Pill, ChevronRight, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

const TIMELINE_EVENTS = [
  { id: 1, title: "Morning Vitals Check", time: "09:00 AM", date: "Today", description: "Oxygen: 98%, BP: 120/80. Normal parameters.", type: "vitals", status: "completed" },
  { id: 2, title: "Breakfast & Medication", time: "08:15 AM", date: "Today", description: "Administered Vitamin D and Pain Management.", type: "medication", status: "completed" },
  { id: 3, title: "Diagnostic Radiology", time: "04:30 PM", date: "Yesterday", description: "Chest X-ray completed. Results pending review.", type: "diagnostic", status: "completed" },
  { id: 4, title: "Evening Rounds", time: "07:00 PM", date: "Yesterday", description: "Reviewed by Dr. Mehta. Discharge planned for tomorrow.", type: "round", status: "completed" },
  { id: 5, title: "Initial Admission", time: "11:00 AM", date: "Oct 24", description: "Admitted via Emergency. Ward 4B assigned.", type: "admission", status: "completed" },
];

export function PatientDashboard() {
  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-primary font-semibold text-sm">Welcome back,</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground font-headline">Arjun Sharma</h1>
          <p className="text-muted-foreground">Patient ID: #CG-9921 • Room 402, ICU-A</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="rounded-full">
            <FileText className="mr-2 h-4 w-4" />
            Medical Records
          </Button>
          <Button size="sm" className="rounded-full bg-primary hover:bg-primary/90">
            Emergency Call
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Live Bill and Vitals */}
        <div className="space-y-8 lg:col-span-1">
          {/* Live Bill Card */}
          <Card className="bg-primary text-primary-foreground border-none overflow-hidden relative">
            <div className="absolute top-0 right-0 p-6 opacity-10">
              <TrendingUp className="h-24 w-24" />
            </div>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-primary-foreground/80 font-medium text-sm">Live Bill Balance</CardTitle>
                <CreditCard className="h-5 w-5 text-primary-foreground/60" />
              </div>
              <div className="mt-2">
                <span className="text-4xl font-bold tracking-tighter">₹45,200</span>
                <span className="ml-2 text-primary-foreground/60 text-sm">as of today</span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between text-xs">
                  <span>Inpatient Charges</span>
                  <span>₹32,000</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span>Diagnostics & Pharmacy</span>
                  <span>₹13,200</span>
                </div>
                <div className="pt-2 border-t border-primary-foreground/20">
                  <div className="flex justify-between text-xs">
                    <span>Insurance Coverage (Est.)</span>
                    <span>₹40,000</span>
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="bg-white/10 mt-2">
              <Button variant="ghost" className="w-full text-white hover:bg-white/20 hover:text-white group">
                View Detailed Breakdown
                <ChevronRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </CardFooter>
          </Card>

          {/* Health Summary Card */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-headline">Recovery Progress</CardTitle>
              <CardDescription>Estimated discharge in 2 days</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Stability Score</span>
                  <span className="font-semibold text-accent">85%</span>
                </div>
                <Progress value={85} className="h-2" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted/40 p-4 rounded-xl border border-border/50">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                    <Activity className="h-3 w-3 text-red-500" />
                    Heart Rate
                  </div>
                  <div className="text-xl font-bold">72 <span className="text-xs font-normal">bpm</span></div>
                </div>
                <div className="bg-muted/40 p-4 rounded-xl border border-border/50">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                    <Clock className="h-3 w-3 text-blue-500" />
                    O2 Levels
                  </div>
                  <div className="text-xl font-bold">99 <span className="text-xs font-normal">%</span></div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Timeline */}
        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="font-headline">Care Timeline</CardTitle>
                <CardDescription>Sequential log of medical interactions.</CardDescription>
              </div>
              <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/5">
                <History className="mr-2 h-4 w-4" />
                History
              </Button>
            </CardHeader>
            <CardContent>
              <div className="relative pl-8 timeline-line space-y-8">
                {TIMELINE_EVENTS.map((event) => (
                  <div key={event.id} className="relative group">
                    {/* Event Icon */}
                    <div className="absolute -left-11 top-0 h-10 w-10 rounded-full border-4 border-card bg-background flex items-center justify-center z-10 transition-transform group-hover:scale-110">
                      {event.type === 'vitals' && <Activity className="h-4 w-4 text-primary" />}
                      {event.type === 'medication' && <Pill className="h-4 w-4 text-accent" />}
                      {event.type === 'diagnostic' && <FileText className="h-4 w-4 text-blue-500" />}
                      {event.type === 'round' && <Users className="h-4 w-4 text-purple-500" />}
                      {event.type === 'admission' && <Clock className="h-4 w-4 text-muted-foreground" />}
                    </div>
                    
                    {/* Event Content */}
                    <div className="bg-muted/20 rounded-2xl p-5 border border-border/50 group-hover:bg-muted/40 transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-foreground">{event.title}</h4>
                          <Badge variant="outline" className="text-[10px] uppercase tracking-wider py-0 px-1.5 h-4">
                            {event.type}
                          </Badge>
                        </div>
                        <div className="flex items-center text-xs font-medium text-muted-foreground">
                          <Clock className="h-3 w-3 mr-1" />
                          {event.date}, {event.time}
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {event.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
