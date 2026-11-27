/**
 * Dispatches real-time broadcast event to notify worker dashboard of admin updates
 */
export const triggerWorkerSync = () => {
  try {
    localStorage.setItem("vew_worker_sync_timestamp", Date.now().toString());
    if (typeof window !== "undefined" && window.BroadcastChannel) {
      const channel = new BroadcastChannel("vew_worker_channel");
      channel.postMessage({ type: "WORKER_DATA_UPDATED", timestamp: Date.now() });
      channel.close();
    }
  } catch (e) {
    console.warn("Worker sync error:", e);
  }
};
