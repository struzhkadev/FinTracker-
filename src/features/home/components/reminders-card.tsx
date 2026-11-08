/**
 * Блок «Напоминания» с макета Главной: голубая карточка с колокольчиком.
 *
 * Показываем ближайшее списание, если оно есть, иначе — как в макете — текст о
 * том, что списаний нет, и что напоминание появится после добавления подписки.
 */
import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type RemindersCardProps = {
  title: string;
  text: string;
};

export function RemindersCard({ title, text }: RemindersCardProps) {
  return (
    <View style={styles.card}>
      <Feather name="bell" size={24} color={design.surface} />

      <View style={styles.textBlock}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.text}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 20,
    // Голубой из макета: он светлее страницы и отделяет блок от белых карточек.
    backgroundColor: '#97B3EA',
  },
  textBlock: {
    flex: 1,
    gap: 3,
  },
  title: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  text: {
    color: 'rgba(255,255,255,0.92)',
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
  },
});
