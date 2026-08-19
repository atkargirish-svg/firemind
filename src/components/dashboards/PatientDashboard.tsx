
"use client";

import { CreditCard, FileText, Pill, Activity, Calendar, PhoneCall, TrendingUp, ChevronRight, Clock, MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";

export function PatientDashboard() {
  const { toast } = useToast();

  const handleEmergencyCall = () => {
    toast({
      variant: "destructive",
      title: "Emergency Requested",
      description: "Ambulance dispatched. Location tracked in real-time.",
    });
  };

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground font-headline">Arjun Sharma</h1>
          <p className="text-muted-foreground">Patient ID: #CG-9921 • Room 402, ICU-A</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="rounded-full">
            <Calendar className="mr-2 h-4 w-4" />
            Book Appointment
          </Button>
          <Button variant="destructive" className="rounded-full" onClick={handleEmergencyCall}>
            <PhoneCall className="mr-2 h-4 w-4" />
            SOS Emergency
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="space-y-8 lg:col-span-1">
          <Card className="bg-primary text-primary-foreground border-none overflow-hidden relative shadow-lg">
            <div className="absolute top-0 right-0 p-6 opacity-10">
              <TrendingUp className="h-24 w-24" />
            </div>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-primary-foreground/80 font-medium text-sm">Active Bill Balance</CardTitle>
                <CreditCard className="h-5 w-5 text-primary-foreground/60" />
              </div>
              <div className="mt-2">
                <span className="text-4xl font-bold tracking-tighter">₹45,200</span>
                <span className="ml-2 text-primary-foreground/60 text-sm">Live Update</span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between text-xs">
                  <span>Hospital Services</span>
                  <span>₹32,000</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span>Pharmacy & Labs</span>
                  <span>₹13,200</span>
                </div>
              </div>
            </CardContent>
            <CardFooter className="bg-white/10 mt-2">
              <Button variant="ghost" className="w-full text-white hover:bg-white/20 group">
                Pay Bill Online
                <ChevronRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recovery Path</CardTitle>
              <CardDescription>Estimated discharge in 48 hours</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Stabilization Score</span>
                  <span className="font-semibold text-accent">85%</span>
                </div>
                <Progress value={85} className="h-2" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted/40 p-4 rounded-xl border">
                  <Activity className="h-4 w-4 text-red-500 mb-1" />
                  <p className="text-xl font-bold">72 <span className="text-xs font-normal">BPM</span></p>
                </div>
                <div className="bg-muted/40 p-4 rounded-xl border">
                  <Droplets className="h-4 w-4 text-blue-500 mb-1" />
                  <p className="text-xl font-bold">99 <span className="text-xs font-normal">%</span></p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Medical Records & Reports</CardTitle>
              <CardDescription>Access your diagnostic results and prescriptions.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { title: "Blood Chemistry Panel", date: "Today, 09:00 AM", status: "Ready", icon: FileText },
                { title: "Chest X-Ray Digital", date: "Yesterday", status: "Processing", icon: Activity },
                { title: "Vitamin D3 (60k IU)", date: "Next Dose: 08:00 PM", status: "Medication", icon: Pill }
              ].map((report, i) => (
                <div key={i} className="flex items-center justify-between p-4 bg-muted/20 hover:bg-muted/40 rounded-2xl border transition-colors cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center text-primary border">
                      <report.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-bold">{report.title}</p>
                      <p className="text-xs text-muted-foreground">{report.date}</p>
                    </div>
                  </div>
                  <Badge variant={report.status === "Ready" ? "default" : "secondary"}>{report.status}</Badge>
                </div>
              ))}
            </CardContent>
            <CardFooter className="border-t pt-6">
              <div className="flex items-center gap-2 text-sm text-muted-foreground bg-blue-50/50 p-4 rounded-xl w-full">
                <MapPin className="h-4 w-4 text-blue-500" />
                <span>Nearby Hospital Support: <strong>Apollo Health City (2.4km)</strong></span>
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
import { Droplets } from "lucide-react";
