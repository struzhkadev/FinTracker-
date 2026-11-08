/**
 * Карточка «Мои средства» с макета профиля.
 *
 * Верхняя строка — кошелёк, название и подпись, ведёт к остатку и доходу;
 * вторая — светлая плашка «Добавить новые способы оплаты». Отдельной коллекции
 * карт в приложении нет, поэтому обе строки открывают одни и те же настройки
 * денег (остаток и месячный доход): это единственное место, где они живут.
 */
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type MoneyCardProps = {
  onOpen: () => void;
  onAdd: () => void;
};

export function MoneyCard({ onOpen, onAdd }: MoneyCardProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('profile.money.title')}
        onPress={onOpen}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <MaterialCommunityIcons name="wallet-outline" size={30} color={design.card} />

        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={1}>
            {t('profile.money.title')}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {t('profile.money.subtitle')}
          </Text>
        </View>

        <Feather name="chevron-right" size={20} color={design.ink} />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('profile.money.add')}
        onPress={onAdd}
        style={({ pressed }) => [styles.add, pressed && styles.pressed]}>
        <Feather name="plus-circle" size={26} color={design.card} />
        <Text style={styles.addLabel} numberOfLines={1}>
          {t('profile.money.add')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 12,
    gap: 10,
    borderRadius: 20,
    backgroundColor: design.surface,
    shadowColor: design.card,
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 4,
    paddingTop: 4,
  },
  pressed: {
    opacity: 0.7,
  },
  text: {
    flex: 1,
    gap: 3,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 15.5,
  },
  subtitle: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12.5,
  },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    // Голубая подложка из макета: она отделяет действие от строки-перехода.
    backgroundColor: '#EAF1FE',
  },
  addLabel: {
    flex: 1,
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 14.5,
  },
});
