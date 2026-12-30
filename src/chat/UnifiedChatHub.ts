import {
  ChatPlatform,
  ChatPlatformStatus,
  ChatProviderAdapter,
  createEmptyChatStatuses,
  mergeChatMessages,
  UnifiedChatMessage,
} from './unifiedChat';

/**
 * Owns provider lifecycles and combines every adapter into one bounded feed.
 * Adapters must implement real provider authentication/transport; this class
 * deliberately does not pretend a platform is connected on its own.
 */
export class UnifiedChatHub {
  private readonly adapters = new Map<ChatPlatform, ChatProviderAdapter>();
  private readonly messageListeners = new Set<(messages: UnifiedChatMessage[]) => void>();
  private readonly statusListeners = new Set<(statuses: ChatPlatformStatus[]) => void>();
  private readonly messages: UnifiedChatMessage[] = [];
  private readonly statuses = new Map<ChatPlatform, ChatPlatformStatus>();
  private readonly unsubscribeMessages = new Map<ChatPlatform, () => void>();
  private readonly connecting = new Set<ChatPlatform>();

  constructor(private readonly feedLimit = 200) {
    createEmptyChatStatuses().forEach(status => this.statuses.set(status.platform, status));
  }

  register(adapter: ChatProviderAdapter): void {
    if (this.adapters.has(adapter.platform)) {
      throw new Error('A chat adapter is already registered for ' + adapter.platform);
    }
    this.adapters.set(adapter.platform, adapter);
    this.setStatus(adapter.platform, {platform: adapter.platform, state: 'not-connected'});
  }

  getMessages(): UnifiedChatMessage[] {
    return [...this.messages];
  }

  getStatuses(): ChatPlatformStatus[] {
    return [...this.statuses.values()];
  }

  subscribeMessages(listener: (messages: UnifiedChatMessage[]) => void): () => void {
    this.messageListeners.add(listener);
    listener(this.getMessages());
    return () => this.messageListeners.delete(listener);
  }

  subscribeStatuses(listener: (statuses: ChatPlatformStatus[]) => void): () => void {
    this.statusListeners.add(listener);
    listener(this.getStatuses());
    return () => this.statusListeners.delete(listener);
  }

  async connect(platform: ChatPlatform): Promise<void> {
    const adapter = this.adapters.get(platform);
    if (!adapter) {
      this.setStatus(platform, {
        platform,
        state: 'unsupported',
        detail: 'A verified provider adapter is not installed.',
      });
      return;
    }
    if (this.connecting.has(platform) || this.statuses.get(platform)?.state === 'connected') return;

    this.connecting.add(platform);
    this.setStatus(platform, {platform, state: 'connecting'});
    this.unsubscribeMessages.get(platform)?.();
    this.unsubscribeMessages.set(platform, adapter.onMessage(message => {
      if (message.platform !== platform) return;
      const merged = mergeChatMessages(this.messages, [message], this.feedLimit);
      this.messages.splice(0, this.messages.length, ...merged);
      this.publishMessages();
    }));

    try {
      await adapter.connect();
      this.setStatus(platform, {platform, state: 'connected'});
    } catch (error) {
      this.unsubscribeMessages.get(platform)?.();
      this.unsubscribeMessages.delete(platform);
      this.setStatus(platform, {
        platform,
        state: 'error',
        detail: error instanceof Error ? error.message : 'The provider connection failed.',
      });
      throw error;
    } finally {
      this.connecting.delete(platform);
    }
  }

  async disconnect(platform: ChatPlatform): Promise<void> {
    const adapter = this.adapters.get(platform);
    this.unsubscribeMessages.get(platform)?.();
    this.unsubscribeMessages.delete(platform);
    if (adapter) await adapter.disconnect();
    this.setStatus(platform, {platform, state: 'not-connected'});
  }

  async disconnectAll(): Promise<void> {
    await Promise.all([...this.adapters.keys()].map(platform => this.disconnect(platform)));
  }

  clearMessages(): void {
    this.messages.splice(0, this.messages.length);
    this.publishMessages();
  }

  private setStatus(platform: ChatPlatform, status: ChatPlatformStatus): void {
    this.statuses.set(platform, status);
    const snapshot = this.getStatuses();
    this.statusListeners.forEach(listener => listener(snapshot));
  }

  private publishMessages(): void {
    const snapshot = this.getMessages();
    this.messageListeners.forEach(listener => listener(snapshot));
  }
}
