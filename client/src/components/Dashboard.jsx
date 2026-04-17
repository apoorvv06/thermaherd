import { useMemo } from "react";
import useFarmStore from "@/store/useFarmStore";
import { usePoll } from "@/hooks/usePoll";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import THIChart from "@/components/THIChart";
import AutomationController from "@/components/AutomationController";
import {
  Thermometer,
  Droplets,
  Activity,
  Wifi,
  WifiOff,
  Heart,
  Gauge,
  AlertTriangle,
  Clock,
} from "lucide-react";

export default function Dashboard() {
  const { isConnected, error } = usePoll();
  const sensorData = useFarmStore((s) => s.sensorData);
  const stressClassification = useFarmStore((s) => s.stressClassification);

  const lastUpdated = useFarmStore((s) => s.lastUpdated);
  const history = useFarmStore((s) => s.history);

  const stressColors = useMemo(() => {
    switch (stressClassification) {
      case "Severe":
        return {
          bg: "from-red-500/20 to-red-900/10",
          border: "border-red-500/40",
          text: "text-red-400",
          glow: "shadow-red-500/20",
          badge: "bg-red-500/20 text-red-400 border-red-500/40",
          dot: "bg-red-500",
          label: "🔴 Severe Heat Stress",
        };
      case "Moderate":
        return {
          bg: "from-yellow-500/20 to-amber-900/10",
          border: "border-yellow-500/40",
          text: "text-yellow-400",
          glow: "shadow-yellow-500/20",
          badge: "bg-yellow-500/20 text-yellow-400 border-yellow-500/40",
          dot: "bg-yellow-500",
          label: "🟡 Moderate Stress",
        };
      default:
        return {
          bg: "from-emerald-500/20 to-emerald-900/10",
          border: "border-emerald-500/40",
          text: "text-emerald-400",
          glow: "shadow-emerald-500/20",
          badge: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
          dot: "bg-emerald-500",
          label: "🟢 Normal",
        };
    }
  }, [stressClassification]);

  if (!sensorData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative mx-auto w-16 h-16">
            <div className="absolute inset-0 rounded-full border-4 border-muted" />
            <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          </div>
          <p className="text-muted-foreground text-lg">
            Connecting to sensor network…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 pt-14 pb-6 md:px-8 lg:px-12">
      <header className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight flex items-center gap-3">
            <span className="text-4xl">🐄</span>
            ThermaHerd
            <span className="text-primary font-light">AI</span>
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Real-time Livestock Heat-Stress Monitoring
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border ${
              isConnected
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-red-500/10 border-red-500/30 text-red-400"
            }`}
          >
            {isConnected ? (
              <Wifi className="w-3.5 h-3.5" />
            ) : (
              <WifiOff className="w-3.5 h-3.5" />
            )}
            {isConnected ? "Live" : error || "Disconnected"}
          </div>

          {lastUpdated && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="w-3.5 h-3.5" />
              {new Date(lastUpdated).toLocaleTimeString()}
            </div>
          )}
        </div>
      </header>

      <div
        className={`mb-6 rounded-xl border bg-gradient-to-r ${stressColors.bg} ${stressColors.border} p-4 flex items-center justify-between transition-all duration-500`}
      >
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${stressColors.dot} animate-pulse`} />
          <span className={`font-semibold text-lg ${stressColors.text}`}>
            {stressColors.label}
          </span>
        </div>
        <Badge className={`${stressColors.badge} border text-sm px-3 py-1`}>
          THI {sensorData.thi}
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          icon={Gauge}
          label="THI Index"
          value={sensorData.thi}
          subtitle="Temperature-Humidity Index"
          color={stressColors.text}
          borderColor={stressColors.border}
        />
        <StatCard
          icon={Thermometer}
          label="Ambient Temp"
          value={`${sensorData.ambientTemp}°C`}
          subtitle="Environmental temperature"
          color={
            sensorData.ambientTemp > 38
              ? "text-red-400"
              : sensorData.ambientTemp > 30
              ? "text-yellow-400"
              : "text-emerald-400"
          }
          borderColor={
            sensorData.ambientTemp > 38
              ? "border-red-500/30"
              : sensorData.ambientTemp > 30
              ? "border-yellow-500/30"
              : "border-emerald-500/30"
          }
        />
        <StatCard
          icon={Droplets}
          label="Humidity"
          value={`${sensorData.humidity}%`}
          subtitle="Relative humidity"
          color={
            sensorData.humidity > 75
              ? "text-blue-400"
              : "text-sky-400"
          }
          borderColor={
            sensorData.humidity > 75
              ? "border-blue-500/30"
              : "border-sky-500/30"
          }
        />
        <StatCard
          icon={AlertTriangle}
          label="Stress Level"
          value={stressClassification}
          subtitle={`Body: ${sensorData.bodyTemp}°C`}
          color={stressColors.text}
          borderColor={stressColors.border}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Card className="lg:col-span-2 border-border/50 bg-card/80 backdrop-blur-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary" />
                  THI Trend
                </CardTitle>
                <CardDescription>
                  Last {Math.min(history.length, 20)} readings
                </CardDescription>
              </div>
              <Badge
                className={`${stressColors.badge} border`}
              >
                Current: {sensorData.thi}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <THIChart history={history} />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-400" />
                Vitals
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Heart Rate</span>
                <span className="text-xl font-bold text-rose-400">
                  {sensorData.heartRate}
                  <span className="text-xs font-normal ml-1 text-muted-foreground">
                    bpm
                  </span>
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-1.5">
                <div
                  className="bg-gradient-to-r from-rose-500 to-rose-400 h-1.5 rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: `${Math.min(
                      ((sensorData.heartRate - 60) / 60) * 100,
                      100
                    )}%`,
                  }}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-sm text-muted-foreground">Body Temp</span>
                <span className="text-xl font-bold text-orange-400">
                  {sensorData.bodyTemp}
                  <span className="text-xs font-normal ml-0.5 text-muted-foreground">
                    °C
                  </span>
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-1.5">
                <div
                  className="bg-gradient-to-r from-orange-500 to-amber-400 h-1.5 rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: `${Math.min(
                      ((sensorData.bodyTemp - 38) / 2.5) * 100,
                      100
                    )}%`,
                  }}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-sm text-muted-foreground">Activity</span>
                <Badge
                  className={`text-xs ${
                    sensorData.activityLevel === "high"
                      ? "bg-violet-500/20 text-violet-400 border-violet-500/30"
                      : sensorData.activityLevel === "moderate"
                      ? "bg-blue-500/20 text-blue-400 border-blue-500/30"
                      : "bg-slate-500/20 text-slate-400 border-slate-500/30"
                  } border`}
                >
                  {sensorData.activityLevel.toUpperCase()}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <AutomationController />

      <footer className="mt-8 text-center text-xs text-muted-foreground/60">
        Sensor ID: {sensorData.sensorId} · Data refreshes every 3 seconds
      </footer>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, subtitle, color, borderColor }) {
  return (
    <Card
      className={`${borderColor} bg-card/80 backdrop-blur-sm hover:shadow-lg transition-all duration-300 group`}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="p-2 rounded-lg bg-muted/80 group-hover:bg-muted transition-colors">
            <Icon className={`w-5 h-5 ${color}`} />
          </div>
        </div>
        <p className={`text-3xl font-bold ${color} tracking-tight`}>{value}</p>
        <p className="text-sm font-medium text-foreground/80 mt-1">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
      </CardContent>
    </Card>
  );
}
