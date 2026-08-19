
"use client";

import { useState } from "react";
import { Bed, Wind, Users, PlusCircle, Search, MoreVertical, Syringe, Filter } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

const INITIAL_PATIENTS = [
  { id: 1, name: "Arjun Sharma", age: 45, ward: "ICU-A", status: "Critical", injections: 2 },
  { id: 2, name: "Priya Patel", age: 32, ward: "General-3", status: "Stable", injections: 1 },
  { id: 3, name: "Rahul Verma", age: 58, ward: "Emergency", status: "Critical", injections: 3 },
  { id: 4, name: "Sneha Reddy", age: 29, ward: "Maternity", status: "Recovering", injections: 0 },
  { id: 5, name: "Amit Singh", age: 67, ward: "ICU-B", status: "Stable", injections: 1 },
];

export function AdminPortal() {
  const [patients, setPatients] = useState(INITIAL_PATIENTS);
  const { toast } = useToast();

  const handleAddInjection = (id: number, name: string) => {
    setPatients(patients.map(p => 
      p.id === id ? { ...p, injections: p.injections + 1 } : p
    ));
    toast({
      title: "Injection Recorded",
      description: `New injection entry added for ${name}.`,
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-foreground font-headline">Admin Control Center</h1>
        <p className="text-muted-foreground mt-1">Real-time facility monitoring and patient management.</p>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Available Beds</CardTitle>
            <Bed className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">124</div>
            <p className="text-xs text-muted-foreground mt-1">
              <span className="text-emerald-500 font-medium">+12%</span> from last night
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ventilators</CardTitle>
            <Wind className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">42</div>
            <p className="text-xs text-muted-foreground mt-1">
              8 units currently in standby
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Patients</CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">892</div>
            <p className="text-xs text-muted-foreground mt-1">
              96 admissions today
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Admissions Pending</CardTitle>
            <PlusCircle className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">14</div>
            <p className="text-xs text-muted-foreground mt-1">
              Processing in Emergency
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Patient List */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b">
          <div>
            <CardTitle className="font-headline">Active Patient Directory</CardTitle>
            <CardDescription>Managing {patients.length} critical ward assignments.</CardDescription>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search patients..." className="pl-9 h-10" />
            </div>
            <Button variant="outline" size="icon" className="h-10 w-10">
              <Filter className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50">
                <tr>
                  <th className="px-6 py-4 font-semibold">Patient Information</th>
                  <th className="px-6 py-4 font-semibold">Location</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold text-center">Injections</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {patients.map((patient) => (
                  <tr key={patient.id} className="hover:bg-muted/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">
                          {patient.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{patient.name}</div>
                          <div className="text-xs text-muted-foreground">Age: {patient.age}y</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="secondary" className="font-medium bg-secondary/50">{patient.ward}</Badge>
                    </td>
                    <td className="px-6 py-4">
                      <Badge 
                        variant={patient.status === "Critical" ? "destructive" : patient.status === "Stable" ? "default" : "secondary"}
                        className={patient.status === "Stable" ? "bg-accent hover:bg-accent/80 text-accent-foreground" : ""}
                      >
                        {patient.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-center font-mono">
                      {patient.injections}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="h-8 border-primary/30 text-primary hover:bg-primary hover:text-white"
                          onClick={() => handleAddInjection(patient.id, patient.name)}
                        >
                          <Syringe className="mr-2 h-3 w-3" />
                          Add Injection
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
