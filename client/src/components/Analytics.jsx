import { useState, useEffect, useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BarChart3,
  Thermometer,
  Droplets,
  AlertTriangle,
  Clock,
  ShieldAlert,
  Sun,
  Wind,
  ShowerHead,
  Umbrella,
  Leaf,
  TrendingUp,
  Lightbulb,
  Gauge,
  Moon,
  RefreshCw,
  MapPin,
  CheckCircle2,
} from "lucide-react";

const LOCATION = { lat: 29.69, lon: 76.98, name: "Karnal, Haryana" };
const THI_MODERATE = 72;
const THI_SEVERE = 79;

const BAR_COLORS = {
  normal: "hsl(160, 84%, 39%)",
  moderate: "hsl(45, 93%, 58%)",
  severe: "hsl(0, 63%, 50%)",
};

const PRIORITY_STYLES = {
  critical: "bg-red-500/20 text-red-400 border-red-500/30",
  high: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  medium: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  low: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
};

function calculateTHI(T, RH) {
  return parseFloat((0.8 * T + (RH / 100) * (T - 14.4) + 46.4).toFixed(1));
}

function getTier(thi) {
  if (thi > THI_SEVERE) return "severe";
  if (thi >= THI_MODERATE) return "moderate";
  return "normal";
}

function getTierLabel(tier) {
  return tier === "severe"
    ? "Severe"
    : tier === "moderate"
    ? "Moderate"
    : "Normal";
}

function generateMockForecast() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Array.from({ length: 48 }, (_, i) => {
    const date = new Date(today.getTime() + i * 3600000);
    const hour = date.getHours();
    const dayIndex = Math.floor(i / 24);

    const dayWarmth = dayIndex * 1.5;
    const temp =
      30 +
      dayWarmth +
      10 * Math.cos(((hour - 15) * Math.PI) / 12) +
      (Math.random() - 0.5) * 2;

    const humidity =
      55 -
      15 * Math.cos(((hour - 15) * Math.PI) / 12) +
      (Math.random() - 0.5) * 5;

    return {
      time: date,
      temperature: parseFloat(Math.max(18, Math.min(46, temp)).toFixed(1)),
      humidity: parseFloat(Math.max(25, Math.min(90, humidity)).toFixed(1)),
    };
  });
}

function processForecasts(rawData) {
  return rawData.map((d, i) => {
    const thi = calculateTHI(d.temperature, d.humidity);
    const time = d.time instanceof Date ? d.time : new Date(d.time);
    return {
      index: i,
      time,
      hour: time.getHours(),
      dayIndex: Math.floor(i / 24),
      temperature: d.temperature,
      humidity: d.humidity,
      thi,
      tier: getTier(thi),
      timeLabel: time.toLocaleTimeString([], {
        hour: "numeric",
        hour12: true,
      }),
      dateLabel: time.toLocaleDateString([], {
        weekday: "short",
        month: "short",
        day: "numeric",
      }),
      fullLabel: time.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    };
  });
}

