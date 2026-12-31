import React from 'react';
import {
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

type Props = {
  onContinueAsGuest: () => void;
};

export default function AuthWelcomeScreen({onContinueAsGuest}: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#080d18" />
      <View style={styles.container}>
        <View style={styles.brandMark}>
          <Text style={styles.brandGlyph}>▶</Text>
        </View>
        <Text style={styles.eyebrow}>MOBILE LIVE PRODUCTION</Text>
        <Text style={styles.title}>GameStream{ '\n' }Hub</Text>
        <Text style={styles.subtitle}>
          Build your stream once. Share it across your platforms.
        </Text>

        <View style={styles.benefits}>
          <View style={styles.benefitRow}>
            <Text style={styles.bullet}>✦</Text>
            <Text style={styles.benefit}>Free multistreaming and custom scenes</Text>
          </View>
          <View style={styles.benefitRow}>
            <Text style={styles.bullet}>✦</Text>
            <Text style={styles.benefit}>One mobile studio for your live setup</Text>
          </View>
          <View style={styles.benefitRow}>
            <Text style={styles.bullet}>✦</Text>
            <Text style={styles.benefit}>A unified chat experience as platforms connect</Text>
          </View>
        </View>

        <View style={styles.authCard}>
          <Text style={styles.cardTitle}>Get started</Text>
          <Text style={styles.cardCopy}>
            Google and email sign-in are planned. Secure account services still need to be connected to this project.
          </Text>
          <View style={styles.unavailableButton}>
            <Text style={styles.unavailableText}>Continue with Google</Text>
            <Text style={styles.setupTag}>SETUP REQUIRED</Text>
          </View>
          <View style={styles.unavailableButton}>
            <Text style={styles.unavailableText}>Continue with email</Text>
            <Text style={styles.setupTag}>SETUP REQUIRED</Text>
          </View>
          <Text style={styles.notice}>
            Sign-in is not active yet. These controls stay disabled until real authentication is configured and tested.
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={onContinueAsGuest}
          style={({pressed}) => [styles.guestButton, pressed && styles.pressed]}>
          <Text style={styles.guestText}>Continue as guest</Text>
        </Pressable>
        <Text style={styles.footer}>FREE · GLOBAL · NO SUBSCRIPTIONS</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#080d18'},
  container: {flex: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 20},
  brandMark: {width: 54, height: 54, borderRadius: 17, backgroundColor: '#123b35', borderWidth: 1, borderColor: '#287c68', alignItems: 'center', justifyContent: 'center', marginBottom: 20},
  brandGlyph: {color: '#86efac', fontSize: 24, fontWeight: '900', marginLeft: 3},
  eyebrow: {color: '#7dd3fc', fontSize: 10, fontWeight: '800', letterSpacing: 2.2},
  title: {color: '#f8fafc', fontSize: 39, lineHeight: 43, fontWeight: '900', marginTop: 10, letterSpacing: -1.2},
  subtitle: {color: '#a7b3c7', fontSize: 14, lineHeight: 21, marginTop: 12, maxWidth: 310},
  benefits: {gap: 13, marginTop: 25, marginBottom: 24},
  benefitRow: {flexDirection: 'row', alignItems: 'center', gap: 11},
  bullet: {color: '#86efac', fontSize: 17, fontWeight: '800'},
  benefit: {color: '#dbe5f3', fontSize: 12, flexShrink: 1},
  authCard: {backgroundColor: '#111b2b', borderColor: '#243249', borderWidth: 1, borderRadius: 18, padding: 16, gap: 11},
  cardTitle: {color: '#f8fafc', fontSize: 17, fontWeight: '800'},
  cardCopy: {color: '#a7b3c7', fontSize: 12, lineHeight: 18, marginBottom: 2},
  unavailableButton: {minHeight: 46, borderRadius: 11, borderWidth: 1, borderColor: '#334155', backgroundColor: '#0b1422', paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', opacity: 0.72},
  unavailableText: {color: '#cbd5e1', fontSize: 12, fontWeight: '700'},
  setupTag: {color: '#fbbf24', fontSize: 8, fontWeight: '900', letterSpacing: 0.7},
  notice: {color: '#94a3b8', fontSize: 10, lineHeight: 15},
  guestButton: {alignItems: 'center', justifyContent: 'center', minHeight: 48, borderRadius: 12, backgroundColor: '#2563eb', marginTop: 14},
  guestText: {color: '#ffffff', fontSize: 13, fontWeight: '800'},
  pressed: {opacity: 0.82, transform: [{scale: 0.99}]},
  footer: {color: '#64748b', textAlign: 'center', fontSize: 9, fontWeight: '800', letterSpacing: 1, marginTop: 20},
});
