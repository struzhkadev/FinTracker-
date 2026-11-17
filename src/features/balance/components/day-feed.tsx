/**
 * Содержимое ленты: дни и плитки строк. Белую карточку и прокрутку даёт экран —
 * так список можно положить в собственное окно с ограниченной высотой.
 *
 * Тап открывает правку, свайп влево — удаление с подтверждением. Жест оставлен
 * намеренно: без него запись нельзя убрать вообще, а в макете удаление просто не
 * нарисовано — это поведение, а не внешний вид.
 */
import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';

import { useTranslation } from '@/i18n';
import type { Language } from '@/i18n/types';
import { formatRelativeDay, formatSignedMoney } from '@/lib/format';
import { OfflineBadge } from '@/components/offline-badge';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';
import { ServiceBadge } from '@/features/subscriptions/components/service-badge';
import type { Subscription } from '@/features/subscriptions/types';

import type { DayGroup, Operation } from '../logic';

const ACTION_WIDTH = 92;

/** Знак подписки для строки ленты: те же иконки и цвета, что в «Подписках». */
type ServiceBadgeInfo = Pick<Subscription, 'serviceKey' | 'name' | 'color' | 'badge'>;

type DayFeedProps = {
  groups: DayGroup[];
  language: Language;
  onPress: (operation: Operation) => void;
  onDelete: (operation: Operation) => void;
  /**
   * Подписки по id: у списания подписки показываем её знак (Spotify, ChatGPT),
   * а не эмодзи категории. Нет подписки — фолбэк на эмодзи, как у обычных записей.
   */
  serviceBadges: Record<string, ServiceBadgeInfo | null>;
};

export function DayFeed({ groups, language, onPress, onDelete, serviceBadges }: DayFeedProps) {
  return (
    <View style={styles.feed}>
      {groups.map((group, index) => (
        <View key={group.key} style={styles.group}>
          <View style={[styles.dayRow, index > 0 && styles.dayRowSpaced]}>
            <Text style={styles.dayText}>{formatRelativeDay(group.date, language)}</Text>
            <Text style={styles.dayTotal}>
              {formatSignedMoney(group.income - group.expense, language)}
            </Text>
          </View>

          {group.operations.map((operation) => (
            <Row
              key={operation.key}
              language={language}
              operation={operation}
              onPress={onPress}
              onDelete={onDelete}
              serviceBadges={serviceBadges}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

function Row({
  operation,
  language,
  onPress,
  onDelete,
  serviceBadges,
}: {
  operation: Operation;
  language: Language;
  onPress: (operation: Operation) => void;
  onDelete: (operation: Operation) => void;
  serviceBadges: Record<string, ServiceBadgeInfo | null>;
}) {
  const { t } = useTranslation();
  const swipeRef = useRef<Swipeable | null>(null);
  const isIncome = operation.kind === 'income';
  // У списания подписки — её знак, тот же, что в списке подписок.
  const badge = operation.subscriptionId ? serviceBadges[operation.subscriptionId] : null;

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
      renderRightActions={() => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('balance.operationDeleteA11y')}
          onPress={remove}
          style={styles.deleteAction}>
          <Text style={styles.deleteText}>{t('balance.operationDelete')}</Text>
        </Pressable>
      )}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('balance.operationEditA11y', { title: operation.title })}
        onPress={() => onPress(operation)}
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
        <View style={styles.iconBox}>
          {badge ? (
            // Тот же знак, что в «Подписках»: белая плашка с цветным логотипом.
            <ServiceBadge subscription={badge} size={34} />
          ) : (
            <Text style={styles.iconEmoji}>{operation.icon}</Text>
          )}
        </View>

        <View style={styles.texts}>
          <Text style={styles.title} numberOfLines={1}>
            {operation.title}
            <OfflineBadge />
          </Text>
          {operation.comment ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {operation.comment}
            </Text>
          ) : null}
        </View>

        {operation.pending ? <Text style={styles.pending}>⏳</Text> : null}

        <Text style={styles.amount}>
          {formatSignedMoney(isIncome ? operation.amount : -operation.amount, language)}
        </Text>
      </Pressable>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  feed: {
    gap: 8,
  },
  group: {
    gap: 8,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
  },
  dayRowSpaced: {
    marginTop: 14,
  },
  dayText: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  dayTotal: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: design.tile,
    borderRadius: 14,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  rowPressed: {
    opacity: 0.85,
  },
  // Иконка без подложки: эмодзи или логотип сервиса, крупно.
  iconBox: {
    width: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconEmoji: {
    fontSize: 22,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  subtitle: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 11,
  },
  pending: {
    fontSize: 12,
  },
  amount: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  deleteAction: {
    width: ACTION_WIDTH,
    marginLeft: 8,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.red,
  },
  deleteText: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
});
