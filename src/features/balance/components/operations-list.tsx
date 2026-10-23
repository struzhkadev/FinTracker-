import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';

import { formatRelativeDay, formatSignedMoney } from '@/lib/format';
import { useTranslation } from '@/i18n';
import type { Language } from '@/i18n/types';
import { palette, radii, softShadow } from '@/theme/palette';

import type { DayGroup, Operation } from '../logic';

/** Ширина кнопки удаления, которая выезжает под строкой. */
const ACTION_WIDTH = 96;

type OperationsListProps = {
  groups: DayGroup[];
  language: Language;
  onDelete: (operation: Operation) => void;
  /** Тап по строке — правка записи: экран правки открывается по id. */
  onPress: (operation: Operation) => void;
};

/**
 * Лента операций: дни от свежих к старым, внутри дня — свежие выше.
 *
 * Тап открывает правку, свайп влево — удаление: ошибочную запись нужно уметь и
 * исправить, и убрать, иначе она навсегда испортит и баланс, и отчёты.
 */
export function OperationsList({ groups, language, onDelete, onPress }: OperationsListProps) {
  return (
    <View style={styles.list}>
      {groups.map((group) => (
        <View key={group.key} style={styles.group}>
          <View style={styles.groupHeader}>
            <Text style={styles.groupDate}>{formatRelativeDay(group.date, language)}</Text>
            {/* Итог дня показываем только там, где операций больше одной: */}
            {/* иначе он повторяет сумму единственной строки. */}
            {group.operations.length > 1 ? (
              <Text style={styles.groupTotal}>
                {formatSignedMoney(group.income - group.expense, language)}
              </Text>
            ) : null}
          </View>

          {group.operations.map((operation) => (
            <OperationRow
              key={operation.key}
              language={language}
              operation={operation}
              onDelete={onDelete}
              onPress={onPress}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

/**
 * Строка операции: тап открывает правку, свайп влево удаляет сразу.
 *
 * Удаление без отдельного подтверждения — осознанно: свайп это уже осмысленный
 * жест, а нативный диалог выбивался из оформления приложения.
 */
function OperationRow({
  operation,
  language,
  onDelete,
  onPress,
}: {
  operation: Operation;
  language: Language;
  onDelete: (operation: Operation) => void;
  onPress: (operation: Operation) => void;
}) {
  const { t } = useTranslation();
  const swipeRef = useRef<Swipeable | null>(null);

  function remove() {
    onDelete(operation);
    swipeRef.current?.close();
  }

  return (
    <Swipeable
      ref={swipeRef}
      friction={2}
      rightThreshold={ACTION_WIDTH / 2}
      overshootRight={false}
      onSwipeableWillOpen={remove}
      renderRightActions={() => <DeleteAction onPress={remove} />}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('balance.operationEditA11y', { title: operation.title })}
        onPress={() => onPress(operation)}
        style={styles.row}>
        <View style={styles.icon}>
          <Text style={styles.iconText}>{operation.icon}</Text>
        </View>

        <View style={styles.rowText}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {operation.title}
          </Text>
          {operation.comment ? (
            <Text style={styles.rowComment} numberOfLines={1}>
              {operation.comment}
            </Text>
          ) : null}
        </View>

        {/* Запись, которая ещё не ушла на сервер: офлайн она сохранена локально. */}
        {operation.pending ? <Text style={styles.pendingIcon}>⏳</Text> : null}

        <Text
          style={[
            styles.rowAmount,
            { color: operation.kind === 'income' ? palette.success : palette.text },
          ]}>
          {formatSignedMoney(operation.kind === 'income' ? operation.amount : -operation.amount, language)}
        </Text>
      </Pressable>
    </Swipeable>
  );
}

function DeleteAction({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('balance.operationDeleteA11y')}
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}>
      <Text style={styles.actionLabel}>{t('balance.operationDelete')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: {
    borderRadius: radii.card,
    backgroundColor: palette.card,
    overflow: 'hidden',
    ...softShadow,
  },
  group: {
    paddingHorizontal: 16,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    paddingBottom: 6,
  },
  groupDate: {
    color: palette.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  groupTotal: {
    color: palette.textMuted,
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
  },
  icon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.icon,
    backgroundColor: palette.neutralSoft,
  },
  iconText: {
    fontSize: 18,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '500',
  },
  rowComment: {
    color: palette.textMuted,
    fontSize: 13,
  },
  rowAmount: {
    fontSize: 15,
    fontWeight: '600',
  },
  pendingIcon: {
    fontSize: 14,
  },
  action: {
    width: ACTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.danger,
  },
  actionPressed: {
    opacity: 0.85,
  },
  actionLabel: {
    color: palette.card,
    fontSize: 14,
    fontWeight: '600',
  },
});