function generateRecommendations(data) {
  const recs = [];
  const stressHours = data.filter((d) => d.thi >= THI_MODERATE);
  const severeHours = data.filter((d) => d.thi > THI_SEVERE);
  const normalHours = data.filter((d) => d.thi < THI_MODERATE);
  const peakTHI = Math.max(...data.map((d) => d.thi));

  let peakWindow = null;
  let currentRun = null;

  data.forEach((d) => {
    if (d.thi >= THI_MODERATE) {
      if (!currentRun) currentRun = { start: d, end: d };
      else currentRun.end = d;
    } else {
      if (currentRun) {
        if (!peakWindow || currentRun.end.index - currentRun.start.index > peakWindow.end.index - peakWindow.start.index) {
          peakWindow = currentRun;
        }
        currentRun = null;
      }
    }
  });
  if (currentRun) {
    if (!peakWindow || currentRun.end.index - currentRun.start.index > peakWindow.end.index - peakWindow.start.index) {
      peakWindow = currentRun;
    }
  }

  if (peakWindow) {
    recs.push({
      id: "water",
      icon: Droplets,
      priority: severeHours.length > 0 ? "critical" : "high",
      color: "blue",
      title: "Increase Water Availability",
      description: `Ensure unlimited water access between ${peakWindow.start.timeLabel} – ${peakWindow.end.timeLabel}. Cattle water intake rises 20-50% during heat stress. Add supplemental troughs in shaded areas.`,
      timing: `${peakWindow.start.timeLabel} – ${peakWindow.end.timeLabel}`,
    });
  }

  if (severeHours.length > 0) {
    recs.push({
      id: "shade",
      icon: Umbrella,
      priority: "critical",
      color: "red",
      title: "Mandatory Shade & Shelter",
      description: `${severeHours.length} hours of severe heat stress (THI > 79) predicted. Move all livestock to covered areas. Natural shade reduces radiant heat load by 30-50%.`,
      timing: `${severeHours.length}h severe stress forecasted`,
    });
  }

  const earlyMorning = normalHours.filter(
    (d) => d.hour >= 4 && d.hour <= 8
  );
  const evening = normalHours.filter((d) => d.hour >= 18 && d.hour <= 22);
  const windows = [];
  if (earlyMorning.length > 0)
    windows.push(
      `${earlyMorning[0].timeLabel} – ${earlyMorning[earlyMorning.length - 1].timeLabel}`
    );
  if (evening.length > 0)
    windows.push(
      `${evening[0].timeLabel} – ${evening[evening.length - 1].timeLabel}`
    );

  if (windows.length > 0) {
    recs.push({
      id: "grazing",
      icon: Leaf,
      priority: "high",
      color: "emerald",
      title: "Optimal Grazing Schedule",
      description: `Restrict outdoor grazing to low-stress windows: ${windows.join(" and ")}. Avoid midday exposure when THI peaks above 72.`,
      timing: windows.join(", "),
    });
  }

  if (stressHours.length > 6) {
    recs.push({
      id: "feed",
      icon: Clock,
      priority: "medium",
      color: "amber",
      title: "Adjust Feeding Schedule",
      description:
        "Shift 60-70% of daily feed ration to cooler hours (early morning and late evening). Heat-stressed cattle reduce voluntary intake by 10-25%. Consider adding electrolytes to drinking water.",
      timing: "Early morning & late evening",
    });
  }

  const nightHours = data.filter((d) => d.hour >= 20 || d.hour <= 5);
  const nightAvgTHI =
    nightHours.reduce((s, d) => s + d.thi, 0) / (nightHours.length || 1);

  if (nightAvgTHI < THI_MODERATE) {
    recs.push({
      id: "ventilation",
      icon: Wind,
      priority: "medium",
      color: "sky",
      title: "Maximize Night Ventilation",
      description: `Nighttime THI drops to ~${nightAvgTHI.toFixed(0)}. Open barn doors and run fans from 8 PM – 6 AM to accelerate cattle body temperature recovery.`,
      timing: "8:00 PM – 6:00 AM",
    });
  }

  if (peakTHI > THI_SEVERE) {
    recs.push({
      id: "sprinkler",
      icon: ShowerHead,
      priority: "high",
      color: "violet",
      title: "Pre-Cooling Sprinkler Protocol",
      description:
        "Activate sprinklers 30 minutes before peak heat. Use intermittent wetting cycles (3 min ON, 10 min OFF) for maximum evaporative cooling with minimal water waste.",
      timing: "Start 30 min before peak",
    });
  }

  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  recs.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  return recs;
}

function ForecastTooltip({ active, payload }) {
  if (!active || !payload?.[0]) return null;
  const d = payload[0].payload;
  const tier = getTier(d.thi);
  const tierColors = {
    normal: "text-emerald-400",
    moderate: "text-yellow-400",
    severe: "text-red-400",
  };

  return (
    <div className="rounded-xl border border-border/60 bg-card/95 backdrop-blur-xl px-4 py-3 shadow-2xl">
      <p className="text-xs font-semibold text-foreground mb-0.5">
        {d.dateLabel}
      </p>
      <p className="text-xs text-muted-foreground mb-2">{d.fullLabel}</p>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-6">
          <span className="text-xs text-muted-foreground">THI</span>
          <span className={`text-sm font-bold ${tierColors[tier]}`}>
            {d.thi}{" "}
            <span className="text-[10px] font-normal">
              {getTierLabel(tier)}
            </span>
          </span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-xs text-muted-foreground">Temp</span>
          <span className="text-sm font-semibold text-foreground">
            {d.temperature}°C
          </span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-xs text-muted-foreground">Humidity</span>
          <span className="text-sm font-semibold text-foreground">
            {d.humidity}%
          </span>
        </div>
      </div>
    </div>
  );
}

