import React, {useState} from 'react';
import {
  Alert,
  NativeModules,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const ScreenCapture = NativeModules.GameStreamScreenCapture as
  | {requestPermission: () => Promise<boolean>; stopCapture: () => Promise<boolean>}
  | undefined;

export default function NativeApp() {
  const [captureStatus, setCaptureStatus] = useState('Screen capture not started');
  const [busy, setBusy] = useState(false);

  const startCapture = async () => {
    if (!ScreenCapture) {
      Alert.alert('Capture unavailable', 'The Android screen-capture module was not loaded.');
      return;
    }
    setBusy(true);
    setCaptureStatus('Waiting for Android permission…');
    try {
      const granted = await ScreenCapture.requestPermission();
      if (granted) {
        setCaptureStatus('Permission accepted; local recording start requested. Check the ongoing Android notification.');
      } else {
        setCaptureStatus('Screen capture permission was declined.');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown capture error';
      setCaptureStatus('Could not request capture permission.');
      Alert.alert('Screen capture error', message);
    } finally {
      setBusy(false);
    }
  };

  const stopCapture = async () => {
    if (!ScreenCapture) return;
    setBusy(true);
    try {
      await ScreenCapture.stopCapture();
      setCaptureStatus('Stop requested; the app is finalising the MP4 and will remove the capture notification.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown stop error';
      Alert.alert('Could not stop capture', message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#090d18" />
      <View style={styles.container}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}><Text style={styles.brandMarkText}>G</Text></View>
          <Text style={styles.brand}>GameStream Hub</Text>
        </View>
        <Text style={styles.eyebrow}>MOBILE STREAMING STUDIO</Text>
        <Text style={styles.heading}>Your game. Your stream. Your community.</Text>
        <Text style={styles.copy}>Test Android screen capture and local MP4 encoding. This test records a 16:9 video inside the app's private storage; it does not broadcast live.</Text>
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Screen capture test</Text>
          <Text style={styles.panelCopy}>Android will ask for screen-sharing permission. If accepted, RootEncoder starts a 1280×720, 30 FPS local recording with silent audio. Stop the test to finalise the MP4. No platform stream is started.</Text>
          <View style={styles.status}>
            <View style={styles.dot}/>
            <Text style={styles.statusText}>Capture test controls</Text>
          </View>
          <Text accessibilityLiveRegion="polite" style={styles.captureStatus}>{captureStatus}</Text>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={startCapture}
            style={({pressed}) => [styles.primaryButton, (pressed || busy) && styles.buttonDim]}>
            <Text style={styles.primaryButtonText}>{busy ? 'Please wait…' : 'Start local recording test'}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={stopCapture}
            style={({pressed}) => [styles.secondaryButton, (pressed || busy) && styles.buttonDim]}>
            <Text style={styles.secondaryButtonText}>Stop and save recording</Text>
          </Pressable>
        </View>
        <Text style={styles.footer}>Built for mobile creators</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#090d18'},
  container: {flex: 1, paddingHorizontal: 24, paddingTop: 28},
  brandRow: {flexDirection: 'row', alignItems: 'center', gap: 10},
  brandMark: {width: 34, height: 34, borderRadius: 10, backgroundColor: '#7257ff', alignItems: 'center', justifyContent: 'center'},
  brandMarkText: {color: '#fff', fontSize: 20, fontWeight: '800'},
  brand: {color: '#fff', fontSize: 18, fontWeight: '700'},
  eyebrow: {color: '#9d8dff', fontSize: 11, fontWeight: '700', letterSpacing: 2, marginTop: 42},
  heading: {color: '#fff', fontSize: 31, lineHeight: 38, fontWeight: '800', marginTop: 12},
  copy: {color: '#a8b0c3', fontSize: 14, lineHeight: 21, marginTop: 12},
  panel: {backgroundColor: '#151c2d', borderColor: '#29334c', borderWidth: 1, borderRadius: 18, padding: 18, marginTop: 24},
  panelTitle: {color: '#fff', fontSize: 18, fontWeight: '700'},
  panelCopy: {color: '#a8b0c3', fontSize: 13, lineHeight: 19, marginTop: 8},
  status: {flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16},
  dot: {width: 8, height: 8, borderRadius: 4, backgroundColor: '#42d392'},
  statusText: {color: '#dce4f7', fontSize: 12, fontWeight: '600'},
  captureStatus: {color: '#c4cce0', fontSize: 12, lineHeight: 18, marginTop: 12},
  primaryButton: {backgroundColor: '#7257ff', paddingVertical: 14, paddingHorizontal: 12, borderRadius: 12, alignItems: 'center', marginTop: 16},
  primaryButtonText: {color: '#fff', fontSize: 14, fontWeight: '700'},
  secondaryButton: {backgroundColor: '#222c42', paddingVertical: 13, paddingHorizontal: 12, borderRadius: 12, alignItems: 'center', marginTop: 10, borderWidth: 1, borderColor: '#3a4763'},
  secondaryButtonText: {color: '#e4e9f5', fontSize: 14, fontWeight: '700'},
  buttonDim: {opacity: 0.55},
  footer: {color: '#64708a', fontSize: 12, marginTop: 'auto', marginBottom: 24, textAlign: 'center'},
});
