export const CHAT_PLATFORMS = [
  'youtube',
  'twitch',
  'facebook',
  'kick',
  'tiktok',
  'instagram',
  'custom',
] as const;

export type ChatPlatform = (typeof CHAT_PLATFORMS)[number];

export type UnifiedChatMessage = {
  /** Stable ID supplied by the platform where available. */
  id: string;
  platform: ChatPlatform;
  senderName: string;
  message: string;
  /** Unix time in milliseconds. */
  timestamp: number;
  /** Optional provider metadata; never required to render a message. */
  badges?: string[];
  isModerator?: boolean;
  isSubscriber?: boolean;
};

export type ChatConnectionState =
  | 'not-connected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error'
  | 'unsupported';

export type ChatPlatformStatus = {
  platform: ChatPlatform;
  state: ChatConnectionState;
  /** Human-readable reason, such as a missing permission or expired token. */
  detail?: string;
};

/** Provider adapters translate platform payloads into this app-owned message shape. */
export interface ChatProviderAdapter {
  readonly platform: ChatPlatform;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  onMessage(listener: (message: UnifiedChatMessage) => void): () => void;
}

const MAX_MESSAGE_LENGTH = 2000;
const MAX_SENDER_LENGTH = 80;

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === 'string'
    ? value.replace(/[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F]/g, '').trim().slice(0, maxLength)
    : '';
}

/** Reject malformed provider payloads before they enter the shared feed. */
export function normalizeChatMessage(
  input: UnifiedChatMessage,
): UnifiedChatMessage | null {
  if (!input || !CHAT_PLATFORMS.includes(input.platform)) return null;
  const id = cleanText(input.id, 180);
  const senderName = cleanText(input.senderName, MAX_SENDER_LENGTH);
  const message = cleanText(input.message, MAX_MESSAGE_LENGTH);
  if (!id || !senderName || !message || !Number.isFinite(input.timestamp) || input.timestamp < 0) {
    return null;
  }
  return {
    id,
    platform: input.platform,
    senderName,
    message,
    timestamp: Math.floor(input.timestamp),
    ...(Array.isArray(input.badges)
      ? {badges: input.badges.map(badge => cleanText(badge, 32)).filter(Boolean).slice(0, 8)}
      : {}),
    ...(typeof input.isModerator === 'boolean' ? {isModerator: input.isModerator} : {}),
    ...(typeof input.isSubscriber === 'boolean' ? {isSubscriber: input.isSubscriber} : {}),
  };
}

/**
 * Combines messages from independent provider adapters into one chronological feed.
 * IDs are scoped by platform because provider IDs are not globally unique.
 */
export function mergeChatMessages(
  existing: UnifiedChatMessage[],
  incoming: UnifiedChatMessage[],
  limit = 200,
): UnifiedChatMessage[] {
  const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(1000, Math.floor(limit))) : 200;
  const unique = new Map<string, UnifiedChatMessage>();
  for (const candidate of [...existing, ...incoming]) {
    const message = normalizeChatMessage(candidate);
    if (!message) continue;
    const key = message.platform + ':' + message.id;
    if (!unique.has(key)) unique.set(key, message);
  }
  return [...unique.values()]
    .sort((a, b) => a.timestamp - b.timestamp || a.platform.localeCompare(b.platform) || a.id.localeCompare(b.id))
    .slice(-safeLimit);
}

export function createEmptyChatStatuses(): ChatPlatformStatus[] {
  return CHAT_PLATFORMS.map(platform => ({platform, state: 'not-connected'}));
}