export default function Analytics() {
  const [rawData, setRawData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchForecast = async () => {
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${LOCATION.lat}&longitude=${LOCATION.lon}&hourly=temperature_2m,relative_humidity_2m&forecast_days=2&timezone=auto`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();

      const processed = json.hourly.time.map((t, i) => ({
        time: new Date(t),
        temperature: json.hourly.temperature_2m[i],
        humidity: json.hourly.relative_humidity_2m[i],
      }));

      setRawData(processed);
      setSource("api");
    } catch (err) {
      console.error("[Analytics] API failed, using mock data:", err.message);
      setRawData(generateMockForecast());
      setSource("mock");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchForecast();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchForecast();
  };

  const forecastData = useMemo(() => {
    if (!rawData) return null;
    return processForecasts(rawData);
  }, [rawData]);

  const recommendations = useMemo(() => {
    if (!forecastData) return [];
    return generateRecommendations(forecastData);
  }, [forecastData]);

  const stats = useMemo(() => {
    if (!forecastData) return null;

    const peakEntry = forecastData.reduce((max, d) =>
      d.thi > max.thi ? d : max
    );
    const stressHours = forecastData.filter(
      (d) => d.thi >= THI_MODERATE
    ).length;
    const severeHours = forecastData.filter(
      (d) => d.thi > THI_SEVERE
    ).length;

    const daytime = forecastData.filter(
      (d) => d.hour >= 5 && d.hour <= 20
    );
    const coolest = daytime.sort((a, b) => a.thi - b.thi)[0];

    return {
      peakTHI: peakEntry.thi,
      peakTime: peakEntry.fullLabel,
      peakDay: peakEntry.dateLabel,
      peakTier: peakEntry.tier,
      stressHours,
      severeHours,
      bestWindow: coolest?.timeLabel ?? "N/A",
      avgTHI: parseFloat(
        (
          forecastData.reduce((s, d) => s + d.thi, 0) / forecastData.length
        ).toFixed(1)
      ),
    };
  }, [forecastData]);

  const nowIndex = useMemo(() => {
    if (!forecastData) return -1;
    const now = Date.now();
    return forecastData.findIndex((d, i) => {
      const thisTime = d.time.getTime();
      const nextTime = forecastData[i + 1]?.time.getTime() ?? Infinity;
      return now >= thisTime && now < nextTime;
    });
  }, [forecastData]);

  const dayLabels = useMemo(() => {
    if (!forecastData) return [];
    const seen = new Set();
    return forecastData
      .filter((d) => {
        const key = d.dateLabel;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((d) => ({ label: d.dateLabel, index: d.index }));
  }, [forecastData]);

  const yDomain = useMemo(() => {
    if (!forecastData) return [60, 95];
    const allTHI = forecastData.map((d) => d.thi);
    return [
      Math.floor(Math.min(...allTHI) - 3),
      Math.ceil(Math.max(...allTHI) + 3),
    ];
  }, [forecastData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative mx-auto w-16 h-16">
            <div className="absolute inset-0 rounded-full border-4 border-muted" />
            <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          </div>
          <p className="text-muted-foreground text-lg">
            Fetching 48-hour forecast…
          </p>
          <p className="text-muted-foreground/60 text-sm">
            <MapPin className="w-3.5 h-3.5 inline mr-1" />
            {LOCATION.name}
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
            <BarChart3 className="w-8 h-8 text-primary" />
            48-Hour Forecast
          </h1>
          <p className="text-muted-foreground mt-1 text-sm flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            {LOCATION.name} · Predictive heat-stress analysis
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge
            className={`border text-xs ${
              source === "api"
                ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                : "bg-amber-500/20 text-amber-400 border-amber-500/30"
            }`}
          >
            {source === "api" ? (
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Open-Meteo Live
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                Simulated Data
              </span>
            )}
          </Badge>

          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground border border-border/50 hover:bg-muted/50 hover:text-foreground transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>
      </header>

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <SummaryCard
            icon={TrendingUp}
            label="Peak THI"
            value={stats.peakTHI}
            subtitle={`${stats.peakTime} · ${stats.peakDay}`}
            color={
              stats.peakTier === "severe"
                ? "text-red-400"
                : stats.peakTier === "moderate"
                ? "text-yellow-400"
                : "text-emerald-400"
            }
            borderColor={
              stats.peakTier === "severe"
                ? "border-red-500/30"
                : stats.peakTier === "moderate"
                ? "border-yellow-500/30"
                : "border-emerald-500/30"
            }
          />
          <SummaryCard
            icon={AlertTriangle}
            label="Stress Hours"
            value={`${stats.stressHours}/48`}
            subtitle="Hours with THI ≥ 72"
            color={
              stats.stressHours > 24
                ? "text-red-400"
                : stats.stressHours > 12
                ? "text-yellow-400"
                : "text-emerald-400"
            }
            borderColor={
              stats.stressHours > 24
                ? "border-red-500/30"
                : stats.stressHours > 12
                ? "border-yellow-500/30"
                : "border-emerald-500/30"
            }
          />
          <SummaryCard
            icon={ShieldAlert}
            label="Severe Hours"
            value={`${stats.severeHours}/48`}
            subtitle="Hours with THI > 79"
            color={stats.severeHours > 0 ? "text-red-400" : "text-emerald-400"}
            borderColor={
              stats.severeHours > 0
                ? "border-red-500/30"
                : "border-emerald-500/30"
            }
          />
          <SummaryCard
            icon={Sun}
            label="Coolest Daytime"
            value={stats.bestWindow}
            subtitle={`Avg THI: ${stats.avgTHI}`}
            color="text-sky-400"
            borderColor="border-sky-500/30"
          />
        </div>
      )}

      <Card className="border-border/50 bg-card/80 backdrop-blur-sm mb-6">
        <CardHeader className="pb-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Gauge className="w-4 h-4 text-primary" />
                Hourly THI Forecast
              </CardTitle>
              <CardDescription>
                Color-coded by stress severity ·{" "}
                {forecastData?.length ?? 0} hours
              </CardDescription>
            </div>

            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm"
                  style={{ backgroundColor: BAR_COLORS.normal }}
                />
                Normal &lt; 72
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm"
                  style={{ backgroundColor: BAR_COLORS.moderate }}
                />
                Moderate 72–79
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm"
                  style={{ backgroundColor: BAR_COLORS.severe }}
                />
                Severe &gt; 79
              </span>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {dayLabels.length > 1 && (
            <div className="flex mb-1 text-[10px] text-muted-foreground font-medium px-8">
              {dayLabels.map((day, i) => (
                <div
                  key={day.label}
                  className="flex-1"
                  style={{ textAlign: i === 0 ? "left" : "right" }}
                >
                  {day.label}
                </div>
              ))}
            </div>
          )}

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={forecastData}
                margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                barCategoryGap="8%"
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(217, 33%, 17%)"
                  vertical={false}
                />

                <XAxis
                  dataKey="timeLabel"
                  interval={5}
                  tick={{ fill: "hsl(215, 20%, 55%)", fontSize: 10 }}
                  axisLine={{ stroke: "hsl(217, 33%, 17%)" }}
                  tickLine={false}
                />

                <YAxis
                  domain={yDomain}
                  tick={{ fill: "hsl(215, 20%, 55%)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  content={<ForecastTooltip />}
                  cursor={{ fill: "hsl(217, 33%, 12%)" }}
                />

                <ReferenceLine
                  y={THI_MODERATE}
                  stroke="hsl(45, 93%, 58%)"
                  strokeDasharray="6 4"
                  strokeWidth={1}
                  label={{
                    value: "72",
                    position: "left",
                    fill: "hsl(45, 93%, 58%)",
                    fontSize: 10,
                  }}
                />
                <ReferenceLine
                  y={THI_SEVERE}
                  stroke="hsl(0, 63%, 50%)"
                  strokeDasharray="6 4"
                  strokeWidth={1}
                  label={{
                    value: "79",
                    position: "left",
                    fill: "hsl(0, 63%, 50%)",
                    fontSize: 10,
                  }}
                />

                {nowIndex >= 0 && (
                  <ReferenceLine
                    x={forecastData[nowIndex]?.timeLabel}
                    stroke="hsl(210, 40%, 96%)"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={{
                      value: "Now",
                      position: "top",
                      fill: "hsl(210, 40%, 96%)",
                      fontSize: 10,
                      fontWeight: 600,
                    }}
                  />
                )}

                {forecastData?.length > 24 && (
                  <ReferenceLine
                    x={forecastData[24]?.timeLabel}
                    stroke="hsl(217, 33%, 25%)"
                    strokeWidth={1}
                  />
                )}

                <Bar
                  dataKey="thi"
                  radius={[2, 2, 0, 0]}
                  animationDuration={800}
                  animationEasing="ease-out"
                >
                  {forecastData?.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={BAR_COLORS[entry.tier]}
                      fillOpacity={0.85}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {forecastData && forecastData.length > 24 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <DayCard
            data={forecastData.filter((d) => d.dayIndex === 0)}
            dayLabel={dayLabels[0]?.label ?? "Day 1"}
            icon={Sun}
          />
          <DayCard
            data={forecastData.filter((d) => d.dayIndex === 1)}
            dayLabel={dayLabels[1]?.label ?? "Day 2"}
            icon={Moon}
          />
        </div>
      )}

      {recommendations.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Lightbulb className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold text-foreground">
              Actionable Recommendations
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map((rec) => (
              <RecommendationCard key={rec.id} rec={rec} />
            ))}
          </div>
        </div>
      )}

      <footer className="mt-8 text-center text-xs text-muted-foreground/60">
        Forecast data from{" "}
        {source === "api" ? "Open-Meteo Weather API" : "simulated model"} ·
        Location: {LOCATION.name} ({LOCATION.lat}°N, {LOCATION.lon}°E)
      </footer>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, subtitle, color, borderColor }) {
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

function DayCard({ data, dayLabel, icon: Icon }) {
  if (!data || data.length === 0) return null;

  const peak = Math.max(...data.map((d) => d.thi));
  const low = Math.min(...data.map((d) => d.thi));
  const avg = (data.reduce((s, d) => s + d.thi, 0) / data.length).toFixed(1);
  const stressCount = data.filter((d) => d.thi >= THI_MODERATE).length;
  const severeCount = data.filter((d) => d.thi > THI_SEVERE).length;
  const peakTier = getTier(peak);

  const tierColors = {
    normal: "text-emerald-400",
    moderate: "text-yellow-400",
    severe: "text-red-400",
  };

  return (
    <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Icon className="w-4 h-4 text-primary" />
          {dayLabel}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className={`text-2xl font-bold ${tierColors[peakTier]}`}>
              {peak}
            </p>
            <p className="text-[10px] text-muted-foreground mt-1">Peak THI</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-foreground">{avg}</p>
            <p className="text-[10px] text-muted-foreground mt-1">Avg THI</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-sky-400">{low}</p>
            <p className="text-[10px] text-muted-foreground mt-1">Low THI</p>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
            <span>24-hour breakdown</span>
            <span>
              {stressCount}h stress · {severeCount}h severe
            </span>
          </div>
          <div className="flex rounded-full h-2 overflow-hidden bg-muted/50">
            <div
              className="bg-emerald-500 transition-all duration-500"
              style={{
                width: `${((24 - stressCount) / 24) * 100}%`,
              }}
            />
            <div
              className="bg-yellow-500 transition-all duration-500"
              style={{
                width: `${((stressCount - severeCount) / 24) * 100}%`,
              }}
            />
            <div
              className="bg-red-500 transition-all duration-500"
              style={{
                width: `${(severeCount / 24) * 100}%`,
              }}
            />
          </div>
          <div className="flex justify-between mt-1 text-[9px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Normal
            </span>
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-500" />
              Moderate
            </span>
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
              Severe
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function RecommendationCard({ rec }) {
  const Icon = rec.icon;

  const iconBgColors = {
    red: "bg-red-500/15",
    blue: "bg-blue-500/15",
    emerald: "bg-emerald-500/15",
    amber: "bg-amber-500/15",
    sky: "bg-sky-500/15",
    violet: "bg-violet-500/15",
  };

  const iconTextColors = {
    red: "text-red-400",
    blue: "text-blue-400",
    emerald: "text-emerald-400",
    amber: "text-amber-400",
    sky: "text-sky-400",
    violet: "text-violet-400",
  };

  return (
    <Card className="border-border/50 bg-card/80 backdrop-blur-sm hover:shadow-lg transition-all duration-300 group">
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          <div
            className={`shrink-0 p-2.5 rounded-xl ${
              iconBgColors[rec.color] || "bg-muted"
            } group-hover:scale-110 transition-transform duration-300`}
          >
            <Icon
              className={`w-5 h-5 ${
                iconTextColors[rec.color] || "text-muted-foreground"
              }`}
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <h3 className="text-sm font-semibold text-foreground truncate">
                {rec.title}
              </h3>
              <Badge
                className={`shrink-0 border text-[10px] px-1.5 py-0 ${
                  PRIORITY_STYLES[rec.priority]
                }`}
              >
                {rec.priority.toUpperCase()}
              </Badge>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed mb-2">
              {rec.description}
            </p>

            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground/70">
              <Clock className="w-3 h-3" />
              {rec.timing}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
