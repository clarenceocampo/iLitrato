import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { BoothFonts, Colors } from '@/constants/theme';
import { DEMO_PHOTOS, getDemoFrameTheme, type DemoTemplate } from '@/data/demo-templates';
import type { ShotAdjustment } from '@/state/guest-session';

type FramePreviewProps = {
  template: DemoTemplate;
  photoIndexes: (number | null)[];
  small?: boolean;
  progress?: boolean;
  neutral?: boolean;
  activeSlot?: number;
  adjustments?: ShotAdjustment[];
  onSelectSlot?: (slotIndex: number) => void;
};

export function FramePreview({
  template,
  photoIndexes,
  small = false,
  progress = false,
  neutral = false,
  activeSlot,
  adjustments = [],
  onSelectSlot,
}: FramePreviewProps) {
  const slots = Array.from({ length: template.photoCount }, (_, index) => photoIndexes[index] ?? null);
  const theme = getDemoFrameTheme(template.theme);
  const frameStyle = [
    styles.frame,
    template.layout === 'strip' && (progress ? styles.progressStrip : small ? styles.smallStrip : styles.strip),
    template.layout === 'polaroid' && (progress ? styles.progressPolaroid : small ? styles.smallPolaroid : styles.polaroid),
    template.layout === 'duo' && (progress ? styles.progressDuo : small ? styles.smallDuo : styles.duo),
    template.layout === 'grid' && (progress ? styles.progressGrid : small ? styles.smallGrid : styles.grid),
    small && styles.smallFrame,
  ];

  return (
    <View style={[frameStyle, { backgroundColor: neutral ? '#FFFFFF' : theme.surface, borderColor: neutral ? '#E1DED5' : theme.border }]}>
      <View
        style={[
          styles.slots,
          { backgroundColor: neutral ? '#FFFFFF' : theme.surface },
          template.layout === 'duo' && styles.duoSlots,
          template.layout === 'grid' && styles.gridSlots,
        ]}>
        {(template.layout === 'grid'
          ? [0, 1].map((rowIndex) => (
              <View key={rowIndex} style={styles.gridRow}>
                {slots.slice(rowIndex * 2, rowIndex * 2 + 2).map((photoIndex, columnIndex) =>
                  renderSlot(photoIndex, rowIndex * 2 + columnIndex))}
              </View>
            ))
          : slots.map((photoIndex, slotIndex) => renderSlot(photoIndex, slotIndex)))}
      </View>

      {!small ? (template.layout === 'polaroid' ? (
        <Text style={[styles.polaroidCaption, { color: neutral ? '#665640' : theme.caption }]}>{neutral ? 'LAYOUT ONLY' : template.name}</Text>
      ) : (
        <Text style={[styles.frameCaption, { color: neutral ? '#665640' : theme.caption }]}>{neutral ? 'LAYOUT ONLY' : template.name}</Text>
      )) : null}
    </View>
  );

  function renderSlot(photoIndex: number | null, slotIndex: number) {
    const adjustment = adjustments[slotIndex] ?? { zoom: 1, x: 0, y: 0 };
    const slotStyle = [
      styles.slot,
      { backgroundColor: neutral ? '#F4F3EF' : theme.slot },
      template.layout === 'duo' && styles.duoSlot,
      template.layout === 'grid' && styles.gridSlot,
      activeSlot === slotIndex && styles.activeSlot,
    ];
    const slotContent = (
      <>
        {photoIndex === null ? (
          <View style={[styles.emptySlot, { backgroundColor: neutral ? '#F4F3EF' : theme.slot }]}>
            <View style={styles.cameraBody}>
              <View style={styles.cameraLens} />
            </View>
            {!small && <Text style={styles.emptySlotText}>Photo {slotIndex + 1}</Text>}
          </View>
        ) : (
          <Image
            accessibilityLabel={`Sample photo in slot ${slotIndex + 1}`}
            source={DEMO_PHOTOS[photoIndex % DEMO_PHOTOS.length]}
            resizeMode="cover"
            style={[
              styles.photo,
              {
                transform: [
                  { scale: adjustment.zoom },
                  { translateX: adjustment.x },
                  { translateY: adjustment.y },
                ],
              },
            ]}
          />
        )}
        {activeSlot === slotIndex && !small ? <View pointerEvents="none" style={styles.activeOverlay} /> : null}
      </>
    );

    return onSelectSlot ? (
      <Pressable
        key={slotIndex}
        accessibilityRole="button"
        accessibilityLabel={`Select photo slot ${slotIndex + 1}`}
        accessibilityState={{ selected: activeSlot === slotIndex }}
        onPress={() => onSelectSlot(slotIndex)}
        style={slotStyle}>
        {slotContent}
      </Pressable>
    ) : (
      <View key={slotIndex} style={slotStyle}>
        {slotContent}
      </View>
    );
  }
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#E1DED5',
    backgroundColor: '#FFFFFF',
    padding: 9,
    gap: 7,
    shadowColor: '#191917',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 2,
  },
  strip: {
    width: 164,
    aspectRatio: 0.48,
  },
  polaroid: {
    width: 218,
    aspectRatio: 0.82,
    paddingBottom: 16,
  },
  duo: {
    width: '100%',
    maxWidth: 340,
    aspectRatio: 1.45,
  },
  grid: {
    width: 218,
    aspectRatio: 0.82,
  },
  smallFrame: {
    padding: 3,
    gap: 2,
    shadowOpacity: 0,
    elevation: 0,
  },
  smallStrip: {
    width: 56,
    aspectRatio: 0.48,
  },
  smallPolaroid: {
    width: 58,
    aspectRatio: 0.82,
    paddingBottom: 5,
  },
  smallDuo: {
    width: 82,
    aspectRatio: 1.45,
  },
  smallGrid: {
    width: 62,
    aspectRatio: 0.82,
  },
  progressStrip: { width: 92, aspectRatio: 0.48 },
  progressPolaroid: { width: 112, aspectRatio: 0.82 },
  progressDuo: { width: 132, aspectRatio: 1.45 },
  progressGrid: { width: 142, aspectRatio: 0.82 },
  slots: {
    flex: 1,
    minHeight: 0,
    gap: 6,
  },
  duoSlots: {
    flexDirection: 'row',
  },
  gridSlots: { gap: 6 },
  gridRow: { flex: 1, minHeight: 0, flexDirection: 'row', gap: 6 },
  slot: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
    borderRadius: 3,
    backgroundColor: '#F0F0F0',
  },
  duoSlot: {
    width: undefined,
    height: '100%',
  },
  gridSlot: { flex: 1, minHeight: 0 },
  activeSlot: {
    borderWidth: 2,
    borderColor: Colors.light.primary,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  emptySlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F4F3EF',
    gap: 7,
  },
  emptySlotText: {
    color: '#777780',
    fontFamily: BoothFonts.body,
    fontSize: 10,
  },
  cameraBody: {
    width: 25,
    height: 18,
    borderWidth: 1.2,
    borderColor: '#9B9BA1',
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraLens: {
    width: 8,
    height: 8,
    borderWidth: 1.2,
    borderColor: '#9B9BA1',
    borderRadius: 4,
  },
  activeOverlay: {
    ...StyleSheet.absoluteFill,
    borderWidth: 2,
    borderColor: Colors.light.primary,
  },
  polaroidCaption: {
    color: '#665640',
    fontFamily: BoothFonts.display,
    fontSize: 14,
    textAlign: 'center',
    paddingTop: 3,
  },
  frameCaption: {
    color: '#665640',
    fontFamily: BoothFonts.display,
    fontSize: 10,
    textAlign: 'center',
  },
});
