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
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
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
  const insets = useSafeAreaInsets();
  const [welcomeCompleted, setWelcomeCompleted] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'discover' | 'studio' | 'inbox' | 'profile'>('home');
  const [goLiveStep, setGoLiveStep] = useState(0);
  const [gameName, setGameName] = useState('');
  const [streamTitle, setStreamTitle] = useState('');
  const [streamOrientation, setStreamOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [streamQuality, setStreamQuality] = useState<'720p' | '1080p'>('720p');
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
      // The private player HUD must be opened before leaving the app for gameplay.
      // Android keeps it as a separate secure overlay window; verify privacy on-device.
      const canShowHud = await canShowPrivateChatOverlay();
      if (!canShowHud) {
        await requestPrivateChatOverlayPermission();
        throw new Error('Allow GameStream Hub to display over other apps, return to the app, then tap Go Live again. The private chat panel needs this permission to appear over your game.');
      }
      await startPrivateChatHud();
      setChatHudOpen(true);
      setStreamStatus('connecting');
      await startScreenStream(selectedIds, {
        width: streamOrientation === 'landscape' ? (streamQuality === '1080p' ? 1920 : 1280) : (streamQuality === '1080p' ? 1080 : 720),
        height: streamOrientation === 'landscape' ? (streamQuality === '1080p' ? 1080 : 720) : (streamQuality === '1080p' ? 1920 : 1280),
        bitrate: streamQuality === '1080p' ? 4_500_000 : 2_500_000,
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

  const streamIsActive = ['connecting', 'starting', 'live'].includes(streamStatus) ||
    Object.values(destinationStatuses).some(status => status === 'connected' || status === 'authenticated');
  const streamIsStopping = streamStatus === 'stopping';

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
      {activeTab === 'home' ? (
        <ScrollView contentContainerStyle={styles.homeContainer}>
          <View style={styles.homeTop}>
            <View>
              <Text style={styles.eyebrow}>YOUR CREATOR SPACE</Text>
              <Text style={styles.title}>GameStream Hub</Text>
              <Text style={styles.subtitle}>Everything you need to go live.</Text>
            </View>
            <View style={styles.avatar}><Text style={styles.avatarText}>G</Text></View>
          </View>
          <View style={styles.freeBadge}><Text style={styles.freeText}>FREE · GLOBAL · NO SUBSCRIPTIONS</Text></View>
          <View style={styles.heroCard}>
            <Text style={styles.heroEyebrow}>READY WHEN YOU ARE</Text>
            <Text style={styles.heroTitle}>Your next stream starts here.</Text>
            <Text style={styles.heroBody}>Set up your game, choose where to stream, customise your look and bring every chat together.</Text>
            <Pressable style={styles.heroButton} onPress={() => setActiveTab('studio')}>
              <Text style={styles.heroButtonText}>＋  Set up a stream</Text>
            </Pressable>
          </View>
          <Text style={styles.homeSectionTitle}>YOUR STREAMING TOOLS</Text>
          <Pressable style={styles.homeFeature} onPress={() => setActiveTab('studio')}>
            <View style={styles.featureIconBubble}><Text style={styles.featureIconText}>◎</Text></View>
            <View style={styles.homeFeatureCopy}><Text style={styles.homeFeatureTitle}>Live studio</Text><Text style={styles.homeFeatureBody}>Manage destinations and start your broadcast</Text></View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
          <Pressable style={styles.homeFeature} onPress={() => setActiveTab('studio')}>
            <View style={styles.featureIconBubble}><Text style={styles.featureIconText}>▧</Text></View>
            <View style={styles.homeFeatureCopy}><Text style={styles.homeFeatureTitle}>Scenes & overlays</Text><Text style={styles.homeFeatureBody}>Build and preview your stream layout</Text></View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
          <Pressable style={styles.homeFeature} onPress={() => setActiveTab('inbox')}>
            <View style={styles.featureIconBubble}><Text style={styles.featureIconText}>☷</Text></View>
            <View style={styles.homeFeatureCopy}><Text style={styles.homeFeatureTitle}>Unified chat</Text><Text style={styles.homeFeatureBody}>One inbox for connected platform messages</Text></View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
          <View style={styles.homeNote}><Text style={styles.homeNoteTitle}>Made for mobile creators</Text><Text style={styles.homeNoteBody}>Free custom layouts and multi-platform streaming are core goals. Platform connections are shown as unavailable until their integrations are genuinely ready.</Text></View>
        </ScrollView>
      ) : activeTab === 'discover' ? (
        <ScrollView contentContainerStyle={styles.pageContainer}>
          <Text style={styles.eyebrow}>EXPLORE</Text><Text style={styles.pageTitle}>Discover</Text>
          <View style={styles.emptyPanel}><Text style={styles.emptyPanelIcon}>⌕</Text><Text style={styles.emptyPanelTitle}>Creator discovery is coming</Text><Text style={styles.emptyPanelBody}>Live channels, gaming communities and creator search will appear here when the discovery service is connected. No sample or fake live streams are shown.</Text></View>
        </ScrollView>
      ) : activeTab === 'inbox' ? (
        <ScrollView contentContainerStyle={styles.pageContainer}>
          <Text style={styles.eyebrow}>MESSAGES</Text><Text style={styles.pageTitle}>Unified chat</Text>
          <Text style={styles.pageIntro}>Bring messages from your connected streaming platforms into one place.</Text>
          <View style={styles.inboxPanel}><UnifiedChatInbox messages={chatMessages} statuses={chatStatuses} /></View>
          <Text style={styles.pageFootnote}>Platform sign-in and live chat adapters are not connected yet. This inbox will populate when those integrations are implemented.</Text>
          <Pressable style={styles.outlineButton} onPress={() => setActiveTab('studio')}><Text style={styles.outlineButtonText}>Manage stream setup</Text></Pressable>
        </ScrollView>
      ) : activeTab === 'profile' ? (
        <ScrollView contentContainerStyle={styles.pageContainer}>
          <Text style={styles.eyebrow}>ACCOUNT</Text><Text style={styles.pageTitle}>Your profile</Text>
          <View style={styles.profileCard}><View style={styles.avatarLarge}><Text style={styles.avatarLargeText}>G</Text></View><Text style={styles.profileName}>Guest creator</Text><Text style={styles.pageIntro}>Your profile and cloud sync will be available after account sign-in is connected.</Text></View>
          <View style={styles.homeNote}><Text style={styles.homeNoteTitle}>App settings</Text><Text style={styles.homeNoteBody}>Developer diagnostics and advanced streaming settings are currently available in the Studio screen.</Text></View>
          <Pressable style={styles.outlineButton} onPress={() => setActiveTab('studio')}><Text style={styles.outlineButtonText}>Open studio settings</Text></Pressable>
        </ScrollView>
      ) : (
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {goLiveStep >= 0 ? (
          <>
            <View style={styles.wizardHeader}>
              <Text style={styles.eyebrow}>GO LIVE SETUP</Text>
              <Text style={styles.wizardTitle}>Let’s get you streaming</Text>
              <Text style={styles.wizardSubtitle}>A simple step-by-step setup, just like a mobile creator studio.</Text>
              <View style={styles.stepTrack}>{[0,1,2,3,4,5].map((step) => <View key={step} style={[styles.stepDot, step <= goLiveStep && styles.stepDotActive]} />)}</View>
              <Text style={styles.stepCounter}>STEP {goLiveStep + 1} OF 6</Text>
            </View>
            {goLiveStep === 0 ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>1. Choose your game</Text>
                <Text style={styles.body}>Which game are you planning to stream? You can open it after setup.</Text>
                <TextInput value={gameName} onChangeText={setGameName} placeholder="Search or enter a game name" placeholderTextColor="#718096" style={styles.input} />
                <View style={styles.quickGames}>{['Call of Duty', 'PUBG Mobile', 'Free Fire', 'Fortnite', 'Other'].map(name => <Pressable key={name} style={[styles.platformChip, gameName === name && styles.platformChipSelected]} onPress={() => setGameName(name)}><Text style={[styles.platformChipText, gameName === name && styles.platformChipTextSelected]}>{name}</Text></Pressable>)}</View>
                <Pressable style={styles.primaryButton} onPress={() => setGoLiveStep(1)}><Text style={styles.primaryButtonText}>Continue</Text></Pressable>
              </View>
            ) : null}
            {goLiveStep === 1 ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>2. Where do you want to go live?</Text>
                <Text style={styles.body}>Select up to three saved streaming destinations. Platform account sign-in is not connected yet, so destinations currently use the RTMP details you provide.</Text>
                {destinations.length === 0 ? <Text style={styles.empty}>No saved destinations yet. Add one in advanced setup.</Text> : null}
                {destinations.map(destination => {
                  const selected = selectedIds.includes(destination.id);
                  return <Pressable key={destination.id} style={[styles.destination, selected && styles.destinationSelected]} onPress={() => toggleSelected(destination.id)} accessibilityRole="checkbox" accessibilityState={{checked:selected}}>
                    <View style={[styles.check, selected && styles.checkSelected]}><Text style={styles.checkText}>{selected ? '✓' : ''}</Text></View>
                    <View style={styles.destinationCopy}><Text style={styles.destinationName}>{destination.name}</Text><Text style={styles.destinationStatus}>{selected ? 'Selected for this stream' : 'Tap to select'}</Text></View>
                  </Pressable>;
                })}
                <Pressable style={styles.secondaryButton} onPress={() => setGoLiveStep(-1)}><Text style={styles.secondaryButtonText}>＋ Add or manage destinations</Text></Pressable>
                <Text style={styles.privacy}>{selectedIds.length} of 3 destinations selected.</Text>
                <Pressable style={[styles.primaryButton, selectedIds.length === 0 && styles.disabledButton]} disabled={selectedIds.length === 0} onPress={() => setGoLiveStep(2)}><Text style={styles.primaryButtonText}>Continue</Text></Pressable>
              </View>
            ) : null}
            {goLiveStep === 2 ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>3. Stream details</Text>
                <Text style={styles.label}>Stream title</Text>
                <TextInput value={streamTitle} onChangeText={setStreamTitle} placeholder="Enter a title for your stream" placeholderTextColor="#718096" style={styles.input} />
                <Text style={styles.label}>Game</Text><Text style={styles.summaryValue}>{gameName || 'Not specified'}</Text>
                <Text style={styles.privacy}>These details are kept in this setup flow for now. Sending titles and descriptions to each platform requires their official integrations.</Text>
                <Pressable style={styles.primaryButton} onPress={() => setGoLiveStep(3)}><Text style={styles.primaryButtonText}>Continue</Text></Pressable>
              </View>
            ) : null}
            {goLiveStep === 3 ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>4. Stream settings</Text>
                <Text style={styles.label}>Video orientation</Text>
                <View style={styles.choiceRow}>
                  <Pressable style={[styles.choiceCard, streamOrientation === 'landscape' && styles.choiceSelected]} onPress={() => setStreamOrientation('landscape')}><Text style={styles.choiceTitle}>Landscape</Text><Text style={styles.choiceHint}>16:9 · Best for horizontal gameplay</Text></Pressable>
                  <Pressable style={[styles.choiceCard, streamOrientation === 'portrait' && styles.choiceSelected]} onPress={() => setStreamOrientation('portrait')}><Text style={styles.choiceTitle}>Portrait</Text><Text style={styles.choiceHint}>9:16 · Vertical live video</Text></Pressable>
                </View>
                <Text style={styles.label}>Video quality</Text>
                <View style={styles.choiceRow}>
                  <Pressable style={[styles.choiceCard, streamQuality === '720p' && styles.choiceSelected]} onPress={() => setStreamQuality('720p')}><Text style={styles.choiceTitle}>720p · 30 FPS</Text><Text style={styles.choiceHint}>Lower data use, recommended to test</Text></Pressable>
                  <Pressable style={[styles.choiceCard, streamQuality === '1080p' && styles.choiceSelected]} onPress={() => setStreamQuality('1080p')}><Text style={styles.choiceTitle}>1080p · 30 FPS</Text><Text style={styles.choiceHint}>Higher bandwidth and device load</Text></Pressable>
                </View>
                <Text style={styles.privacy}>Actual quality also depends on device performance, network speed and platform limits.</Text>
                <Pressable style={styles.primaryButton} onPress={() => setGoLiveStep(4)}><Text style={styles.primaryButtonText}>Continue to overlay</Text></Pressable>
              </View>
            ) : null}
            {goLiveStep === 4 ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>5. Customise your stream</Text>
                <Text style={styles.body}>Open the scene editor to position your banner, footer and other viewer-facing elements. Your private player chat must stay separate from the broadcast.</Text>
                <SceneEditor debugEnabled={debugEnabled} orientation={streamOrientation} />
                <Pressable style={styles.primaryButton} onPress={() => setGoLiveStep(5)}><Text style={styles.primaryButtonText}>Continue to final check</Text></Pressable>
              </View>
            ) : null}
            {goLiveStep === 5 ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>6. Final check</Text>
                <View style={styles.preflightRow}><Text style={styles.preflightLabel}>Game</Text><Text style={styles.preflightValue}>{gameName || 'Not specified'}</Text></View>
                <View style={styles.preflightRow}><Text style={styles.preflightLabel}>Destinations</Text><Text style={styles.preflightValue}>{selectedIds.length} selected</Text></View>
                <View style={styles.preflightRow}><Text style={styles.preflightLabel}>Stream title</Text><Text style={styles.preflightValue}>{streamTitle.trim() || 'Not entered'}</Text></View>
                <View style={styles.preflightRow}><Text style={styles.preflightLabel}>Format</Text><Text style={styles.preflightValue}>{streamOrientation} · {streamQuality} · 30 FPS</Text></View>
                <View style={styles.preflightRow}><Text style={styles.preflightLabel}>Native streaming</Text><Text style={styles.preflightValue}>{isNativeStreamingAvailable() ? 'Available on this build' : 'Unavailable on this device'}</Text></View>
                <Text style={styles.privacy}>Before starting, make sure your saved platform stream keys are current. Android will ask you to approve screen capture. Test the resulting recording to confirm the overlay is actually present.</Text>
                {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
                <Pressable style={[streamIsActive ? styles.stopButton : styles.primaryButton, (busy || streamIsStopping || (!streamIsActive && (selectedIds.length === 0 || !isNativeStreamingAvailable()))) && styles.disabledButton]} disabled={busy || streamIsStopping || (!streamIsActive && (selectedIds.length === 0 || !isNativeStreamingAvailable()))} onPress={streamIsActive ? stopStreaming : startStreaming}><Text style={streamIsActive ? styles.stopButtonText : styles.primaryButtonText}>{busy ? 'Please wait…' : streamIsActive ? 'END STREAM' : 'GO LIVE'}</Text></Pressable>
              </View>
            ) : null}
            <View style={styles.wizardActions}>
              <Pressable style={styles.wizardBack} onPress={() => goLiveStep === 0 ? setActiveTab('home') : setGoLiveStep(current => Math.max(0, current - 1))}><Text style={styles.wizardBackText}>{goLiveStep === 0 ? 'Back to Home' : '‹ Back'}</Text></Pressable>
              <Pressable style={styles.wizardAdvanced} onPress={() => setGoLiveStep(-1)}><Text style={styles.wizardAdvancedText}>Advanced studio</Text></Pressable>
            </View>
          </>
        ) : (
        <>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>MOBILE LIVE PRODUCTION</Text>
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
          <Pressable style={[streamIsActive ? styles.stopButton : styles.primaryButton, (busy || streamIsStopping || (!streamIsActive && (selectedIds.length === 0 || !isNativeStreamingAvailable()))) && styles.disabledButton]} disabled={busy || streamIsStopping || (!streamIsActive && (selectedIds.length === 0 || !isNativeStreamingAvailable()))} onPress={streamIsActive ? stopStreaming : startStreaming}>
            <Text style={streamIsActive ? styles.stopButtonText : styles.primaryButtonText}>{busy ? 'Please wait…' : streamIsActive ? 'END STREAM' : 'GO LIVE'}</Text>
          </Pressable>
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
          <Text style={styles.body}>This permission lets the private chat panel float over your game. Its Android window is marked secure so screen capture should exclude it, but we still need to verify that with an actual stream recording on your phone.</Text>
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
          <Text style={styles.privacy}>This is the private movable HUD preview. Real viewer messages will appear only after platform chat connections are implemented. The secure-window privacy protection must still pass a real stream recording test on your phone.</Text>
        </View>

        <View style={styles.card}>
          <SceneEditor debugEnabled={debugEnabled} orientation={streamOrientation} />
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
        <Pressable style={styles.wizardBack} onPress={() => setGoLiveStep(0)}><Text style={styles.wizardBackText}>‹ Back to Go Live setup</Text></Pressable>
        </>
        )}
      </ScrollView>
      )}
      <View style={[styles.bottomNav, {paddingBottom: Math.max(insets.bottom, 10)}]}>
        {([
          {key: 'home', label: 'Home', glyph: '⌂'},
          {key: 'discover', label: 'Discover', glyph: '⌕'},
          {key: 'studio', label: 'Go Live', glyph: '＋'},
          {key: 'inbox', label: 'Inbox', glyph: '☷'},
          {key: 'profile', label: 'Profile', glyph: '◯'},
        ] as const).map(item => {
          const selected = activeTab === item.key;
          return (
            <Pressable key={item.key} style={styles.navItem} onPress={() => setActiveTab(item.key)} accessibilityRole="button" accessibilityState={{selected}}>
              <View style={[styles.navGlyphWrap, selected && styles.navGlyphWrapSelected]}><Text style={[styles.navGlyph, selected && styles.navGlyphSelected]}>{item.glyph}</Text></View>
              <Text style={[styles.navLabel, selected && styles.navLabelSelected]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  homeContainer: {padding: 20, paddingTop: 24, paddingBottom: 26, gap: 16},
  pageContainer: {padding: 20, paddingTop: 28, paddingBottom: 30, gap: 16},
  homeTop: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  avatar: {width: 44, height: 44, borderRadius: 22, backgroundColor: '#18365c', borderWidth: 1, borderColor: '#3976b9', alignItems: 'center', justifyContent: 'center'},
  avatarText: {color: '#bfdbfe', fontSize: 19, fontWeight: '800'},
  heroCard: {backgroundColor: '#142947', borderColor: '#28517d', borderWidth: 1, borderRadius: 22, padding: 20, gap: 12, marginTop: 4},
  heroEyebrow: {color: '#7dd3fc', fontSize: 10, fontWeight: '800', letterSpacing: 1.6},
  heroTitle: {color: '#ffffff', fontSize: 27, lineHeight: 33, fontWeight: '800'},
  heroBody: {color: '#c2d2e8', fontSize: 13, lineHeight: 20},
  heroButton: {backgroundColor: '#3b82f6', borderRadius: 13, paddingVertical: 14, alignItems: 'center', marginTop: 4},
  heroButtonText: {color: '#ffffff', fontSize: 14, fontWeight: '800'},
  homeSectionTitle: {color: '#91a4bd', fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginTop: 8},
  homeFeature: {flexDirection: 'row', alignItems: 'center', backgroundColor: '#111b2b', borderColor: '#243249', borderWidth: 1, borderRadius: 15, padding: 13, gap: 12},
  featureIconBubble: {width: 40, height: 40, borderRadius: 12, backgroundColor: '#1a3556', alignItems: 'center', justifyContent: 'center'},
  featureIconText: {color: '#7dd3fc', fontSize: 22, fontWeight: '700'},
  homeFeatureCopy: {flex: 1, gap: 4},
  homeFeatureTitle: {color: '#f8fafc', fontSize: 14, fontWeight: '700'},
  homeFeatureBody: {color: '#94a3b8', fontSize: 11, lineHeight: 16},
  chevron: {color: '#64748b', fontSize: 24},
  homeNote: {backgroundColor: '#0d1726', borderRadius: 14, padding: 15, gap: 6, marginTop: 4},
  homeNoteTitle: {color: '#dbeafe', fontSize: 13, fontWeight: '700'},
  homeNoteBody: {color: '#91a4bd', fontSize: 11, lineHeight: 17},
  pageTitle: {color: '#f8fafc', fontSize: 30, fontWeight: '800'},
  pageIntro: {color: '#a7b3c7', fontSize: 13, lineHeight: 20},
  emptyPanel: {backgroundColor: '#111b2b', borderColor: '#243249', borderWidth: 1, borderRadius: 18, padding: 22, alignItems: 'center', gap: 12, marginTop: 16},
  emptyPanelIcon: {color: '#7dd3fc', fontSize: 42},
  emptyPanelTitle: {color: '#f8fafc', fontSize: 17, fontWeight: '700', textAlign: 'center'},
  emptyPanelBody: {color: '#94a3b8', fontSize: 12, lineHeight: 19, textAlign: 'center'},
  inboxPanel: {backgroundColor: '#111b2b', borderRadius: 16, borderWidth: 1, borderColor: '#243249', padding: 12},
  pageFootnote: {color: '#94a3b8', fontSize: 11, lineHeight: 17},
  outlineButton: {borderWidth: 1, borderColor: '#477db7', borderRadius: 12, padding: 13, alignItems: 'center'},
  outlineButtonText: {color: '#bfdbfe', fontWeight: '700', fontSize: 13},
  profileCard: {backgroundColor: '#111b2b', borderColor: '#243249', borderWidth: 1, borderRadius: 18, padding: 20, alignItems: 'center', gap: 10, marginTop: 12},
  avatarLarge: {width: 68, height: 68, borderRadius: 34, backgroundColor: '#18365c', alignItems: 'center', justifyContent: 'center'},
  avatarLargeText: {color: '#bfdbfe', fontSize: 28, fontWeight: '800'},
  profileName: {color: '#f8fafc', fontSize: 18, fontWeight: '700'},
  bottomNav: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: '#0b1422', borderTopWidth: 1, borderTopColor: '#243249', paddingTop: 7, paddingBottom: 5},
  navItem: {flex: 1, alignItems: 'center', gap: 3, paddingVertical: 2},
  navGlyphWrap: {width: 34, height: 25, borderRadius: 12, alignItems: 'center', justifyContent: 'center'},
  navGlyphWrapSelected: {backgroundColor: '#1b3b62'},
  navGlyph: {color: '#718096', fontSize: 18, fontWeight: '700'},
  navGlyphSelected: {color: '#93c5fd'},
  navLabel: {color: '#718096', fontSize: 9, fontWeight: '600'},
  navLabelSelected: {color: '#bfdbfe'},
  wizardHeader: {paddingTop: 12, paddingBottom: 6, gap: 8},
  wizardTitle: {color: '#f8fafc', fontSize: 27, fontWeight: '800', marginTop: 4},
  wizardSubtitle: {color: '#a7b3c7', fontSize: 12, lineHeight: 18},
  stepTrack: {flexDirection: 'row', gap: 6, marginTop: 8},
  stepDot: {flex: 1, height: 4, borderRadius: 4, backgroundColor: '#26364d'},
  stepDotActive: {backgroundColor: '#3b82f6'},
  stepCounter: {color: '#7dd3fc', fontSize: 10, fontWeight: '800', letterSpacing: 1},
  quickGames: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12},
  choiceRow: {flexDirection: 'row', gap: 8, marginVertical: 10},
  choiceCard: {flex: 1, minHeight: 86, borderWidth: 1, borderColor: '#34445e', backgroundColor: '#0d1726', borderRadius: 13, padding: 11, justifyContent: 'center', gap: 6},
  choiceSelected: {borderColor: '#3b82f6', backgroundColor: '#142947'},
  choiceTitle: {color: '#f8fafc', fontSize: 12, fontWeight: '800'},
  choiceHint: {color: '#94a3b8', fontSize: 10, lineHeight: 15},
  summaryValue: {color: '#bfdbfe', fontSize: 14, fontWeight: '700', paddingVertical: 8},
  preflightRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#26364d'},
  preflightLabel: {color: '#94a3b8', fontSize: 12},
  preflightValue: {color: '#f8fafc', fontSize: 12, fontWeight: '700', flexShrink: 1, textAlign: 'right'},
  wizardActions: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4},
  wizardBack: {paddingVertical: 12, paddingHorizontal: 6},
  wizardBackText: {color: '#93c5fd', fontSize: 13, fontWeight: '700'},
  wizardAdvanced: {paddingVertical: 12, paddingHorizontal: 6},
  wizardAdvancedText: {color: '#94a3b8', fontSize: 12, fontWeight: '600'},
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
