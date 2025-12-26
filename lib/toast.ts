import { toast } from "sonner";

export const showToast = {
  success: (message: string, description?: string) => {
    toast.success(message, { description });
  },

  error: (message: string, description?: string) => {
    toast.error(message, { description });
  },

  info: (message: string, description?: string) => {
    toast.info(message, { description });
  },

  warning: (message: string, description?: string) => {
    toast.warning(message, { description });
  },

  loading: (message: string) => {
    return toast.loading(message);
  },

  dismiss: (toastId?: string | number) => {
    toast.dismiss(toastId);
  },

  // Operation error toast - styled to match operation queue indicator
  operationError: (operation: string, trackName: string, error?: string) => {
    toast.error(`Failed to ${operation}`, {
      description: error || trackName,
    });
  },

  // Scan error toast
  scanError: (error: string) => {
    toast.error("Scan failed", {
      description: error,
    });
  },
};

// Note: Use showToast instead of raw toast from sonner
