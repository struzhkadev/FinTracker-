/**
 * Содержимое ленты: дни и плитки строк. Белую карточку и прокрутку даёт экран —
 * так список можно положить в собственное окно с ограниченной высотой.
 *
 * Тап открывает правку, свайп влево — удаление с подтверждением. Жест оставлен
 * намеренно: без него запись нельзя убрать вообще, а в макете удаление просто не
 * нарисовано — это поведение, а не внешний вид.
 */
import { useRef } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';

import { useTranslation } from '@/i18n';
import type { Language } from '@/i18n/types';
import { formatRelativeDay, formatSignedMoney } from '@/lib/format';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

import type { DayGroup, Operation } from '../logic';

const ACTION_WIDTH = 92;

type DayFeedProps = {
  groups: DayGroup[];
  language: Language;
  onPress: (operation: Operation) => void;
  onDelete: (operation: Operation) => void;
  /**
   * Иконки сервисов по id подписки: у списания подписки показываем логотип
   * сервиса (Spotify, ChatGPT), а не эмодзи категории. Нет иконки — фолбэк на
   * эмодзи, как у обычных записей.
   */
  serviceGlyphs: Record<string, ImageSourcePropType | null>;
};

export function DayFeed({ groups, language, onPress, onDelete, serviceGlyphs }: DayFeedProps) {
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
              serviceGlyphs={serviceGlyphs}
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
  serviceGlyphs,
}: {
  operation: Operation;
  language: Language;
  onPress: (operation: Operation) => void;
  onDelete: (operation: Operation) => void;
  serviceGlyphs: Record<string, ImageSourcePropType | null>;
}) {
  const { t } = useTranslation();
  const swipeRef = useRef<Swipeable | null>(null);
  const isIncome = operation.kind === 'income';
  // У списания подписки — логотип сервиса, если он есть в каталоге.
  const glyph = operation.subscriptionId ? serviceGlyphs[operation.subscriptionId] : null;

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
          {glyph ? (
            // Логотипы сервисов белые на прозрачном фоне: без тёмной плашки они
            // пропадают на светлой плитке. В макете подписка — как раз тёмный
            // квадрат с белым знаком (Netflix).
            <View style={styles.serviceBadge}>
              <Image source={glyph} style={styles.serviceLogo} />
            </View>
          ) : (
            <Text style={styles.iconEmoji}>{operation.icon}</Text>
          )}
        </View>

        <View style={styles.texts}>
          <Text style={styles.title} numberOfLines={1}>
            {operation.title}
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
    width: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconEmoji: {
    fontSize: 22,
  },
  serviceBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.black,
  },
  serviceLogo: {
    width: 18,
    height: 18,
    resizeMode: 'contain',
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
