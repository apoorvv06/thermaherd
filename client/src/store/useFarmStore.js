import { create } from "zustand";

const MAX_HISTORY = 60;

const useFarmStore = create((set, get) => ({
  sensorData: null,
  history: [],
  stressClassification: "Normal",

  controls: {
    mode: "autonomous",
    fans: false,
    sprinklers: false,
  },

  isConnected: false,
  lastUpdated: null,
  error: null,

  updateSensorData: (payload) => {
    const { stressClassification, controls, ...sensorFields } = payload;

    set((state) => {
      const newEntry = {
        ...sensorFields,
        receivedAt: Date.now(),
      };

      const history = [...state.history, newEntry].slice(-MAX_HISTORY);

      return {
        sensorData: sensorFields,
        stressClassification,
        controls: controls ?? state.controls,
        history,
        isConnected: true,
        lastUpdated: new Date().toISOString(),
        error: null,
      };
    });
  },

  setControls: (newControls) => {
    set((state) => ({
      controls: { ...state.controls, ...newControls },
    }));
  },

  setError: (error) => {
    set({ error, isConnected: false });
  },

  reset: () => {
    set({
      sensorData: null,
      history: [],
      stressClassification: "Normal",
      controls: { mode: "autonomous", fans: false, sprinklers: false },
      isConnected: false,
      lastUpdated: null,
      error: null,
    });
  },
}));

export default useFarmStore;
