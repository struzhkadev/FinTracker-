import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { useTranslation } from '@/i18n';
import { palette } from '@/theme/palette';

type StateScreenProps = {
  message: string;
  /** Куда уйти, если записи нет: экран открывается по id и может прийти пустым. */
  onBack: () => void;
  actionLabel?: string;
};

/**
 * Заглушка для экранов, которые открываются по id: «запись не найдена» или
 * «не передан идентификатор». Без кнопки выйти было нечем — заголовок стека
 * скрыт, а индикатор загрузки висел вечно.
 */
export function StateScreen({ message, onBack, actionLabel }: StateScreenProps) {
  const { t } = useTranslation();

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.content}>
        <Text style={styles.text}>{message}</Text>
        <Button label={actionLabel ?? t('stateScreen.back')} onPress={onBack} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  text: {
    color: palette.textMuted,
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
  },
});
