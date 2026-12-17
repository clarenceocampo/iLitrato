import { StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';

export function PhotoStripPlaceholder() {
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Illustrative blank photo strip"
      style={styles.strip}>
      <View style={styles.topMark} />
      <View style={styles.slots}>
        {[0, 1, 2].map((slot) => (
          <View key={slot} style={styles.photoSlot}>
            <View style={styles.cameraBody}>
              <View style={styles.cameraLens} />
            </View>
          </View>
        ))}
      </View>
      <View style={styles.captionLine} />
      <View style={styles.caption}>
        <View style={styles.captionDot} />
        <View style={styles.captionText} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    width: 218,
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderCurve: 'continuous',
    alignItems: 'center',
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 26,
    elevation: 3,
  },
  topMark: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.light.border,
    marginBottom: 12,
  },
  slots: {
    width: '100%',
    gap: 8,
  },
  photoSlot: {
    height: 76,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: 10,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBody: {
    width: 32,
    height: 23,
    borderWidth: 1.5,
    borderColor: '#B8B8C0',
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraLens: {
    width: 10,
    height: 10,
    borderWidth: 1.5,
    borderColor: '#B8B8C0',
    borderRadius: 5,
  },
  captionLine: {
    width: 54,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.light.border,
    marginTop: 13,
  },
  caption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 9,
  },
  captionDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.light.textSecondary,
  },
  captionText: {
    width: 52,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.light.textSecondary,
    opacity: 0.55,
  },
});
