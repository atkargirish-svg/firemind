
"use client";

import { Stethoscope, Clipboard, FileText, Activity, AlertCircle, PlusCircle, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export function DoctorDashboard() {
  const { toast } = useToast();

  const handleRoundUpdate = () => {
    toast({
      title: "Round Recorded",
      description: "Digital log updated for Patient #CG-8812.",
    });
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
      <header className="flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">Doctor Console</h1>
          <p className="text-muted-foreground">Managing critical treatments and rounds.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search assigned patients..." className="pl-9 rounded-full" />
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Active Ward Rounds</CardTitle>
            <CardDescription>Digitally record observations and treatment changes.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {[
                { name: "Rahul Verma", ward: "ICU-3", status: "Critical", trend: "Stable" },
                { name: "Priya Patel", ward: "General-A", status: "Stable", trend: "Improving" }
              ].map((p, i) => (
                <div key={i} className="p-6 hover:bg-muted/30 transition-colors">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex gap-4">
                      <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                        <UserCircle className="h-6 w-6" />
                      </div>
                      <div>
                        <h4 className="font-bold text-lg">{p.name}</h4>
                        <p className="text-sm text-muted-foreground">{p.ward} • Admitted 2 days ago</p>
                      </div>
                    </div>
                    <Badge variant={p.status === "Critical" ? "destructive" : "secondary"}>{p.status}</Badge>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1" onClick={handleRoundUpdate}>
                      <Clipboard className="mr-2 h-4 w-4" />
                      Record Round
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1">
                      <FileText className="mr-2 h-4 w-4" />
                      Add Prescription
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1">
                      <Activity className="mr-2 h-4 w-4" />
                      Vitals History
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-destructive/20 bg-destructive/5">
            <CardHeader>
              <CardTitle className="text-destructive flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                Emergency Alerts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-3 bg-white rounded-lg border border-destructive/20 shadow-sm">
                <p className="font-bold text-sm">Ambulance ETA: 4m</p>
                <p className="text-xs text-muted-foreground">Cardiac arrest, male 55y. Prepare ICU-B.</p>
                <Button size="sm" variant="destructive" className="w-full mt-2 h-7 text-xs">Acknowledge</Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Diagnostic Queue</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="text-xs p-2 bg-muted/50 rounded flex justify-between items-center">
                <span>MRI - Verma, R.</span>
                <Badge variant="outline" className="text-[10px]">Processing</Badge>
              </div>
              <div className="text-xs p-2 bg-muted/50 rounded flex justify-between items-center text-emerald-600">
                <span>Blood Lab - Patel, P.</span>
                <Badge variant="outline" className="text-[10px] border-emerald-200">Ready</Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
import { UserCircle } from "lucide-react";
