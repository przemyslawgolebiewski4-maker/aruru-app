import React, { createElement, useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Linking,
  Platform,
  Image,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Badge, Button, SectionLabel } from '../../components/ui';
import { AvatarImage } from '../../components/AvatarImage';
import { colors, typography, fontSize, spacing, radius } from '../../theme/tokens';
import type { AppStackParamList } from '../../navigation/types';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import {
  type FeedEvent,
  formatDate,
  formatTime,
  initials,
  kindLabel,
  kindVariant,
  parseCommunityEventDetail,
} from './feedEventUtils';

type Route = RouteProp<AppStackParamList, 'CommunityEventDetail'>;

export default function CommunityEventDetailScreen({ route }: { route: Route }) {
  const { eventId } = route.params;
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { studios } = useAuth();
  const tenantId =
    (studios.find((s) => s.status === 'active') ?? studios[0])?.tenantId ?? '';

  const [ev, setEv] = useState<FeedEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch<unknown>(
        `/community/events/${encodeURIComponent(eventId)}`,
        {},
        tenantId
      );
      const parsed = parseCommunityEventDetail(data);
      setEv(parsed);
      if (parsed?.title) {
        navigation.setOptions({ title: parsed.title });
      }
      if (!parsed) setError('Event not found.');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not load event.');
      setEv(null);
    } finally {
      setLoading(false);
    }
  }, [eventId, navigation, tenantId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  if (loading && !ev) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.clay} />
      </View>
    );
  }

  if (!ev) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error || 'Not found.'}</Text>
      </View>
    );
  }

  const loc = (ev.location ?? '').trim();
  const desc = (ev.description ?? '').trim();
  const max = ev.maxParticipants;

  function openUrl(raw: string) {
    const t = raw.trim();
    const url = /^https?:\/\//i.test(t) ? t : `https://${t}`;
    void Linking.openURL(url);
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.headerCard}>
        {ev.coverUrl ? (
          <View style={styles.coverWrap}>
            {Platform.OS === 'web' ? (
              createElement('img', {
                src: ev.coverUrl,
                style: {
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                },
                alt: 'Event cover',
              })
            ) : (
              <Image
                source={{ uri: ev.coverUrl }}
                style={styles.coverImage}
                resizeMode="cover"
              />
            )}
          </View>
        ) : null}

        {ev.isPersonal ? (
          <TouchableOpacity
            style={styles.hostRow}
            onPress={() => {
              if (ev.authorId) {
                navigation.navigate('ArtistProfile', { userId: ev.authorId });
              }
            }}
            activeOpacity={ev.authorId ? 0.75 : 1}
            disabled={!ev.authorId}
          >
            <AvatarImage
              url={ev.authorAvatarUrl}
              initials={initials(ev.authorName ?? '?')}
              size={36}
              borderRadius={18}
              bgColor={colors.mossLight}
              textColor={colors.moss}
            />
            <View style={styles.hostInfo}>
              <Text style={styles.hostLabel}>Hosted by</Text>
              <Text style={styles.hostName}>
                {ev.authorName ?? 'Ceramicist'}
              </Text>
            </View>
          </TouchableOpacity>
        ) : ev.studioSlug && ev.studioName ? (
          <TouchableOpacity
            style={styles.hostRow}
            onPress={() =>
              navigation.navigate('StudioPublicProfile', {
                studioSlug: ev.studioSlug!,
                studioName: ev.studioName!,
              })
            }
            activeOpacity={0.75}
          >
            <AvatarImage
              url={ev.studioLogoUrl}
              initials={initials(ev.studioName ?? '?')}
              size={36}
              borderRadius={18}
              bgColor={colors.clayLight}
              textColor={colors.clay}
            />
            <View style={styles.hostInfo}>
              <Text style={styles.hostLabel}>Studio</Text>
              <Text style={styles.hostName}>{ev.studioName}</Text>
            </View>
          </TouchableOpacity>
        ) : null}

        <Text style={styles.title}>{ev.title || 'Event'}</Text>
        <View style={styles.badgeWrap}>
          <Badge label={kindLabel(ev.kind)} variant={kindVariant(ev.kind)} />
        </View>
        {ev.startsAt ? (
          <Text style={styles.infoRow}>
            {formatDate(ev.startsAt)} · {formatTime(ev.startsAt)}
            {ev.endsAt ? ` – ${formatTime(ev.endsAt)}` : ''}
          </Text>
        ) : null}
        {loc ? <Text style={styles.infoRow}>{loc}</Text> : null}
        {max != null && max > 0 ? (
          <Text style={styles.infoRow}>{max} spots max</Text>
        ) : null}
        {desc ? <Text style={styles.description}>{desc}</Text> : null}
      </View>

      {ev.bookingUrl ? (
        <>
          <SectionLabel>BOOKING</SectionLabel>
          <Button
            label="Book a spot"
            variant="primary"
            onPress={() => openUrl(ev.bookingUrl!)}
            fullWidth
          />
        </>
      ) : null}

      {ev.websiteUrl?.trim() ? (
        <>
          <SectionLabel>LINK</SectionLabel>
          <TouchableOpacity
            onPress={() => openUrl(ev.websiteUrl!)}
            activeOpacity={0.7}
          >
            <Text style={styles.linkText}>{ev.websiteUrl.trim()}</Text>
          </TouchableOpacity>
        </>
      ) : null}

      {error ? <Text style={styles.errBanner}>{error}</Text> : null}

      <View style={{ height: spacing[10] }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  content: { padding: 24, paddingBottom: 40 },
  centered: {
    flex: 1,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[6],
  },
  errorText: {
    fontFamily: typography.body,
    fontSize: fontSize.md,
    color: colors.error,
    textAlign: 'center',
  },
  headerCard: {
    backgroundColor: colors.cream,
    borderRadius: radius.md,
    padding: 16,
    marginBottom: 20,
  },
  coverWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: colors.clayLight,
    overflow: 'hidden',
    marginBottom: spacing[4],
    borderRadius: radius.sm,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  hostInfo: { flex: 1 },
  hostLabel: {
    fontFamily: typography.mono,
    fontSize: fontSize.xs,
    color: colors.inkLight,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  hostName: {
    fontFamily: typography.body,
    fontSize: fontSize.md,
    color: colors.ink,
    marginTop: 2,
  },
  title: {
    fontFamily: typography.display,
    fontSize: 22,
    color: colors.ink,
  },
  badgeWrap: { marginTop: 6, alignSelf: 'flex-start' },
  infoRow: {
    fontFamily: typography.body,
    fontSize: fontSize.md,
    color: colors.ink,
    marginTop: 12,
    lineHeight: 22,
  },
  description: {
    fontFamily: typography.body,
    fontSize: fontSize.md,
    color: colors.inkMid,
    marginTop: 12,
    lineHeight: 22,
  },
  linkText: {
    fontFamily: typography.body,
    fontSize: fontSize.md,
    color: colors.clay,
    textDecorationLine: 'underline',
  },
  errBanner: {
    fontFamily: typography.body,
    fontSize: fontSize.sm,
    color: colors.error,
    marginTop: spacing[4],
  },
});
