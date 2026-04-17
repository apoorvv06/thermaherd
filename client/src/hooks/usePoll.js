import { useEffect, useRef, useCallback } from "react";
import useFarmStore from "@/store/useFarmStore";

const API_STATUS_URL = "/api/v1/livestock/status";
const POLL_INTERVAL = 3000;

export function usePoll() {
  const updateSensorData = useFarmStore((s) => s.updateSensorData);
  const setError = useFarmStore((s) => s.setError);
  const isConnected = useFarmStore((s) => s.isConnected);
  const error = useFarmStore((s) => s.error);

  const intervalRef = useRef(null);
  const isMountedRef = useRef(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(API_STATUS_URL);

      if (!res.ok) {
        throw new Error(`Server responded with ${res.status}`);
      }

      const json = await res.json();

      if (!isMountedRef.current) return;

      if (json.success && json.data) {
        updateSensorData(json.data);
      } else {
        throw new Error(json.error || "Invalid response shape");
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      setError(err.message);
      console.error("[usePoll] Fetch failed:", err.message);
    }
  }, [updateSensorData, setError]);

  useEffect(() => {
    isMountedRef.current = true;
    fetchData();
    intervalRef.current = setInterval(fetchData, POLL_INTERVAL);

    return () => {
      isMountedRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [fetchData]);

  return {
    isConnected,
    error,
    refetch: fetchData,
  };
}

export function useOverride() {
  const setControls = useFarmStore((s) => s.setControls);
  const controlsRef = useRef(false);

  const sendOverride = useCallback(
    async ({ fans, sprinklers }) => {
      controlsRef.current = true;
      try {
        setControls({ mode: "manual", fans, sprinklers });

        const res = await fetch("/api/v1/controls/override", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fans, sprinklers }),
        });

        const json = await res.json();

        if (!json.success) {
          throw new Error(json.error || "Override failed");
        }

        setControls(json.controls);
      } catch (err) {
        console.error("[useOverride]", err.message);
      } finally {
        controlsRef.current = false;
      }
    },
    [setControls]
  );

  const revertToAuto = useCallback(async () => {
    controlsRef.current = true;
    try {
      setControls({ mode: "autonomous", fans: false, sprinklers: false });

      const res = await fetch("/api/v1/controls/override", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "autonomous" }),
      });

      const json = await res.json();

      if (!json.success) {
        throw new Error(json.error || "Revert failed");
      }

      setControls(json.controls);
    } catch (err) {
      console.error("[useOverride]", err.message);
    } finally {
      controlsRef.current = false;
    }
  }, [setControls]);

  return { sendOverride, revertToAuto };
}

export default usePoll;
