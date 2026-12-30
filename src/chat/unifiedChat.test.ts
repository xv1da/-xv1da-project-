import {
  createEmptyChatStatuses,
  mergeChatMessages,
  normalizeChatMessage,
  UnifiedChatMessage,
} from './unifiedChat';

const message = (
  id: string,
  platform: UnifiedChatMessage['platform'],
  timestamp: number,
  text = 'Hello',
): UnifiedChatMessage => ({
  id,
  platform,
  senderName: 'Viewer',
  message: text,
  timestamp,
});

describe('unified mobile chat model', () => {
  it('normalizes messages and preserves platform identity', () => {
    expect(normalizeChatMessage(message('1', 'twitch', 1234))).toMatchObject({
      id: '1',
      platform: 'twitch',
      senderName: 'Viewer',
      message: 'Hello',
      timestamp: 1234,
    });
  });

  it('rejects malformed or empty messages', () => {
    expect(normalizeChatMessage({...message('', 'youtube', 1)})).toBeNull();
    expect(normalizeChatMessage({...message('2', 'youtube', -1)})).toBeNull();
    expect(normalizeChatMessage({...message('3', 'youtube', 1), senderName: ' '})).toBeNull();
    expect(normalizeChatMessage({...message('4', 'youtube', 1), message: ''})).toBeNull();
  });

  it('merges different platforms into one chronological feed', () => {
    const feed = mergeChatMessages([], [
      message('t1', 'twitch', 300),
      message('y1', 'youtube', 100),
      message('k1', 'kick', 200),
    ]);
    expect(feed.map(item => item.id)).toEqual(['y1', 'k1', 't1']);
  });

  it('deduplicates provider IDs without mixing platforms', () => {
    const feed = mergeChatMessages(
      [message('same', 'youtube', 100)],
      [message('same', 'youtube', 110), message('same', 'twitch', 120)],
    );
    expect(feed).toHaveLength(2);
    expect(feed.map(item => item.platform)).toEqual(['youtube', 'twitch']);
  });

  it('keeps only the newest messages when the mobile feed reaches its limit', () => {
    const feed = mergeChatMessages([], [
      message('1', 'youtube', 100),
      message('2', 'youtube', 200),
      message('3', 'youtube', 300),
    ], 2);
    expect(feed.map(item => item.id)).toEqual(['2', '3']);
  });

  it('starts every provider as not connected, without pretending integrations exist', () => {
    expect(createEmptyChatStatuses().every(status => status.state === 'not-connected')).toBe(true);
  });
});
