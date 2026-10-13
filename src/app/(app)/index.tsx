import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { StatTile } from '@/components/stat-tile';
import { signOut } from '@/features/auth/google-sign-in';
import {
  ensureUserDocument,
  subscribeToUserProfile,
  type UserProfile,
} from '@/features/user/user-document';
import { formatMoney } from '@/lib/format';
import { useAuthStore } from '@/store/auth-store';
import { radius, spacing, useTheme } from '@/theme';

type SyncState = 'loading' | 'synced' | 'offline';

/**
 * Главный экран после авторизации.
 *
 * Пока это каркас дашборда: профиль и синхронизация настоящие, а суммы и списки —
 * честные нули с пустыми состояниями. Подписки, расходы, лимиты и цели придут
 * в следующих спринтах, и каждая секция уже знает своё место на экране.
 */
export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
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
  const currency = profile?.currency ?? 'BYN';
  const firstName = displayName.trim().split(/\s+/)[0] || 'друг';
  const initials = displayName.trim().charAt(0).toUpperCase() || '?';

  // Данные следующих спринтов. Нули, а не выдуманные суммы: экран не должен врать.
  const monthExpenses = 0;
  const subscriptionsCount = 0;
  const goalsCount = 0;

  const syncLabel =
    syncState === 'loading'
      ? 'Читаем профиль…'
      : syncState === 'synced'
        ? 'Профиль синхронизирован с Firestore'
        : 'Офлайн-режим: показан локальный кэш';
  const syncColor =
    syncState === 'synced'
      ? theme.success
      : syncState === 'offline'
        ? theme.primary
        : theme.textMuted;

  return (
    <Screen contentStyle={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={[styles.greeting, { color: theme.text }]} numberOfLines={1}>
              Привет, {firstName}
            </Text>
            <Text style={[styles.email, { color: theme.textMuted }]} numberOfLines={1}>
              {email}
            </Text>
          </View>

          {photoURL ? (
            <Image source={{ uri: photoURL }} style={styles.avatar} />
          ) : (
            <View
              style={[styles.avatar, styles.avatarFallback, { backgroundColor: theme.primary }]}>
              <Text style={[styles.avatarText, { color: theme.onPrimary }]}>{initials}</Text>
            </View>
          )}
        </View>

        <View style={[styles.hero, { backgroundColor: theme.primary }]}>
          <Text style={styles.heroLabel}>Свободно в этом месяце</Text>
          <Text style={styles.heroValue}>{formatMoney(0, currency)}</Text>

          <View style={styles.heroMeta}>
            <View style={styles.heroMetaItem}>
              <Text style={styles.heroMetaLabel}>Расходы за месяц</Text>
              <Text style={styles.heroMetaValue}>{formatMoney(monthExpenses, currency)}</Text>
            </View>
            <View style={styles.heroMetaItem}>
              <Text style={styles.heroMetaLabel}>Лимит на месяц</Text>
              <Text style={styles.heroMetaValue}>не задан</Text>
            </View>
          </View>
        </View>

        <View style={styles.tiles}>
          <StatTile value={String(subscriptionsCount)} label="Подписки" hint="активных" />
          <StatTile value={String(goalsCount)} label="Цели" hint="в работе" />
          <StatTile value="—" label="Лимиты" hint="не заданы" />
        </View>

        {/*
          Временный вход в «Подписки»: нижней навигации в проекте ещё нет
          (src/app/(app)/_layout.tsx — обычный Stack). Когда появится таб-бар,
          эта карточка удаляется, а маршрут остаётся.
        */}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/subscriptions')}
          style={({ pressed }) => [
            styles.linkCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
            pressed && styles.linkCardPressed,
          ]}>
          <View style={styles.linkText}>
            <Text style={[styles.linkTitle, { color: theme.text }]}>Подписки</Text>
            <Text style={[styles.linkHint, { color: theme.textMuted }]}>
              Регулярные платежи, напоминания и отмена
            </Text>
          </View>
          <Text style={[styles.linkChevron, { color: theme.textMuted }]}>›</Text>
        </Pressable>

        <Section title="Ближайшие платежи">
          <EmptyState
            title="Списаний пока нет"
            description="Добавьте подписку — приложение напомнит о дате списания заранее."
          />
        </Section>

        <Section title="Последние операции">
          <EmptyState
            title="Операций пока нет"
            description="Здесь появятся расходы с разбивкой по категориям."
          />
        </Section>

        <View style={styles.footer}>
          <View style={styles.syncRow}>
            <View style={[styles.syncDot, { backgroundColor: syncColor }]} />
            <Text style={[styles.syncText, { color: theme.textMuted }]}>{syncLabel}</Text>
          </View>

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
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '700',
  },
  email: {
    fontSize: 13,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
  },
  hero: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  // На цветной подложке используем белый в обеих темах — контраст всегда достаточный.
  heroLabel: {
    color: 'rgba(255, 255, 255, 0.82)',
    fontSize: 14,
  },
  heroValue: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '700',
  },
  heroMeta: {
    flexDirection: 'row',
    marginTop: spacing.md,
    gap: spacing.lg,
  },
  heroMetaItem: {
    gap: 2,
  },
  heroMetaLabel: {
    color: 'rgba(255, 255, 255, 0.82)',
    fontSize: 12,
  },
  heroMetaValue: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  tiles: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
  },
  linkCardPressed: {
    opacity: 0.7,
  },
  linkText: {
    flex: 1,
    gap: 2,
  },
  linkTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  linkHint: {
    fontSize: 13,
  },
  linkChevron: {
    fontSize: 22,
    lineHeight: 24,
  },
  footer: {
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  syncDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  syncText: {
    flex: 1,
    fontSize: 13,
  },
});
