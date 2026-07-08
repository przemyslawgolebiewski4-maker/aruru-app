import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../../navigation/types';

export type FeedEvent = {
  id: string;
  tenantId?: string;
  studioName?: string;
  studioSlug?: string;
  studioLogoUrl?: string;
  authorId?: string;
  authorName?: string;
  authorAvatarUrl?: string;
  isPersonal?: boolean;
  title: string;
  description?: string;
  bookingUrl?: string;
  websiteUrl?: string;
  coverUrl?: string;
  kind: string;
  startsAt?: string;
  endsAt?: string;
  location?: string;
  maxParticipants?: number;
};

export function kindLabel(kind: string): string {
  switch (kind) {
    case 'workshop':
      return 'Workshop';
    case 'open_studio':
      return 'Open studio';
    case 'private_event':
      return 'Private';
    case 'member_booking':
      return 'Studio time';
    default:
      return 'Event';
  }
}

export function kindVariant(kind: string): 'clay' | 'moss' | 'neutral' {
  if (kind === 'workshop') return 'clay';
  if (kind === 'open_studio') return 'moss';
  return 'neutral';
}

export function formatDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export function formatTime(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function normalizeFeedEvent(ev: unknown): FeedEvent {
  const r = ev as Record<string, unknown>;
  return {
    id: String(r.id ?? ''),
    tenantId:
      r.tenantId != null
        ? String(r.tenantId)
        : r.tenant_id != null
          ? String(r.tenant_id)
          : undefined,
    studioName:
      (r.studioName ?? r.studio_name) != null
        ? String(r.studioName ?? r.studio_name)
        : undefined,
    studioSlug:
      (r.studioSlug ?? r.studio_slug) != null
        ? String(r.studioSlug ?? r.studio_slug)
        : undefined,
    studioLogoUrl:
      (r.studioLogoUrl ?? r.studio_logo_url) != null
        ? String(r.studioLogoUrl ?? r.studio_logo_url)
        : undefined,
    authorId:
      (r.authorId ?? r.author_id) != null
        ? String(r.authorId ?? r.author_id)
        : undefined,
    authorName:
      (r.authorName ?? r.author_name) != null
        ? String(r.authorName ?? r.author_name)
        : undefined,
    authorAvatarUrl:
      (r.authorAvatarUrl ?? r.author_avatar_url) != null
        ? String(r.authorAvatarUrl ?? r.author_avatar_url)
        : undefined,
    isPersonal: Boolean(r.isPersonal ?? r.is_personal),
    title: String(r.title ?? ''),
    description:
      r.description != null ? String(r.description) : undefined,
    bookingUrl: (r.bookingUrl ?? r.booking_url)
      ? String(r.bookingUrl ?? r.booking_url)
      : undefined,
    websiteUrl:
      (r.websiteUrl ?? r.website_url) != null
        ? String(r.websiteUrl ?? r.website_url)
        : undefined,
    coverUrl: (r.coverUrl ?? r.cover_url)
      ? String(r.coverUrl ?? r.cover_url)
      : undefined,
    kind: String(r.kind ?? 'other'),
    startsAt:
      (r.startsAt ?? r.starts_at) != null
        ? String(r.startsAt ?? r.starts_at)
        : undefined,
    endsAt:
      (r.endsAt ?? r.ends_at) != null
        ? String(r.endsAt ?? r.ends_at)
        : undefined,
    location: r.location != null ? String(r.location) : undefined,
    maxParticipants:
      typeof r.maxParticipants === 'number'
        ? r.maxParticipants
        : typeof r.max_participants === 'number'
          ? r.max_participants
          : undefined,
  };
}

export function parseCommunityEventDetail(data: unknown): FeedEvent | null {
  if (!data || typeof data !== 'object') return null;
  const o = data as Record<string, unknown>;
  const raw =
    o.event != null && typeof o.event === 'object'
      ? o.event
      : 'id' in o || 'title' in o
        ? o
        : null;
  if (!raw) return null;
  const parsed = normalizeFeedEvent(raw);
  return parsed.id ? parsed : null;
}

export function navigateToFeedEvent(
  stackNav: NativeStackNavigationProp<AppStackParamList>,
  e: Pick<FeedEvent, 'id' | 'title' | 'tenantId' | 'isPersonal'>
): void {
  if (!e.isPersonal && e.tenantId) {
    stackNav.navigate('EventDetail', {
      tenantId: e.tenantId,
      eventId: e.id,
      eventTitle: e.title,
    });
    return;
  }
  stackNav.navigate('CommunityEventDetail', {
    eventId: e.id,
    eventTitle: e.title,
  });
}

export function initials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}
