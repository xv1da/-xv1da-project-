import React from 'react';
import {SafeAreaView, StatusBar, StyleSheet, Text, View} from 'react-native';

export default function NativeApp() {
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
        <Text style={styles.copy}>The Android-native foundation is ready to grow. Stream capture, private gameplay controls and viewer overlays will be added as separate tested modules.</Text>
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Studio setup</Text>
          <Text style={styles.panelCopy}>Connect destinations and design your landscape viewer layout before going live.</Text>
          <View style={styles.status}><View style={styles.dot}/><Text style={styles.statusText}>Native app foundation</Text></View>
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
  eyebrow: {color: '#9d8dff', fontSize: 11, fontWeight: '700', letterSpacing: 2, marginTop: 58},
  heading: {color: '#fff', fontSize: 34, lineHeight: 41, fontWeight: '800', marginTop: 14},
  copy: {color: '#a8b0c3', fontSize: 15, lineHeight: 23, marginTop: 14},
  panel: {backgroundColor: '#151c2d', borderColor: '#29334c', borderWidth: 1, borderRadius: 18, padding: 20, marginTop: 34},
  panelTitle: {color: '#fff', fontSize: 18, fontWeight: '700'},
  panelCopy: {color: '#a8b0c3', fontSize: 14, lineHeight: 21, marginTop: 8},
  status: {flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18},
  dot: {width: 8, height: 8, borderRadius: 4, backgroundColor: '#42d392'},
  statusText: {color: '#dce4f7', fontSize: 12, fontWeight: '600'},
  footer: {color: '#64708a', fontSize: 12, marginTop: 'auto', marginBottom: 24, textAlign: 'center'},
});
