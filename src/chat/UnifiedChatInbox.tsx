import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {CHAT_PLATFORMS, createEmptyChatStatuses, ChatPlatformStatus, UnifiedChatMessage} from './unifiedChat';

const PLATFORM_LABELS: Record<(typeof CHAT_PLATFORMS)[number], string> = {
  youtube: 'YouTube',
  twitch: 'Twitch',
  facebook: 'Facebook',
  kick: 'Kick',
  tiktok: 'TikTok',
  instagram: 'Instagram',
  custom: 'Custom',
};

const PLATFORM_MARKS: Record<(typeof CHAT_PLATFORMS)[number], string> = {
  youtube: 'YT',
  twitch: 'TW',
  facebook: 'f',
  kick: 'K',
  tiktok: 'TT',
  instagram: 'IG',
  custom: '+',
};

/** Mobile-first private inbox. Empty defaults never fabricate platform messages. */
type Props = {
  messages?: UnifiedChatMessage[];
  statuses?: ChatPlatformStatus[];
};

export default function UnifiedChatInbox({messages = [], statuses = createEmptyChatStatuses()}: Props) {
  const statusByPlatform = new Map(statuses.map(status => [status.platform, status]));
  const orderedMessages = [...messages].sort((a, b) => a.timestamp - b.timestamp);

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.titleGroup}>
          <Text style={styles.title}>Unified chat</Text>
          <Text style={styles.subtitle}>One inbox for every connected stream</Text>
        </View>
        <View style={styles.privateBadge}>
          <Text style={styles.privateBadgeText}>PRIVATE</Text>
        </View>
      </View>

      <View style={styles.platformRow}>
        {CHAT_PLATFORMS.map(platform => {
          const status = statusByPlatform.get(platform) ?? {platform, state: 'not-connected' as const};
          const connected = status.state === 'connected';
          return (
          <View key={status.platform} style={styles.platformChip}>
            <View style={styles.platformMark}>
              <Text style={styles.platformMarkText}>{PLATFORM_MARKS[status.platform]}</Text>
            </View>
            <View style={styles.platformCopy}>
              <Text style={styles.platformName}>{PLATFORM_LABELS[status.platform]}</Text>
              <Text style={styles.connectionState}>{status.state.replace('-', ' ' )}</Text>
            </View>
            <View style={[styles.offlineDot, connected && styles.onlineDot]} />
          </View>
          );
        })}
      </View>

      <View style={styles.feed}>
        <View style={styles.feedHeader}>
          <Text style={styles.feedTitle}>All messages</Text>
          <Text style={styles.feedCount}>{orderedMessages.length}</Text>
        </View>
        {orderedMessages.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>▤</Text>
            <Text style={styles.emptyTitle}>Your chats will meet here</Text>
            <Text style={styles.emptyText}>
              Connect a supported platform to bring its live messages into this private inbox.
              Messages will be labelled by platform and sorted together by time.
            </Text>
          </View>
        ) : (
          <ScrollView style={styles.messageList} nestedScrollEnabled>
            {orderedMessages.map(item => (
              <View key={item.platform + ':' + item.id} style={styles.messageRow}>
                <View style={styles.messageMeta}>
                  <Text style={styles.messagePlatform}>{PLATFORM_LABELS[item.platform]}</Text>
                  <Text style={styles.messageSender}>
                    {item.senderName}{item.isModerator ? ' · MOD' : ''}{item.isSubscriber ? ' · SUB' : ''}
                  </Text>
                </View>
                <Text style={styles.messageText}>{item.message}</Text>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
      <Text style={styles.privacyNote}>
        Streamer only · Hidden from the viewer layout · No demo messages
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {backgroundColor: '#0b1422', borderColor: '#26364d', borderWidth: 1, borderRadius: 16, padding: 14, gap: 14},
  topRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  titleGroup: {flex: 1, gap: 3},
  title: {color: '#f8fafc', fontSize: 16, fontWeight: '800'},
  subtitle: {color: '#9aabc2', fontSize: 11},
  privateBadge: {backgroundColor: '#173c34', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5},
  privateBadgeText: {color: '#86efac', fontSize: 9, fontWeight: '900', letterSpacing: 0.8},
  platformRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 7},
  platformChip: {width: '48%', minHeight: 48, flexDirection: 'row', alignItems: 'center', backgroundColor: '#142136', borderColor: '#283b55', borderWidth: 1, borderRadius: 11, paddingHorizontal: 8, paddingVertical: 7, gap: 7},
  platformMark: {width: 25, height: 25, borderRadius: 8, backgroundColor: '#263b58', alignItems: 'center', justifyContent: 'center'},
  platformMarkText: {color: '#e2e8f0', fontSize: 9, fontWeight: '900'},
  platformCopy: {flex: 1, gap: 2},
  platformName: {color: '#e5edf8', fontSize: 11, fontWeight: '700'},
  connectionState: {color: '#8192a9', fontSize: 9},
  offlineDot: {width: 6, height: 6, borderRadius: 3, backgroundColor: '#64748b'},
  onlineDot: {backgroundColor: '#4ade80'},
  feed: {backgroundColor: '#101d30', borderColor: '#283b55', borderWidth: 1, borderRadius: 12, overflow: 'hidden'},
  feedHeader: {height: 39, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 11, borderBottomColor: '#283b55', borderBottomWidth: 1},
  feedTitle: {color: '#eaf1fb', fontSize: 12, fontWeight: '800'},
  feedCount: {color: '#a7b8cf', fontSize: 11, fontVariant: ['tabular-nums']},
  emptyState: {alignItems: 'center', paddingHorizontal: 18, paddingVertical: 24, gap: 8},
  emptyIcon: {color: '#7891b1', fontSize: 24},
  emptyTitle: {color: '#e5edf8', fontSize: 13, fontWeight: '700'},
  emptyText: {color: '#93a5bd', fontSize: 11, lineHeight: 16, textAlign: 'center'},
  messageList: {maxHeight: 300},
  messageRow: {paddingHorizontal: 11, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#22344c', gap: 4},
  messageMeta: {flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7},
  messagePlatform: {color: '#93c5fd', fontSize: 9, fontWeight: '900'},
  messageSender: {color: '#dbeafe', fontSize: 10, fontWeight: '700'},
  messageText: {color: '#e2e8f0', fontSize: 12, lineHeight: 17},
  privacyNote: {color: '#80a99d', fontSize: 10, textAlign: 'center'},
});
