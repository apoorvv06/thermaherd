import { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  ComposedChart,
} from "recharts";

const STRESS_THRESHOLDS = {
  normal: 72,
  moderate: 79,
};

export default function THIChart({ history }) {
  const chartData = useMemo(() => {
    const recent = history.slice(-20);
    return recent.map((entry, i) => ({
      index: i + 1,
      time: new Date(entry.receivedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      thi: entry.thi,
    }));
  }, [history]);

  if (chartData.length === 0) {
    return (
      <div className="h-[240px] flex items-center justify-center text-muted-foreground text-sm">
        Accumulating data points…
      </div>
    );
  }

  const allTHI = chartData.map((d) => d.thi);
  const minTHI = Math.floor(Math.min(...allTHI, 65) - 2);
  const maxTHI = Math.ceil(Math.max(...allTHI, 85) + 2);

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={chartData}
          margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
        >
          <defs>
            <linearGradient id="thiGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(160, 84%, 39%)" stopOpacity={0.3} />
              <stop offset="100%" stopColor="hsl(160, 84%, 39%)" stopOpacity={0.02} />
            </linearGradient>
          </defs>

          <CartesianGrid
            strokeDasharray="3 3"
            stroke="hsl(217, 33%, 17%)"
            vertical={false}
          />

          <XAxis
            dataKey="time"
            tick={{ fill: "hsl(215, 20%, 55%)", fontSize: 10 }}
            axisLine={{ stroke: "hsl(217, 33%, 17%)" }}
            tickLine={false}
            interval="preserveStartEnd"
          />

          <YAxis
            domain={[minTHI, maxTHI]}
            tick={{ fill: "hsl(215, 20%, 55%)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />

          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(222, 47%, 10%)",
              border: "1px solid hsl(217, 33%, 22%)",
              borderRadius: "8px",
              boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
            }}
            labelStyle={{ color: "hsl(210, 40%, 96%)", fontWeight: 600 }}
            itemStyle={{ color: "hsl(160, 84%, 55%)" }}
            formatter={(value) => [`${value}`, "THI"]}
          />

          <ReferenceLine
            y={STRESS_THRESHOLDS.normal}
            stroke="hsl(142, 71%, 45%)"
            strokeDasharray="6 4"
            strokeWidth={1}
            label={{
              value: "Normal <72",
              position: "right",
              fill: "hsl(142, 71%, 45%)",
              fontSize: 10,
            }}
          />
          <ReferenceLine
            y={STRESS_THRESHOLDS.moderate}
            stroke="hsl(45, 93%, 58%)"
            strokeDasharray="6 4"
            strokeWidth={1}
            label={{
              value: "Moderate 72-79",
              position: "right",
              fill: "hsl(45, 93%, 58%)",
              fontSize: 10,
            }}
          />

          <Area
            type="monotone"
            dataKey="thi"
            fill="url(#thiGradient)"
            stroke="none"
          />

          <Line
            type="monotone"
            dataKey="thi"
            stroke="hsl(160, 84%, 45%)"
            strokeWidth={2.5}
            dot={false}
            activeDot={{
              r: 5,
              fill: "hsl(160, 84%, 45%)",
              stroke: "hsl(222, 47%, 6%)",
              strokeWidth: 2,
            }}
            animationDuration={600}
            animationEasing="ease-out"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
