import React, {useEffect, useMemo, useState} from 'react';
import {Alert, Platform, Pressable, SafeAreaView, ScrollView, Share, StatusBar, StyleSheet, Switch, Text, View} from 'react-native';
import {addDiagnosticEvent, buildDiagnosticReport, clearDiagnosticEvents} from './src/debug/diagnostics';
import {streamingEvents} from './src/native/streaming';

export default function App() {
  const [debugEnabled, setDebugEnabled] = useState(false);
  const [reportGenerated, setReportGenerated] = useState(false);
  const platformLabel = useMemo(() => Platform.OS === 'android' ? 'Android' : Platform.OS, []);

  useEffect(() => {\n    if (!streamingEvents) return undefined;\n    const streamSubscription = streamingEvents.addListener('streamState', event => {\n      if (event.status === 'permission_granted') addDiagnosticEvent('Screen capture permission granted');\n      if (event.status === 'permission_denied') addDiagnosticEvent('Screen capture permission denied');\n      if (event.status === 'starting') addDiagnosticEvent('Stream start requested');\n      if (event.status === 'stopped') addDiagnosticEvent('Stream stopped');\n    });\n    const destinationSubscription = streamingEvents.addListener('destinationState', event => {\n      if (event.status === 'connected') addDiagnosticEvent('Destination connected');\n      if (event.status === 'disconnected') addDiagnosticEvent('Destination disconnected');\n      if (event.status === 'failed' || event.status === 'authentication_error') addDiagnosticEvent('Destination connection failed');\n    });\n    return () => { streamSubscription.remove(); destinationSubscription.remove(); };\n  }, []);\n\n  const record = (event: string) => {
    if (debugEnabled) addDiagnosticEvent(event);
  };

  const toggleDebug = (enabled: boolean) => {
    setDebugEnabled(enabled);
    if (enabled) {
      clearDiagnosticEvents();
      addDiagnosticEvent('Debug mode enabled');
    }
  };

  const shareReport = async () => {
    const report = buildDiagnosticReport({platform: platformLabel, debugEnabled});
    try {
      await Share.share({title: 'GameStream Hub diagnostic report', message: report});
      setReportGenerated(true);
    } catch {
      Alert.alert('Unable to share report', 'Please try again. No report was sent.');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#080d18" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>MOBILE LIVE PRODUCTION</Text>
          <Text style={styles.title}>GameStream Hub</Text>
          <Text style={styles.subtitle}>Your stream. Your layout. Your platforms.</Text>
          <View style={styles.freeBadge}><Text style={styles.freeText}>FREE CORE FEATURES · GLOBAL</Text></View>
        </View>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Studio</Text>
          <Text style={styles.body}>The native streaming engine is being built. Screen capture, encoding and live destinations will only be marked ready after they pass real-device tests.</Text>
          <View style={styles.statusRow}><View style={styles.statusDot} /><Text style={styles.statusText}>Streaming engine: under development</Text></View>
          <Pressable accessibilityRole="button" style={styles.primaryButton} onPress={() => {record('Studio preview opened'); Alert.alert('Studio preview', 'Live streaming is not enabled in this development build yet.');}}>
            <Text style={styles.primaryButtonText}>Open Studio Preview</Text>
          </Pressable>
        </View>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Free creator tools</Text>
          <View style={styles.feature}><Text style={styles.featureIcon}>◎</Text><Text style={styles.featureText}>Multi-platform streaming — planned free core feature</Text></View>
          <View style={styles.feature}><Text style={styles.featureIcon}>▦</Text><Text style={styles.featureText}>Custom layouts, banners and overlays — planned free core feature</Text></View>
          <View style={styles.feature}><Text style={styles.featureIcon}>◉</Text><Text style={styles.featureText}>Camera and microphone controls — planned</Text></View>
        </View>
        <View style={styles.card}>
          <View style={styles.debugHeader}>
            <View style={styles.debugCopy}><Text style={styles.sectionTitle}>Developer diagnostics</Text><Text style={styles.body}>Enable this during testing to collect a local, shareable diagnostic log.</Text></View>
            <Switch value={debugEnabled} onValueChange={toggleDebug} accessibilityLabel="Enable Debug Mode" trackColor={{false: '#344054', true: '#2563eb'}} thumbColor={debugEnabled ? '#ffffff' : '#cbd5e1'} />
          </View>
          <View style={styles.divider} />
          <Text style={styles.small}>Debug Mode: {debugEnabled ? 'ON' : 'OFF'}</Text>
          <Pressable accessibilityRole="button" style={[styles.secondaryButton, !debugEnabled && styles.disabledButton]} disabled={!debugEnabled} onPress={shareReport}>
            <Text style={styles.secondaryButtonText}>Generate & Share Bug Report</Text>
          </Pressable>
          <Text style={styles.privacy}>Reports contain app diagnostics only. Stream keys, passwords, destination URLs and private content are excluded.</Text>
          {reportGenerated ? <Text style={styles.small}>Report share sheet opened. You can share the report into this chat for investigation.</Text> : null}
        </View>
        <Text style={styles.footer}>Development build · {platformLabel} · No subscriptions or advertising planned</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#080d18'},
  container: {padding: 20, paddingBottom: 36, gap: 16},
  header: {paddingTop: 24, paddingBottom: 10},
  eyebrow: {color: '#7dd3fc', fontSize: 11, fontWeight: '800', letterSpacing: 2},
  title: {color: '#f8fafc', fontSize: 32, fontWeight: '800', marginTop: 8},
  subtitle: {color: '#a7b3c7', fontSize: 14, marginTop: 6},
  freeBadge: {alignSelf: 'flex-start', backgroundColor: '#123b35', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, marginTop: 14},
  freeText: {color: '#86efac', fontSize: 10, fontWeight: '800', letterSpacing: 0.7},
  card: {backgroundColor: '#111b2b', borderColor: '#243249', borderWidth: 1, borderRadius: 18, padding: 17, gap: 12},
  sectionTitle: {color: '#f8fafc', fontSize: 17, fontWeight: '700'},
  body: {color: '#a7b3c7', fontSize: 13, lineHeight: 20},
  statusRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
  statusDot: {width: 8, height: 8, borderRadius: 4, backgroundColor: '#fbbf24'},
  statusText: {color: '#fcd34d', fontSize: 12, fontWeight: '600'},
  primaryButton: {backgroundColor: '#2563eb', padding: 14, borderRadius: 12, alignItems: 'center'},
  primaryButtonText: {color: '#fff', fontWeight: '700'},
  feature: {flexDirection: 'row', alignItems: 'center', gap: 10},
  featureIcon: {color: '#7dd3fc', fontSize: 20, width: 24, textAlign: 'center'},
  featureText: {color: '#dbe5f3', fontSize: 13, flex: 1, lineHeight: 19},
  debugHeader: {flexDirection: 'row', alignItems: 'center', gap: 10},
  debugCopy: {flex: 1, gap: 6},
  divider: {height: 1, backgroundColor: '#26364d'},
  small: {color: '#94a3b8', fontSize: 11},
  secondaryButton: {borderWidth: 1, borderColor: '#60a5fa', borderRadius: 12, padding: 13, alignItems: 'center'},
  disabledButton: {borderColor: '#475569', opacity: 0.45},
  secondaryButtonText: {color: '#bfdbfe', fontSize: 13, fontWeight: '700'},
  privacy: {color: '#94a3b8', fontSize: 11, lineHeight: 17},
  footer: {color: '#64748b', textAlign: 'center', fontSize: 11, marginTop: 4},
});
