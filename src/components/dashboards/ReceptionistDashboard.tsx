
"use client";

import { Users, Bed, Calendar, Search, UserPlus, Ambulance, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

export function ReceptionistDashboard() {
  const { toast } = useToast();

  const handleRegistration = () => {
    toast({
      title: "Patient Registered",
      description: "ID #CG-9924 generated. Emergency priority assigned.",
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">Receptionist Hub</h1>
          <p className="text-muted-foreground">Central admissions and logistics management.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="destructive" className="rounded-full animate-pulse">
            <Ambulance className="mr-2 h-4 w-4" />
            Incoming Emergency
          </Button>
          <Button className="rounded-full" onClick={handleRegistration}>
            <UserPlus className="mr-2 h-4 w-4" />
            Register Patient
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Queue Management</CardTitle>
              <CardDescription>Currently 8 patients waiting for initial triage.</CardDescription>
            </div>
            <div className="relative w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search patient queue..." className="pl-9" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between p-4 bg-muted/40 rounded-xl border border-border/50">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">P{i}</div>
                    <div>
                      <p className="font-semibold">Patient Candidate {i}</p>
                      <p className="text-xs text-muted-foreground">Waiting for 15 mins • Self Arrival</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="outline">General</Badge>
                    <Button size="sm">Assign Bed</Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Bed className="h-4 w-4 text-primary" />
                Facility Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm">ICU Beds</span>
                <Badge variant="secondary">04 Available</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">General Ward</span>
                <Badge variant="secondary">18 Available</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Ventilators</span>
                <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-200">08 Free</Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-accent/10 border-accent/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2 text-accent-foreground">
                <Calendar className="h-4 w-4" />
                Doctor Schedules
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-2">
              <div className="flex justify-between">
                <span>Dr. Anita Rao (OPD)</span>
                <span className="font-bold">ON CALL</span>
              </div>
              <div className="flex justify-between">
                <span>Dr. Sameer Khan (ER)</span>
                <span className="text-destructive font-bold">IN SURGERY</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
