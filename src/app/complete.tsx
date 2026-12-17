import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BoothFonts, Colors } from '@/constants/theme';

export default function CompleteScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.page}>
        <View style={styles.brand}>
          <View style={styles.brandMark}>
            <View style={styles.cameraTop} />
            <View style={styles.cameraBody}><View style={styles.cameraLens} /></View>
            <View style={styles.cameraDot} />
          </View>
          <Text style={styles.brandName}>iLitrato</Text>
        </View>

        <View style={styles.content}>
          <View style={styles.checkCircle}><Text style={styles.check}>✓</Text></View>
          <Text style={styles.eyebrow}>DEMO SESSION COMPLETE</Text>
          <Text style={styles.title}>All done — enjoy your photos!</Text>
          <Text style={styles.description}>
            This sample session has been cleared from the screen. The next guest can begin fresh.
          </Text>
          <View style={styles.privacyNote}>
            <Text style={styles.privacyIcon}>⌫</Text>
            <Text style={styles.privacyText}>Sample photos and edits are not saved.</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/')}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>Start a new session</Text>
          <Text style={styles.buttonArrow}>→</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.light.background },
  page: { flex: 1, width: '100%', maxWidth: 980, alignSelf: 'center', padding: 24, justifyContent: 'space-between' },
  brand: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: Colors.light.border, alignItems: 'center', justifyContent: 'center' },
  cameraBody: { width: 20, height: 15, borderWidth: 1.4, borderColor: Colors.light.primary, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  cameraTop: { position: 'absolute', top: 10, left: 13, width: 7, height: 4, borderTopLeftRadius: 2, borderTopRightRadius: 2, borderWidth: 1.2, borderBottomWidth: 0, borderColor: Colors.light.primary },
  cameraLens: { width: 7, height: 7, borderRadius: 4, borderWidth: 1.2, borderColor: Colors.light.primary },
  cameraDot: { position: 'absolute', right: 11, top: 12, width: 2, height: 2, borderRadius: 1, backgroundColor: Colors.light.primary },
  brandName: { color: Colors.light.text, fontFamily: BoothFonts.display, fontSize: 22 },
  content: { width: '100%', maxWidth: 640, alignSelf: 'center', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 36 },
  checkCircle: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#E7F5EC', alignItems: 'center', justifyContent: 'center', marginBottom: 22 },
  check: { color: '#1E5631', fontFamily: BoothFonts.bodyMedium, fontSize: 34 },
  eyebrow: { color: '#75674F', fontFamily: BoothFonts.mono, fontSize: 10, letterSpacing: 1 },
  title: { color: Colors.light.text, fontFamily: BoothFonts.display, fontSize: 34, lineHeight: 42, textAlign: 'center', maxWidth: 620, marginTop: 12 },
  description: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 14, lineHeight: 23, textAlign: 'center', maxWidth: 480, marginTop: 12 },
  privacyNote: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, backgroundColor: Colors.light.backgroundElement, paddingHorizontal: 14, paddingVertical: 11, marginTop: 22 },
  privacyIcon: { color: Colors.light.textSecondary, fontFamily: BoothFonts.bodyMedium, fontSize: 16 },
  privacyText: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 11 },
  button: { minHeight: 58, width: '100%', maxWidth: 480, alignSelf: 'center', borderRadius: 30, backgroundColor: Colors.light.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 20, marginBottom: 8 },
  pressed: { opacity: 0.75 },
  buttonText: { color: '#FFFFFF', fontFamily: BoothFonts.bodyMedium, fontSize: 15 },
  buttonArrow: { color: '#FFFFFF', fontFamily: BoothFonts.body, fontSize: 20 },
});
