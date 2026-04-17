import { useState } from "react";
import Dashboard from "@/components/Dashboard";
import Analytics from "@/components/Analytics";
import { LayoutDashboard, BarChart3 } from "lucide-react";
import "./App.css";

function App() {
  const [activePage, setActivePage] = useState("dashboard");

  return (
    <>
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex gap-0.5 bg-card/90 backdrop-blur-xl border border-border/50 p-1 rounded-full shadow-2xl">
        <NavTab
          active={activePage === "dashboard"}
          onClick={() => setActivePage("dashboard")}
          icon={LayoutDashboard}
          label="Dashboard"
        />
        <NavTab
          active={activePage === "analytics"}
          onClick={() => setActivePage("analytics")}
          icon={BarChart3}
          label="Analytics"
        />
      </div>

      {activePage === "dashboard" ? <Dashboard /> : <Analytics />}
    </>
  );
}

function NavTab({ active, onClick, icon: Icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`
        flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold
        tracking-wide transition-all duration-300 cursor-pointer
        ${
          active
            ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
        }
      `}
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </button>
  );
}

export default App;
