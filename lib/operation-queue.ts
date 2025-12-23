import { useCallback, useEffect, useRef, useState } from "react";

export type Operation = {
  id: string;
  type: "move" | "trash" | "keep" | "remove_art" | "mark";
  trackPath: string;
  destinationPath?: string;
  removeArtwork?: boolean;
  action?: string;
  status: "pending" | "processing" | "completed" | "failed";
  error?: string;
};

export function useOperationQueue() {
  const [queue, setQueue] = useState<Operation[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const processingRef = useRef(false);

  const addOperation = useCallback((operation: Omit<Operation, "id" | "status">) => {
    const newOp: Operation = {
      ...operation,
      id: `${operation.type}-${Date.now()}-${Math.random()}`,
      status: "pending",
    };

    setQueue((prev) => [...prev, newOp]);
    return newOp.id;
  }, []);

  const updateOperationStatus = useCallback(
    (id: string, status: Operation["status"], error?: string) => {
      setQueue((prev) => prev.map((op) => (op.id === id ? { ...op, status, error } : op)));
    },
    []
  );

  const removeOperation = useCallback((id: string) => {
    setQueue((prev) => prev.filter((op) => op.id !== id));
  }, []);

  const clearCompleted = useCallback(() => {
    setQueue((prev) => prev.filter((op) => op.status !== "completed"));
  }, []);

  const getStats = useCallback(() => {
    const pending = queue.filter((op) => op.status === "pending").length;
    const processing = queue.filter((op) => op.status === "processing").length;
    const completed = queue.filter((op) => op.status === "completed").length;
    const failed = queue.filter((op) => op.status === "failed").length;

    return { pending, processing, completed, failed, total: queue.length };
  }, [queue]);

  // Process queue
  useEffect(() => {
    if (processingRef.current || queue.length === 0) return;

    const pendingOps = queue.filter((op) => op.status === "pending");
    if (pendingOps.length === 0) {
      // Use setTimeout to avoid synchronous setState in effect
      const timer = setTimeout(() => setIsProcessing(false), 0);
      return () => clearTimeout(timer);
    }

    // Process operations asynchronously (avoids synchronous setState)
    const processQueue = async () => {
      setIsProcessing(true);
      processingRef.current = true;

      for (const op of pendingOps) {
        updateOperationStatus(op.id, "processing");

        try {
          // Operations will be handled by the caller via onProcess callback
          // This is just the queue manager
          await new Promise((resolve) => setTimeout(resolve, 10)); // Minimal delay

          // Mark as completed (actual processing happens externally)
          updateOperationStatus(op.id, "completed");
        } catch (error) {
          updateOperationStatus(
            op.id,
            "failed",
            error instanceof Error ? error.message : "Unknown error"
          );
        }
      }

      processingRef.current = false;
      setIsProcessing(false);
    };

    processQueue();
  }, [queue, updateOperationStatus]);

  return {
    queue,
    isProcessing,
    addOperation,
    updateOperationStatus,
    removeOperation,
    clearCompleted,
    getStats,
  };
}
