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


describe('unified chat provider lifecycle', () => {
  it('registers adapters, publishes real incoming messages, and disconnects cleanly', async () => {
    const {UnifiedChatHub} = require('./UnifiedChatHub');
    let receive: ((message: UnifiedChatMessage) => void) | undefined;
    let connected = false;
    const adapter = {
      platform: 'twitch' as const,
      connect: jest.fn(async () => { connected = true; }),
      disconnect: jest.fn(async () => { connected = false; }),
      onMessage: jest.fn((listener: (message: UnifiedChatMessage) => void) => {
        receive = listener;
        return () => { receive = undefined; };
      }),
    };
    const hub = new UnifiedChatHub();
    const observed: UnifiedChatMessage[][] = [];
    hub.subscribeMessages(messages => observed.push(messages));
    hub.register(adapter);
    await hub.connect('twitch');
    expect(connected).toBe(true);
    expect(hub.getStatuses().find(status => status.platform === 'twitch')?.state).toBe('connected');

    receive?.(message('live-1', 'twitch', 1000, 'Hello from chat'));
    expect(hub.getMessages().map(item => item.message)).toEqual(['Hello from chat']);
    expect(observed[observed.length - 1]).toHaveLength(1);

    await hub.disconnect('twitch');
    expect(connected).toBe(false);
    expect(hub.getStatuses().find(status => status.platform === 'twitch')?.state).toBe('not-connected');
    expect(receive).toBeUndefined();
  });

  it('does not claim an unimplemented provider is connected', async () => {
    const {UnifiedChatHub} = require('./UnifiedChatHub');
    const hub = new UnifiedChatHub();
    await hub.connect('tiktok');
    expect(hub.getStatuses().find(status => status.platform === 'tiktok')).toMatchObject({
      state: 'unsupported',
      detail: 'A verified provider adapter is not installed.',
    });
  });

  it('reports adapter authentication or transport errors', async () => {
    const {UnifiedChatHub} = require('./UnifiedChatHub');
    const hub = new UnifiedChatHub();
    hub.register({
      platform: 'youtube',
      connect: async () => { throw new Error('Authorization required'); },
      disconnect: async () => undefined,
      onMessage: () => () => undefined,
    });
    await expect(hub.connect('youtube')).rejects.toThrow('Authorization required');
    expect(hub.getStatuses().find(status => status.platform === 'youtube')).toMatchObject({
      state: 'error',
      detail: 'Authorization required',
    });
  });
});
