/**
 * Карточка аккаунта на экране «Профиль»: фото, имя и почта.
 *
 * В макете вокруг неё нарисована синяя рамка — это выделение элемента в
 * редакторе макета, а не часть дизайна, поэтому здесь её нет: карточка такая же
 * белая, как остальные блоки экрана.
 */
import { Image, StyleSheet, Text, View } from 'react-native';

import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type UserCardProps = {
  displayName: string;
  email: string;
  photoURL: string | null;
};

export function UserCard({ displayName, email, photoURL }: UserCardProps) {
  const initials = displayName.trim().charAt(0).toUpperCase() || '?';

  return (
    <View style={styles.card}>
      {photoURL ? (
        <Image source={{ uri: photoURL }} style={styles.avatar} resizeMode="cover" />
      ) : (
        <View style={[styles.avatar, styles.avatarFallback]}>
          <Text style={styles.initials}>{initials}</Text>
        </View>
      )}

      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {displayName}
        </Text>
        <Text style={styles.email} numberOfLines={1}>
          {email}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
    borderRadius: 20,
    backgroundColor: design.surface,
    shadowColor: design.card,
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: design.border,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.card,
  },
  initials: {
    color: design.surface,
    fontFamily: fonts.bold,
    fontSize: 20,
  },
  text: {
    flex: 1,
    gap: 3,
  },
  name: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  email: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12.5,
  },
});
