/**
 * Четыре цветные плитки быстрых действий с макета Главной: «Доходы», «Расход»,
 * «Расчёт», «Цели».
 *
 * Плитка — цветной квадрат со скруглением, внутри белая иконка и белая подпись.
 * Иконки берутся из `@expo/vector-icons`: круг с плюсом и минусом — Feather,
 * калькулятор — MaterialCommunityIcons (в Feather его нет), мишень — Feather.
 */
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

import type { TranslationKey } from '@/i18n';

type QuickAction = {
  key: string;
  labelKey: TranslationKey;
  color: string;
  onPress: () => void;
};

type QuickActionsProps = {
  onIncome: () => void;
  onExpense: () => void;
  onBreakdown: () => void;
  onGoals: () => void;
};

export function QuickActions({ onIncome, onExpense, onBreakdown, onGoals }: QuickActionsProps) {
  const { t } = useTranslation();

  const actions: QuickAction[] = [
    { key: 'income', labelKey: 'home.action.income', color: design.green, onPress: onIncome },
    { key: 'expense', labelKey: 'home.action.expense', color: design.red, onPress: onExpense },
    { key: 'calc', labelKey: 'home.action.calc', color: '#BA73C4', onPress: onBreakdown },
    { key: 'goals', labelKey: 'home.action.goals', color: '#F8AA56', onPress: onGoals },
  ];

  return (
    <View style={styles.row}>
      {actions.map((action) => (
        <Pressable
          key={action.key}
          accessibilityRole="button"
          accessibilityLabel={t(action.labelKey)}
          onPress={action.onPress}
          style={({ pressed }) => [
            styles.tile,
            { backgroundColor: action.color },
            pressed && styles.pressed,
          ]}>
          <View style={styles.icon}>
            {action.key === 'income' ? (
              <Feather name="plus-circle" size={28} color={design.surface} />
            ) : null}
            {action.key === 'expense' ? (
              <Feather name="minus-circle" size={28} color={design.surface} />
            ) : null}
            {action.key === 'calc' ? (
              <MaterialCommunityIcons
                name="calculator-variant-outline"
                size={28}
                color={design.surface}
              />
            ) : null}
            {action.key === 'goals' ? (
              <Feather name="target" size={28} color={design.surface} />
            ) : null}
          </View>

          <Text style={styles.label} numberOfLines={1}>
            {t(action.labelKey)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  tile: {
    flex: 1,
    height: 84,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: design.card,
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  pressed: {
    opacity: 0.88,
  },
  icon: {
    height: 28,
    justifyContent: 'center',
  },
  label: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
});
