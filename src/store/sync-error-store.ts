/**
 * Глобальный канал ошибок синхронизации.
 *
 * Запись в Firestore применяется локально, а отказ правил приходит отдельно и
 * может откатить её уже после того, как экран закрылся. Локальный `setState`
 * тогда пишет в размонтированный компонент, и пользователь не узнаёт об ошибке.
 * Поэтому такие ошибки складываются сюда, а показываются в layout группы (app) —
 * он живёт всё время, пока пользователь внутри приложения.
 */
import { create } from 'zustand';

type SyncErrorState = {
  /** Заголовок диалога; по умолчанию — про несохранённые изменения. */
  title: string;
  /** Текст для диалога; null — диалог закрыт. */
  message: string | null;
  report: (message: string, title?: string) => void;
  dismiss: () => void;
};

const DEFAULT_TITLE = 'Изменения не сохранены';

export const useSyncErrorStore = create<SyncErrorState>((set) => ({
  title: DEFAULT_TITLE,
  message: null,
  report: (message, title) => set({ message, title: title ?? DEFAULT_TITLE }),
  dismiss: () => set({ message: null }),
}));

/** Для не-React кода: catch в репозиториях и обработчики onSnapshot. */
export function reportSyncError(message: string, title?: string): void {
  useSyncErrorStore.getState().report(message, title);
}
