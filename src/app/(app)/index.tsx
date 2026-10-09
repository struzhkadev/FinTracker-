import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { signOut } from '@/features/auth/google-sign-in';
import {
  ensureUserDocument,
  subscribeToUserProfile,
  type UserProfile,
} from '@/features/user/user-document';
import { useAuthStore } from '@/store/auth-store';
import { radius, spacing, useTheme } from '@/theme';

type SyncState = 'loading' | 'synced' | 'offline';

export default function HomeScreen() {
  const theme = useTheme();
  const user = useAuthStore((state) => state.user);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [syncState, setSyncState] = useState<SyncState>('loading');
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    if (!user) return;
    const currentUser = user;

    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    void (async () => {
      try {
        // Создаёт users/{uid} при первом входе; повторный вход ничего не меняет.
        await ensureUserDocument(currentUser);
      } catch {
        // Нет сети на первом входе — покажем данные из Firebase Auth.
      }
      if (cancelled) return;

      unsubscribe = subscribeToUserProfile(currentUser.uid, (snapshot) => {
        setProfile(snapshot.profile);
        setSyncState((current) => {
          if (snapshot.profile) return snapshot.fromCache ? 'offline' : 'synced';
          return current;
        });
      });
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [user]);

  const displayName = profile?.displayName ?? user?.displayName ?? 'Пользователь';
  const email = profile?.email ?? user?.email ?? '—';
  const photoURL = profile?.photoURL ?? user?.photoURL ?? null;
  const initials = displayName.trim().charAt(0).toUpperCase() || '?';

  const syncLabel =
    syncState === 'loading'
      ? 'Читаем профиль…'
      : syncState === 'synced'
        ? 'Профиль синхронизирован с Firestore'
        : 'Офлайн-режим: показан локальный кэш';

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Главная</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Скелет приложения: авторизация работает, дальше — подписки и расходы.
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {photoURL ? (
          <Image source={{ uri: photoURL }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback, { backgroundColor: theme.primary }]}>
            <Text style={[styles.avatarText, { color: theme.onPrimary }]}>{initials}</Text>
          </View>
        )}

        <View style={styles.identity}>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={[styles.email, { color: theme.textMuted }]} numberOfLines={1}>
            {email}
          </Text>
        </View>
      </View>

      <View style={styles.statusRow}>
        <View
          style={[
            styles.statusDot,
            {
              backgroundColor:
                syncState === 'synced'
                  ? theme.success
                  : syncState === 'offline'
                    ? theme.primary
                    : theme.textMuted,
            },
          ]}
        />
        <Text style={[styles.statusText, { color: theme.textMuted }]}>{syncLabel}</Text>
      </View>

      <View style={styles.footer}>
        <Button
          label="Выйти"
          variant="outline"
          loading={isSigningOut}
          onPress={async () => {
            setIsSigningOut(true);
            try {
              await signOut();
            } finally {
              setIsSigningOut(false);
            }
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.lg,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '700',
  },
  identity: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 17,
    fontWeight: '600',
  },
  email: {
    fontSize: 14,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    flex: 1,
    fontSize: 13,
  },
  footer: {
    marginTop: 'auto',
  },
});
