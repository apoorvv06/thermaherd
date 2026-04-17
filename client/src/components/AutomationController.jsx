import { useState, useEffect, useRef, useCallback } from "react";
import useFarmStore from "@/store/useFarmStore";
import { useOverride } from "@/hooks/usePoll";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Fan,
  ShowerHead,
  ShieldAlert,
  Hand,
  Bot,
  BellRing,
  AlertTriangle,
  CheckCircle2,
  X,
  Cpu,
  Droplets,
  Wind,
} from "lucide-react";

function getTier(thi) {
  if (thi > 79) return "severe";
  if (thi > 72) return "moderate";
  return "normal";
}

function getActions(tier) {
  switch (tier) {
    case "severe":
      return { fans: true, sprinklers: true };
    case "moderate":
      return { fans: true, sprinklers: false };
    default:
      return { fans: false, sprinklers: false };
  }
}

function sendBrowserNotification(title, body) {
  if (!("Notification" in window)) return;

  if (Notification.permission === "granted") {
    new Notification(title, { body, icon: "🐄" });
  } else if (Notification.permission !== "denied") {
    Notification.requestPermission().then((perm) => {
      if (perm === "granted") {
        new Notification(title, { body, icon: "🐄" });
      }
    });
  }
}

export default function AutomationController() {
  const sensorData = useFarmStore((s) => s.sensorData);
  const controls = useFarmStore((s) => s.controls);
  const { sendOverride, revertToAuto } = useOverride();

  const prevTierRef = useRef(null);
  const [toasts, setToasts] = useState([]);
  const toastIdRef = useRef(0);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  const addToast = useCallback((message, type = "info") => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    if (!sensorData || controls.mode !== "autonomous") {
      prevTierRef.current = null;
      return;
    }

    const thi = sensorData.thi;
    const currentTier = getTier(thi);

    if (currentTier === prevTierRef.current) return;

    const prevTier = prevTierRef.current;
    prevTierRef.current = currentTier;

    if (prevTier === null) return;

    const actions = getActions(currentTier);
    sendOverride(actions);

    if (currentTier === "severe" && prevTier !== "severe") {
      addToast(
        "🚨 Severe heat stress! Sprinklers & Fans activated.",
        "danger"
      );
      sendBrowserNotification(
        "ThermaHerd AI — Severe Alert",
        `THI ${thi} > 79: Sprinklers & fans activated automatically.`
      );
    } else if (currentTier === "moderate" && prevTier === "normal") {
      addToast("⚠️ Moderate stress detected. Fans activated.", "warning");
      sendBrowserNotification(
        "ThermaHerd AI — Warning",
        `THI ${thi} > 72: Ventilation fans activated.`
      );
    } else if (currentTier === "normal" && prevTier !== "normal") {
      addToast("✅ Conditions normalized. Cooling systems OFF.", "success");
    }
  }, [sensorData?.thi, controls.mode, sendOverride, addToast]);

  const isAuto = controls.mode === "autonomous";

  const handleToggleMode = async () => {
    if (isAuto) {
      await sendOverride({
        fans: controls.fans,
        sprinklers: controls.sprinklers,
      });
      addToast(
        "🔧 Switched to Manual mode. Use buttons to control cooling.",
        "info"
      );
    } else {
      await revertToAuto();
      prevTierRef.current = null;
      addToast(
        "🤖 Switched to Autonomous mode. System will auto-respond.",
        "success"
      );
    }
  };

  const handleManualFans = () => {
    const next = !controls.fans;
    sendOverride({ fans: next, sprinklers: controls.sprinklers });
    addToast(
      next ? "💨 Fans turned ON." : "Fans turned OFF.",
      next ? "info" : "warning"
    );
  };

  const handleManualSprinklers = () => {
    const next = !controls.sprinklers;
    sendOverride({ fans: controls.fans, sprinklers: next });
    addToast(
      next ? "💧 Sprinklers turned ON." : "Sprinklers turned OFF.",
      next ? "info" : "warning"
    );
  };

  const thi = sensorData?.thi ?? 0;
  const tier = getTier(thi);

  return (
    <>
      <Card className="border-border/50 bg-card/80 backdrop-blur-sm overflow-hidden">
        <div
          className={`h-0.5 transition-colors duration-700 ${
            isAuto
              ? "bg-gradient-to-r from-primary/60 via-primary to-primary/60"
              : "bg-gradient-to-r from-amber-500/60 via-amber-400 to-amber-500/60"
          }`}
        />

        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                {isAuto ? (
                  <Cpu className="w-4 h-4 text-primary" />
                ) : (
                  <Hand className="w-4 h-4 text-amber-400" />
                )}
                Automation Controller
              </CardTitle>
              <CardDescription className="mt-1">
                {isAuto
                  ? "System responds automatically to THI thresholds"
                  : "Manual control — you decide when to activate cooling"}
              </CardDescription>
            </div>

            <div className="flex items-center gap-3">
              <span
                className={`text-xs font-medium transition-colors ${
                  !isAuto ? "text-amber-400" : "text-muted-foreground"
                }`}
              >
                Manual
              </span>

              <button
                onClick={handleToggleMode}
                className={`
                  relative inline-flex h-7 w-14 shrink-0 items-center rounded-full
                  transition-all duration-300 cursor-pointer
                  focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background
                  ${
                    isAuto
                      ? "bg-primary shadow-[0_0_14px_rgba(16,185,129,0.25)]"
                      : "bg-muted"
                  }
                `}
                role="switch"
                aria-checked={isAuto}
                aria-label="Toggle automation mode"
                id="automation-mode-toggle"
              >
                <span
                  className={`
                    pointer-events-none inline-block h-5 w-5 rounded-full bg-white
                    shadow-lg ring-0 transition-transform duration-300 ease-in-out
                    ${isAuto ? "translate-x-8" : "translate-x-1"}
                  `}
                />
              </button>

              <span
                className={`text-xs font-medium transition-colors ${
                  isAuto ? "text-primary" : "text-muted-foreground"
                }`}
              >
                Auto
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-3">
            <Badge
              className={`border text-xs ${
                isAuto
                  ? "bg-primary/20 text-primary border-primary/40"
                  : "bg-amber-500/20 text-amber-400 border-amber-500/40"
              }`}
            >
              {isAuto ? (
                <span className="flex items-center gap-1">
                  <Bot className="w-3 h-3" />
                  AUTONOMOUS
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <Hand className="w-3 h-3" />
                  MANUAL
                </span>
              )}
            </Badge>

            {isAuto && (
              <span className="text-xs text-muted-foreground">
                Thresholds:{" "}
                <span className="text-yellow-400 font-medium">72</span>
                {" / "}
                <span className="text-red-400 font-medium">79</span>
              </span>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {isAuto ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <TierIndicator
                  label="Normal"
                  range="THI < 72"
                  active={tier === "normal"}
                  color="emerald"
                  icon={CheckCircle2}
                />
                <TierIndicator
                  label="Moderate"
                  range="THI 72 – 79"
                  active={tier === "moderate"}
                  color="yellow"
                  icon={AlertTriangle}
                />
                <TierIndicator
                  label="Severe"
                  range="THI > 79"
                  active={tier === "severe"}
                  color="red"
                  icon={ShieldAlert}
                />
              </div>

              <div className="rounded-lg border border-border/50 bg-muted/30 p-3">
                <div className="flex items-center gap-1.5 mb-2">
                  <BellRing className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-xs font-semibold text-foreground/80 uppercase tracking-wider">
                    Auto-Actions
                  </span>
                </div>
                <div className="space-y-1.5">
                  <ActionRow
                    condition="THI > 72"
                    action="Ventilation fans ON"
                    icon={Wind}
                    active={tier === "moderate" || tier === "severe"}
                    color="sky"
                  />
                  <ActionRow
                    condition="THI > 79"
                    action="Sprinklers ON + Alert"
                    icon={Droplets}
                    active={tier === "severe"}
                    color="blue"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Tap a device to toggle it ON or OFF.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <ManualToggleButton
                  icon={Fan}
                  label="Fans"
                  active={controls.fans}
                  onClick={handleManualFans}
                  activeColor="sky"
                />
                <ManualToggleButton
                  icon={ShowerHead}
                  label="Sprinklers"
                  active={controls.sprinklers}
                  onClick={handleManualSprinklers}
                  activeColor="blue"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {toasts.length > 0 && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none">
          {toasts.map((toast) => (
            <ToastItem
              key={toast.id}
              toast={toast}
              onDismiss={dismissToast}
            />
          ))}
        </div>
      )}
    </>
  );
}

function TierIndicator({ label, range, active, color, icon: Icon }) {
  const styles = {
    emerald: {
      bg: "bg-emerald-500/15 border-emerald-500/40",
      text: "text-emerald-400",
      dot: "bg-emerald-500",
    },
    yellow: {
      bg: "bg-yellow-500/15 border-yellow-500/40",
      text: "text-yellow-400",
      dot: "bg-yellow-500",
    },
    red: {
      bg: "bg-red-500/15 border-red-500/40",
      text: "text-red-400",
      dot: "bg-red-500",
    },
  };

  const s = styles[color];

  return (
    <div
      className={`rounded-xl border p-3 text-center transition-all duration-500 ${
        active ? `${s.bg} shadow-sm` : "border-border/30 bg-muted/20 opacity-40"
      }`}
    >
      <Icon
        className={`w-5 h-5 mx-auto mb-1.5 transition-colors duration-500 ${
          active ? s.text : "text-muted-foreground"
        }`}
      />
      <p
        className={`text-sm font-semibold transition-colors duration-500 ${
          active ? s.text : "text-muted-foreground"
        }`}
      >
        {label}
      </p>
      <p className="text-[10px] text-muted-foreground mt-0.5">{range}</p>
      {active && (
        <div className="flex justify-center mt-2">
          <span
            className={`w-1.5 h-1.5 rounded-full ${s.dot} animate-pulse`}
          />
        </div>
      )}
    </div>
  );
}

function ActionRow({ condition, action, icon: Icon, active, color }) {
  const colors = {
    sky: "text-sky-400",
    blue: "text-blue-400",
  };

  return (
    <div
      className={`flex items-center gap-2 text-xs transition-opacity duration-500 ${
        active ? "opacity-100" : "opacity-40"
      }`}
    >
      <Icon
        className={`w-3.5 h-3.5 ${
          active ? colors[color] : "text-muted-foreground"
        }`}
      />
      <span className="text-muted-foreground">{condition}</span>
      <span className="text-muted-foreground/60">→</span>
      <span
        className={`font-medium ${
          active ? colors[color] : "text-muted-foreground"
        }`}
      >
        {action}
      </span>
      {active && (
        <Badge className="ml-auto bg-emerald-500/20 text-emerald-400 border-emerald-500/30 border text-[9px] px-1.5 py-0">
          ACTIVE
        </Badge>
      )}
    </div>
  );
}

function ManualToggleButton({
  icon: Icon,
  label,
  active,
  onClick,
  activeColor,
}) {
  const styles = {
    sky: {
      activeBg: "bg-sky-500/15 border-sky-500/40 shadow-[0_0_20px_rgba(56,189,248,0.1)]",
      text: "text-sky-400",
      hover: "hover:bg-sky-500/10 hover:border-sky-500/25",
    },
    blue: {
      activeBg: "bg-blue-500/15 border-blue-500/40 shadow-[0_0_20px_rgba(59,130,246,0.1)]",
      text: "text-blue-400",
      hover: "hover:bg-blue-500/10 hover:border-blue-500/25",
    },
  };

  const s = styles[activeColor];

  return (
    <button
      onClick={onClick}
      className={`
        flex flex-col items-center gap-2.5 rounded-xl border p-5
        transition-all duration-300 cursor-pointer
        ${active ? s.activeBg : `border-border/50 bg-muted/30 ${s.hover}`}
      `}
      id={`manual-toggle-${label.toLowerCase()}`}
    >
      <div
        className={`p-3 rounded-xl transition-all duration-300 ${
          active ? "bg-white/10" : "bg-muted/50"
        }`}
      >
        <Icon
          className={`w-7 h-7 transition-all duration-300 ${
            active ? s.text : "text-muted-foreground"
          } ${active && Icon === Fan ? "animate-spin-slow" : ""}`}
        />
      </div>

      <span
        className={`text-sm font-medium ${
          active ? s.text : "text-foreground/70"
        }`}
      >
        {label}
      </span>

      <div className="flex items-center gap-1.5">
        <span
          className={`w-2 h-2 rounded-full transition-colors duration-300 ${
            active ? "bg-green-400 animate-pulse" : "bg-muted-foreground/40"
          }`}
        />
        <span
          className={`text-xs font-bold uppercase tracking-widest ${
            active ? s.text : "text-muted-foreground"
          }`}
        >
          {active ? "ACTIVE" : "IDLE"}
        </span>
      </div>
    </button>
  );
}

function ToastItem({ toast, onDismiss }) {
  const typeStyles = {
    danger:
      "border-red-500/40 bg-red-950/80 text-red-200 shadow-red-500/10",
    warning:
      "border-yellow-500/40 bg-yellow-950/80 text-yellow-200 shadow-yellow-500/10",
    success:
      "border-emerald-500/40 bg-emerald-950/80 text-emerald-200 shadow-emerald-500/10",
    info: "border-primary/40 bg-emerald-950/80 text-primary shadow-primary/10",
  };

  const iconColor = {
    danger: "text-red-400",
    warning: "text-yellow-400",
    success: "text-emerald-400",
    info: "text-primary",
  };

  return (
    <div
      className={`
        pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3
        shadow-2xl backdrop-blur-xl animate-toast-in
        ${typeStyles[toast.type] || typeStyles.info}
      `}
      role="alert"
    >
      <BellRing
        className={`w-4 h-4 shrink-0 mt-0.5 ${
          iconColor[toast.type] || iconColor.info
        }`}
      />
      <p className="text-sm flex-1 leading-snug">{toast.message}</p>
      <button
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 rounded-md p-1 hover:bg-white/10 transition-colors"
        aria-label="Dismiss notification"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
