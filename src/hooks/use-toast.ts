import type { ReactNode } from "react";
import { toast as toastify, type ToastOptions } from "react-toastify";

export type ToastVariant = "default" | "destructive";

export interface ToastParams {
  title?: ReactNode;
  description?: ReactNode;
  variant?: ToastVariant;
}

function toast({ title, description, variant = "default" }: ToastParams) {
  const parts: string[] = [];
  if (title != null && String(title).trim() !== "") parts.push(String(title));
  if (description != null && String(description).trim() !== "") parts.push(String(description));
  const message = parts.join("\n");

  const options: ToastOptions = {
    position: "top-right",
    autoClose: 4000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
  };

  if (variant === "destructive") {
    return toastify.error(message, options);
  }
  return toastify.success(message, options);
}

function useToast() {
  return {
    toast,
    dismiss: (id?: string | number) => id != null && toastify.dismiss(id),
  };
}

export { useToast, toast };
