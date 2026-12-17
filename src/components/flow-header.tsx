import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BoothFonts, Colors } from '@/constants/theme';

export function FlowHeader({ step, title, onBack }: { step: string; title: string; onBack: () => void }) {
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        hitSlop={8}
        onPress={onBack}
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
        <Text style={styles.backArrow}>‹</Text>
        <Text style={styles.backText}>Back</Text>
      </Pressable>
      <View style={styles.titleGroup}>
        <Text style={styles.step}>{step}</Text>
        <Text style={styles.title}>{title}</Text>
      </View>
      <View style={styles.spacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backButton: {
    minWidth: 64,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 24,
    backgroundColor: Colors.light.backgroundElement,
  },
  pressed: {
    opacity: 0.7,
  },
  backArrow: {
    color: Colors.light.text,
    fontFamily: BoothFonts.body,
    fontSize: 28,
    lineHeight: 30,
  },
  backText: {
    color: Colors.light.text,
    fontFamily: BoothFonts.bodyMedium,
    fontSize: 13,
  },
  titleGroup: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  step: {
    color: '#75674F',
    fontFamily: BoothFonts.mono,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  title: {
    color: Colors.light.text,
    fontFamily: BoothFonts.display,
    fontSize: 18,
    marginTop: 2,
    textAlign: 'center',
    flexShrink: 1,
  },
  spacer: {
    minWidth: 64,
  },
});
