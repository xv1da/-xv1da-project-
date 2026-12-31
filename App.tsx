import React, {useCallback, useEffect, useMemo, useState} from 'react';
import SceneEditor from './src/scene/SceneEditor';
import AuthWelcomeScreen from './src/auth/AuthWelcomeScreen';
import UnifiedChatInbox from './src/chat/UnifiedChatInbox';
import {UnifiedChatHub} from './src/chat/UnifiedChatHub';
import {createEmptyChatStatuses, UnifiedChatMessage, ChatPlatformStatus} from './src/chat/unifiedChat';
import {
  Alert,
  AppState,
  PermissionsAndroid,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {addDiagnosticEvent, buildDiagnosticReport, clearDiagnosticEvents} from './src/debug/diagnostics';
import {
  canShowPrivateChatOverlay,
  requestPrivateChatOverlayPermission,
  startPrivateChatHud,
  stopPrivateChatHud,
  getStreamingDestinations,
  isNativeStreamingAvailable,
  removeStreamingDestination,
  requestScreenCapturePermission,
  saveStreamingDestination,
  startScreenStream,
  stopScreenStream,
  streamingEvents,
  type SavedDestination,
} from './src/native/streaming';


const STREAMING_PLATFORMS = [
  {name: 'TikTok Live', hint: 'Get the stream URL and key from TikTok LIVE Center or your eligible LIVE streaming setup.'},
  {name: 'Facebook Live', hint: 'Create a live video in Facebook Live Producer and copy its server URL and stream key.'},
  {name: 'Instagram Live', hint: 'Use Instagram Live Producer where available to obtain the current stream URL and key. Live access depends on account eligibility.'},
  {name: 'YouTube Live', hint: 'Create or schedule a live stream in YouTube Studio and copy the stream URL and stream key.'},
  {name: 'Twitch', hint: 'Use your Twitch stream key and the ingest server recommended for your account.'},
  {name: 'Kick Live', hint: 'Find your stream URL and key in your Kick Creator Dashboard stream settings.'},
  {name: 'X Live', hint: 'Use the RTMP details provided by an eligible X Media Studio or live-streaming workflow.'},
  {name: 'Trovo Live', hint: 'Copy the RTMP server and stream key from your Trovo creator/live dashboard.'},
  {name: 'Custom RTMP', hint: 'Enter the RTMP or RTMPS server URL and stream key supplied by your streaming provider.'},
] as const;

export default function App() {
  const [welcomeCompleted, setWelcomeCompleted] = useState(false);
  const [debugEnabled, setDebugEnabled] = useState(false);
  const [reportGenerated, setReportGenerated] = useState(false);
  const [destinations, setDestinations] = useState<SavedDestination[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [destinationStatuses, setDestinationStatuses] = useState<Record<string, string>>({});
  const [destinationName, setDestinationName] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState('');
  const [streamKey, setStreamKey] = useState('');
  const [streamStatus, setStreamStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [overlayPermission, setOverlayPermission] = useState(false);
  const [chatHudOpen, setChatHudOpen] = useState(false);
  const chatHub = useMemo(() => new UnifiedChatHub(200), []);
  const [chatMessages, setChatMessages] = useState<UnifiedChatMessage[]>([]);
  const [chatStatuses, setChatStatuses] = useState<ChatPlatformStatus[]>(createEmptyChatStatuses());
  const platformLabel = useMemo(() => Platform.OS === 'android' ? 'Android' : Platform.OS, []);

  const refreshOverlayPermission = useCallback(async () => {
    if (Platform.OS !== 'android' || !isNativeStreamingAvailable()) return;
    try {
      const granted = await canShowPrivateChatOverlay();
      setOverlayPermission(granted);
      if (!granted) setChatHudOpen(false);
    } catch {
      setOverlayPermission(false);
    }
  }, []);

  useEffect(() => {
    refreshOverlayPermission();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refreshOverlayPermission();
    });
    return () => subscription.remove();
  }, [refreshOverlayPermission]);

  const refreshDestinations = useCallback(async () => {
    if (!isNativeStreamingAvailable()) return;
    try {
      const saved = await getStreamingDestinations();
      setDestinations(saved);
      setSelectedIds(current => current.filter(id => saved.some(item => item.id === id)));
    } catch {
      setErrorMessage('Could not load saved streaming destinations.');
    }
  }, []);

  useEffect(() => {
    const stopMessages = chatHub.subscribeMessages(setChatMessages);
    const stopStatuses = chatHub.subscribeStatuses(setChatStatuses);
    return () => { stopMessages(); stopStatuses(); void chatHub.disconnectAll(); };
  }, [chatHub]);

  useEffect(() => {
    refreshDestinations();
    if (!streamingEvents) return undefined;
    const streamSubscription = streamingEvents.addListener('streamState', event => {
      if (debugEnabled && event.status === 'permission_granted') addDiagnosticEvent('Screen capture permission granted');
      if (debugEnabled && event.status === 'permission_denied') addDiagnosticEvent('Screen capture permission denied');
      if (event.status === 'starting') {
        if (debugEnabled) addDiagnosticEvent('Stream start requested');
        setStreamStatus('connecting');
      }
      if (event.status === 'stopped' || event.status === 'screen_capture_stopped') {
        if (debugEnabled) addDiagnosticEvent('Stream stopped');
        setDestinationStatuses({});
        setStreamStatus('stopped');
      }
      if (event.status === 'error') {
        if (debugEnabled) addDiagnosticEvent('Streaming service error');
        setDestinationStatuses({});
        setStreamStatus('error');
        setErrorMessage(event.message || 'The streaming service could not start.');
      }
    });
    const destinationSubscription = streamingEvents.addListener('destinationState', event => {
      if (event.destinationId) {
        setDestinationStatuses(current => ({...current, [event.destinationId]: event.status}));
      }
      if (debugEnabled && event.status === 'connected') addDiagnosticEvent('Destination connected');
      if (debugEnabled && event.status === 'disconnected') addDiagnosticEvent('Destination disconnected');
      if (debugEnabled && (event.status === 'failed' || event.status === 'authentication_error')) {
        addDiagnosticEvent('Destination connection failed');
      }
    });
    return () => {
      streamSubscription.remove();
      destinationSubscription.remove();
    };
  }, [refreshDestinations, debugEnabled]);

  const toggleDebug = (enabled: boolean) => {
    setDebugEnabled(enabled);
    clearDiagnosticEvents();
    if (enabled) {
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

  const saveDestination = async () => {
    if (!destinationName.trim() || !serverUrl.trim() || !streamKey.trim()) {
      Alert.alert('Missing information', 'Enter a name, RTMP server URL and stream key.');
      return;
    }
    setBusy(true);
    setErrorMessage('');
    try {
      const id = await saveStreamingDestination(destinationName, serverUrl, streamKey);
      setDestinationName('');
      setSelectedPlatform(null);
      setServerUrl('');
      setStreamKey('');
      await refreshDestinations();
      setSelectedIds(current => [...current, id]);
    } catch (error) {
      Alert.alert('Could not save destination', error instanceof Error ? error.message : 'Check the server URL and try again.');
    } finally {
      setBusy(false);
    }
  };

  const deleteDestination = (destination: SavedDestination) => {
    Alert.alert('Remove destination?', `Remove ${destination.name} and its encrypted stream key from this device?`, [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Remove', style: 'destructive', onPress: async () => {
        await removeStreamingDestination(destination.id);
        setSelectedIds(current => current.filter(id => id !== destination.id));
        await refreshDestinations();
      }},
    ]);
  };

  const toggleSelected = (id: string) => {
    setSelectedIds(current => current.includes(id) ? current.filter(item => item !== id) : current.length < 3 ? [...current, id] : current);
  };

  const startStreaming = async () => {
    if (selectedIds.length === 0) {
      Alert.alert('Choose a destination', 'Save and select at least one streaming destination first.');
      return;
    }
    setBusy(true);
    setErrorMessage('');
    setDestinationStatuses({});
    setStreamStatus('connecting');
    try {
      if (Platform.OS === 'android') {
        const permissions = [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
        if (Number(Platform.Version) >= 33) permissions.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
        const results = await PermissionsAndroid.requestMultiple(permissions);
        if (results[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] !== PermissionsAndroid.RESULTS.GRANTED) {
          if (debugEnabled) addDiagnosticEvent('Audio permission denied');
          throw new Error('Microphone permission is required for this first streaming build.');
        }
      }
      await requestScreenCapturePermission();
      setStreamStatus('connecting');
      await startScreenStream(selectedIds, {
        width: 720,
        height: 1280,
        bitrate: 2_500_000,
        fps: 30,
      });
    } catch (error) {
      setDestinationStatuses({});
      setStreamStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Could not start streaming.');
    } finally {
      setBusy(false);
    }
  };

  const stopStreaming = async () => {
    setBusy(true);
    setStreamStatus('stopping');
    try {
      await stopScreenStream();
    } catch {
      setErrorMessage('Could not stop the streaming service.');
    } finally {
      setBusy(false);
    }
  };

  const statusLabel = streamStatus === 'connecting' ? 'Connecting to destinations' :
    streamStatus === 'stopping' ? 'Stopping stream' :
    streamStatus === 'stopped' ? 'Stream stopped' :
    streamStatus === 'error' ? 'Stream error' :
    streamStatus === 'idle' ? 'Ready to configure' : streamStatus;

  if (!welcomeCompleted) {
    return <AuthWelcomeScreen onContinueAsGuest={() => setWelcomeCompleted(true)} />;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#080d18" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.eyebrow}>MOBILE LIVE PRODUCTION</Text>
          <Text style={styles.title}>GameStream Hub</Text>
          <Text style={styles.subtitle}>Your stream. Your layout. Your platforms.</Text>
          <View style={styles.freeBadge}><Text style={styles.freeText}>FREE · GLOBAL · NO SUBSCRIPTIONS</Text></View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Live studio</Text>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, streamStatus === 'error' ? styles.errorDot : streamStatus === 'connecting' ? styles.liveDot : null]} />
            <Text style={styles.statusText}>{statusLabel}</Text>
          </View>
          <Text style={styles.body}>The stream uses a 9:16 portrait viewer frame. Select a scene and preview the full vertical composition before going live. Add your own RTMP destinations, select up to three, then approve Android's screen-capture prompt. A destination is only marked connected after its RTMP connection succeeds. Android 10+ can include eligible game audio with your microphone; older Android versions use microphone audio only.</Text>
          {!isNativeStreamingAvailable() ? <Text style={styles.warning}>The native Android streaming module is not available on this platform.</Text> : null}
          {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
          {['connecting', 'stopping', 'error'].includes(streamStatus) || Object.values(destinationStatuses).some(status => status === 'connected') ? (
            <Pressable style={styles.stopButton} disabled={busy} onPress={stopStreaming}>
              <Text style={styles.stopButtonText}>Stop Stream</Text>
            </Pressable>
          ) : (
            <Pressable style={[styles.primaryButton, (busy || !isNativeStreamingAvailable()) && styles.disabledButton]} disabled={busy || !isNativeStreamingAvailable()} onPress={startStreaming}>
              <Text style={styles.primaryButtonText}>{busy ? 'Please wait…' : 'Start Screen Stream'}</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Streaming destinations</Text>
          <Text style={styles.body}>Save the RTMP server address and stream key supplied by your platform. Keys are encrypted on Android using the device Keystore and are never returned to the app after saving.</Text>
          {destinations.length === 0 ? <Text style={styles.empty}>No destinations saved yet.</Text> : null}
          {destinations.map(destination => {
            const selected = selectedIds.includes(destination.id);
            const status = destinationStatuses[destination.id] || 'not connected';
            return (
              <View key={destination.id} style={[styles.destination, selected && styles.destinationSelected]}>
                <Pressable style={styles.destinationMain} onPress={() => toggleSelected(destination.id)} accessibilityRole="checkbox" accessibilityState={{checked: selected}}>
                  <View style={[styles.check, selected && styles.checkSelected]}><Text style={styles.checkText}>{selected ? '✓' : ''}</Text></View>
                  <View style={styles.destinationCopy}>
                    <Text style={styles.destinationName}>{destination.name}</Text>
                    <Text style={styles.destinationUrl} numberOfLines={1}>{destination.serverUrl}</Text>
                    <Text style={styles.destinationStatus}>{status}</Text>
                  </View>
                </Pressable>
                <Pressable style={styles.removeButton} onPress={() => deleteDestination(destination)} accessibilityRole="button">
                  <Text style={styles.removeText}>Remove</Text>
                </Pressable>
              </View>
            );
          })}
          <Text style={styles.label}>Choose a streaming platform</Text>
          <View style={styles.platformGrid}>
            {STREAMING_PLATFORMS.map(platform => {
              const active = selectedPlatform === platform.name;
              return (
                <Pressable
                  key={platform.name}
                  style={[styles.platformChip, active && styles.platformChipSelected]}
                  onPress={() => {
                    setSelectedPlatform(platform.name);
                    setDestinationName(platform.name);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{selected: active}}>
                  <Text style={[styles.platformChipText, active && styles.platformChipTextSelected]}>{platform.name}</Text>
                </Pressable>
              );
            })}
          </View>
          {selectedPlatform ? (
            <Text style={styles.platformHint}>
              {STREAMING_PLATFORMS.find(platform => platform.name === selectedPlatform)?.hint}
            </Text>
          ) : (
            <Text style={styles.privacy}>Choose a platform to fill in its name, or enter your own destination name.</Text>
          )}
          <Text style={styles.label}>Destination name</Text>
          <TextInput value={destinationName} onChangeText={setDestinationName} placeholder="e.g. Kick Live" placeholderTextColor="#718096" style={styles.input} autoCapitalize="words" />
          <Text style={styles.label}>RTMP server URL</Text>
          <TextInput value={serverUrl} onChangeText={setServerUrl} placeholder="rtmps://server.example/live" placeholderTextColor="#718096" style={styles.input} autoCapitalize="none" keyboardType="url" />
          <Text style={styles.label}>Stream key</Text>
          <TextInput value={streamKey} onChangeText={setStreamKey} placeholder="Paste your stream key" placeholderTextColor="#718096" style={styles.input} autoCapitalize="none" secureTextEntry />
          <Pressable style={[styles.secondaryButton, busy && styles.disabledButton]} disabled={busy} onPress={saveDestination}>
            <Text style={styles.secondaryButtonText}>Save Destination Securely</Text>
          </Pressable>
          <Text style={styles.privacy}>Select up to three destinations. Use the server URL and key as separate values. Never share your stream key with anyone.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Multi-platform chat</Text>
          <Text style={styles.body}>A single phone-friendly inbox for messages from your streaming platforms. Each platform will have its own secure connection and all messages will be merged into one feed.</Text>
          <UnifiedChatInbox messages={chatMessages} statuses={chatStatuses} />
          <Text style={styles.small}>Foundation and interface are in place. Platform sign-in and live message adapters are the next implementation stage.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Private player chat HUD</Text>
          <Text style={styles.body}>This permission allows Android to display a floating panel over a game. Granting it does not start the chat panel or connect a chat provider. The HUD stays disabled during streaming until capture-exclusion tests prove that private messages cannot appear in the viewers' video.</Text>
          <Text style={styles.small}>Android overlay permission: {overlayPermission ? 'Granted' : 'Not granted'}</Text>
          <Pressable style={styles.secondaryButton} onPress={async () => {
            try {
              const granted = await canShowPrivateChatOverlay();
              setOverlayPermission(granted);
              if (!granted) {
                await requestPrivateChatOverlayPermission();
                Alert.alert('Allow display over other apps', 'Find GameStream Hub in Android settings and enable its display-over-other-apps permission. Return to GameStream Hub; permission status will refresh automatically.');
              } else {
                Alert.alert('Permission ready', 'Android allows the floating chat preview to open. It is only a movable preview shell and is not connected to live viewer chat.');
              }
            } catch {
              Alert.alert('Permission unavailable', 'Android could not open the overlay permission settings.');
            }
          }}>
            <Text style={styles.secondaryButtonText}>{overlayPermission ? 'Check permission' : 'Prepare chat HUD permission'}</Text>
          </Pressable>
          <Pressable style={styles.secondaryButton} disabled={!overlayPermission || streamStatus === 'connecting' || Object.values(destinationStatuses).some(status => status === 'connected')} onPress={async () => {
            try {
              if (chatHudOpen) {
                await stopPrivateChatHud();
                setChatHudOpen(false);
              } else {
                await startPrivateChatHud();
                setChatHudOpen(true);
              }
            } catch (error) {
              Alert.alert('Private HUD unavailable', error instanceof Error ? error.message : 'Android could not open the HUD.');
            }
          }}>
            <Text style={styles.secondaryButtonText}>{chatHudOpen ? 'Close floating chat preview' : 'Open floating chat preview'}</Text>
          </Pressable>
          <Text style={styles.privacy}>This is a movable on-device HUD shell, not connected chat. It displays no invented messages and is blocked while a stream is active. Capture-exclusion still requires physical-device verification before allowing it during gameplay.</Text>
        </View>

        <View style={styles.card}>
          <SceneEditor debugEnabled={debugEnabled} />
        </View>

        <View style={styles.card}>
          <View style={styles.debugHeader}>
            <View style={styles.debugCopy}><Text style={styles.sectionTitle}>Developer diagnostics</Text><Text style={styles.body}>Enable this during testing to collect approved diagnostic events locally.</Text></View>
            <Switch value={debugEnabled} onValueChange={toggleDebug} accessibilityLabel="Enable Debug Mode" trackColor={{false: '#344054', true: '#2563eb'}} thumbColor={debugEnabled ? '#ffffff' : '#cbd5e1'} />
          </View>
          <View style={styles.divider} />
          <Text style={styles.small}>Debug Mode: {debugEnabled ? 'ON' : 'OFF'}</Text>
          <Pressable style={[styles.secondaryButton, !debugEnabled && styles.disabledButton]} disabled={!debugEnabled} onPress={shareReport}>
            <Text style={styles.secondaryButtonText}>Generate & Share Bug Report</Text>
          </Pressable>
          <Text style={styles.privacy}>Reports include only approved event labels. Stream keys, passwords, destination URLs and user content are excluded.</Text>
          {reportGenerated ? <Text style={styles.small}>Share sheet opened. You can send the report into this chat for investigation.</Text> : null}
        </View>

        <Text style={styles.footer}>Development build · {platformLabel} · No subscriptions or advertising planned</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#080d18'},
  container: {padding: 18, paddingBottom: 36, gap: 15},
  header: {paddingTop: 20, paddingBottom: 8},
  eyebrow: {color: '#7dd3fc', fontSize: 11, fontWeight: '800', letterSpacing: 2},
  title: {color: '#f8fafc', fontSize: 32, fontWeight: '800', marginTop: 8},
  subtitle: {color: '#a7b3c7', fontSize: 14, marginTop: 6},
  freeBadge: {alignSelf: 'flex-start', backgroundColor: '#123b35', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, marginTop: 14},
  freeText: {color: '#86efac', fontSize: 10, fontWeight: '800', letterSpacing: 0.6},
  card: {backgroundColor: '#111b2b', borderColor: '#243249', borderWidth: 1, borderRadius: 18, padding: 16, gap: 11},
  sectionTitle: {color: '#f8fafc', fontSize: 17, fontWeight: '700'},
  body: {color: '#a7b3c7', fontSize: 13, lineHeight: 19},
  statusRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
  statusDot: {width: 8, height: 8, borderRadius: 4, backgroundColor: '#94a3b8'},
  liveDot: {backgroundColor: '#fbbf24'},
  errorDot: {backgroundColor: '#f87171'},
  statusText: {color: '#dbe5f3', fontSize: 12, fontWeight: '700'},
  warning: {color: '#fcd34d', fontSize: 12},
  errorText: {color: '#fca5a5', fontSize: 12, lineHeight: 18},
  primaryButton: {backgroundColor: '#2563eb', padding: 14, borderRadius: 12, alignItems: 'center'},
  primaryButtonText: {color: '#fff', fontWeight: '700'},
  stopButton: {backgroundColor: '#7f1d1d', padding: 14, borderRadius: 12, alignItems: 'center'},
  stopButtonText: {color: '#fff', fontWeight: '700'},
  disabledButton: {opacity: 0.45},
  destination: {flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#26364d', borderRadius: 12, padding: 10, gap: 8},
  destinationSelected: {borderColor: '#60a5fa', backgroundColor: '#14243b'},
  destinationMain: {flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10},
  check: {width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: '#64748b', alignItems: 'center', justifyContent: 'center'},
  checkSelected: {backgroundColor: '#2563eb', borderColor: '#60a5fa'},
  checkText: {color: '#fff', fontSize: 14, fontWeight: '800'},
  destinationCopy: {flex: 1, gap: 3},
  destinationName: {color: '#f8fafc', fontSize: 13, fontWeight: '700'},
  destinationUrl: {color: '#94a3b8', fontSize: 10},
  destinationStatus: {color: '#7dd3fc', fontSize: 10, textTransform: 'capitalize'},
  removeButton: {padding: 8},
  removeText: {color: '#fca5a5', fontSize: 11, fontWeight: '600'},
  empty: {color: '#94a3b8', fontSize: 12, paddingVertical: 6},
  label: {color: '#cbd5e1', fontSize: 11, fontWeight: '700', marginTop: 3},
  platformGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  platformChip: {borderWidth: 1, borderColor: '#334155', borderRadius: 18, paddingHorizontal: 11, paddingVertical: 9, backgroundColor: '#0b1422'},
  platformChipSelected: {borderColor: '#60a5fa', backgroundColor: '#18365c'},
  platformChipText: {color: '#cbd5e1', fontSize: 11, fontWeight: '600'},
  platformChipTextSelected: {color: '#ffffff'},
  platformHint: {color: '#93c5fd', fontSize: 11, lineHeight: 17},
  input: {backgroundColor: '#0b1422', borderWidth: 1, borderColor: '#334155', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, color: '#f8fafc', fontSize: 13},
  secondaryButton: {borderWidth: 1, borderColor: '#60a5fa', borderRadius: 12, padding: 13, alignItems: 'center'},
  secondaryButtonText: {color: '#bfdbfe', fontSize: 13, fontWeight: '700'},
  privacy: {color: '#94a3b8', fontSize: 11, lineHeight: 16},
  feature: {flexDirection: 'row', alignItems: 'center', gap: 10},
  featureIcon: {color: '#7dd3fc', fontSize: 20, width: 24, textAlign: 'center'},
  featureText: {color: '#dbe5f3', fontSize: 13, flex: 1, lineHeight: 19},
  debugHeader: {flexDirection: 'row', alignItems: 'center', gap: 10},
  debugCopy: {flex: 1, gap: 6},
  divider: {height: 1, backgroundColor: '#26364d'},
  small: {color: '#94a3b8', fontSize: 11},
  footer: {color: '#64748b', textAlign: 'center', fontSize: 11, marginTop: 4},
});
