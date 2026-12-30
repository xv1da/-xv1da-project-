import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {CHAT_PLATFORMS, createEmptyChatStatuses} from './unifiedChat';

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

/**
 * Mobile-first unified inbox shell. It intentionally shows connection states,
 * not sample messages; provider adapters will populate the feed when connected.
 */
export default function UnifiedChatInbox() {
  const statuses = createEmptyChatStatuses();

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
        {statuses.map(status => (
          <View key={status.platform} style={styles.platformChip}>
            <View style={styles.platformMark}>
              <Text style={styles.platformMarkText}>{PLATFORM_MARKS[status.platform]}</Text>
            </View>
            <View style={styles.platformCopy}>
              <Text style={styles.platformName}>{PLATFORM_LABELS[status.platform]}</Text>
              <Text style={styles.connectionState}>Not connected</Text>
            </View>
            <View style={styles.offlineDot} />
          </View>
        ))}
      </View>

      <View style={styles.feed}>
        <View style={styles.feedHeader}>
          <Text style={styles.feedTitle}>All messages</Text>
          <Text style={styles.feedCount}>0</Text>
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>▤</Text>
          <Text style={styles.emptyTitle}>Your chats will meet here</Text>
          <Text style={styles.emptyText}>
            Connect a supported platform to bring its live messages into this private inbox.
            Messages will be labelled by platform and sorted together by time.
          </Text>
        </View>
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
  feed: {backgroundColor: '#101d30', borderColor: '#283b55', borderWidth: 1, borderRadius: 12, overflow: 'hidden'},
  feedHeader: {height: 39, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 11, borderBottomColor: '#283b55', borderBottomWidth: 1},
  feedTitle: {color: '#eaf1fb', fontSize: 12, fontWeight: '800'},
  feedCount: {color: '#a7b8cf', fontSize: 11, fontVariant: ['tabular-nums']},
  emptyState: {alignItems: 'center', paddingHorizontal: 18, paddingVertical: 24, gap: 8},
  emptyIcon: {color: '#7891b1', fontSize: 24},
  emptyTitle: {color: '#e5edf8', fontSize: 13, fontWeight: '700'},
  emptyText: {color: '#93a5bd', fontSize: 11, lineHeight: 16, textAlign: 'center'},
  privacyNote: {color: '#80a99d', fontSize: 10, textAlign: 'center'},
});
