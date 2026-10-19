/**
 * Короткие подтверждения действий.
 *
 * Нужны, потому что после сохранения форма закрывается молча, и человек не
 * уверен, что запись прошла. Тост живёт две секунды и не требует нажатия.
 */
import { create } from 'zustand';

type ToastState = {
  /** Текст тоста; null — скрыт. */
  message: string | null;
  /**
   * Номер показа. Увеличивается каждый раз, чтобы компонент перезапускал
   * таймер даже при одинаковом тексте («Записано · 7,00» дважды подряд).
   */
  seq: number;
  show: (message: string) => void;
  hide: () => void;
};

export const useToastStore = create<ToastState>((set, get) => ({
  message: null,
  seq: 0,
  show: (message) => set({ message, seq: get().seq + 1 }),
  hide: () => set({ message: null }),
}));

/** Для не-React кода: обработчики сохранения и удаления. */
export function showToast(message: string): void {
  useToastStore.getState().show(message);
}
