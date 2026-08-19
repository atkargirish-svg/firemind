
"use client";

import { Activity, LayoutDashboard, UserCircle, Bell, Settings, ClipboardList, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ViewRole } from "@/app/page";

interface NavbarProps {
  currentView: ViewRole;
  setView: (view: ViewRole) => void;
}

export function Navbar({ currentView, setView }: NavbarProps) {
  return (
    <nav className="border-b bg-card px-6 py-3 flex items-center justify-between sticky top-0 z-50 shadow-sm">
      <div className="flex items-center gap-2">
        <div className="bg-primary p-2 rounded-lg">
          <Activity className="text-primary-foreground h-6 w-6" />
        </div>
        <span className="text-xl font-bold tracking-tight text-primary font-headline">CareGrid</span>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden lg:flex bg-muted/50 rounded-full p-1 border">
          <Button
            variant={currentView === "receptionist" ? "default" : "ghost"}
            size="sm"
            className="rounded-full text-xs"
            onClick={() => setView("receptionist")}
          >
            <LayoutDashboard className="mr-2 h-4 w-4" />
            Receptionist
          </Button>
          <Button
            variant={currentView === "doctor" ? "default" : "ghost"}
            size="sm"
            className="rounded-full text-xs"
            onClick={() => setView("doctor")}
          >
            <Stethoscope className="mr-2 h-4 w-4" />
            Doctor
          </Button>
          <Button
            variant={currentView === "nurse" ? "default" : "ghost"}
            size="sm"
            className="rounded-full text-xs"
            onClick={() => setView("nurse")}
          >
            <ClipboardList className="mr-2 h-4 w-4" />
            Nurse
          </Button>
          <Button
            variant={currentView === "patient" ? "default" : "ghost"}
            size="sm"
            className="rounded-full text-xs"
            onClick={() => setView("patient")}
          >
            <UserCircle className="mr-2 h-4 w-4" />
            Patient
          </Button>
        </div>

        <div className="flex items-center gap-2 border-l pl-4">
          <Button variant="ghost" size="icon" className="rounded-full relative group">
            <Bell className="h-5 w-5 text-muted-foreground group-hover:text-primary" />
            <span className="absolute top-2 right-2 h-2 w-2 bg-destructive rounded-full border-2 border-card animate-pulse"></span>
          </Button>
          <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center border text-xs font-semibold text-primary">
            AD
          </div>
        </div>
      </div>
    </nav>
  );
}
