import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export interface ToastInput {
  title: string;
  description?: string;
  variant?: 'default' | 'destructive';
}

export interface ToastMessage extends ToastInput {
  id: number;
}

interface ToastContextValue {
  messages: ToastMessage[];
  toast: (input: ToastInput) => void;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([]);
  const dismiss = useCallback((id: number) => setMessages((items) => items.filter((item) => item.id !== id)), []);
  const toast = useCallback((input: ToastInput) => {
    const id = Date.now() + Math.random();
    setMessages((items) => [...items.slice(-2), { ...input, id }]);
    window.setTimeout(() => dismiss(id), 4500);
  }, [dismiss]);
  const value = useMemo(() => ({ messages, toast, dismiss }), [messages, toast, dismiss]);
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToastContext(): ToastContextValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error('ToastProvider is missing.');
  return value;
}

export function useToast() {
  const { toast } = useToastContext();
  return { toast };
}
