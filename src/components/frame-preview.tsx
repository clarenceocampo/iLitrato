import { useRef } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type GestureResponderEvent, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

import { BoothFonts, Colors } from '@/constants/theme';
import { clampUnit, getCropStyle, getDemoFrameTheme, getShotImageSource, MAX_ZOOM, MIN_ZOOM, type DemoTemplate } from '@/data/demo-templates';
import type { ShotAdjustment } from '@/state/guest-session';

type FramePreviewProps = {
  template: DemoTemplate;
  photoIndexes: (number | null)[];
  photoUris?: (string | null)[];
  small?: boolean;
  compact?: boolean;
  highRes?: boolean;
  progress?: boolean;
  neutral?: boolean;
  activeSlot?: number;
  adjustments?: ShotAdjustment[];
  onSelectSlot?: (slotIndex: number) => void;
  onAdjustSlot?: (slotIndex: number, adjustment: Partial<ShotAdjustment>) => void;
};

export function FramePreview({
  template,
  photoIndexes,
  photoUris = [],
  small = false,
  compact = false,
  highRes = false,
  progress = false,
  neutral = false,
  activeSlot,
  adjustments = [],
  onSelectSlot,
  onAdjustSlot,
}: FramePreviewProps) {
  const slots = Array.from({ length: template.photoCount }, (_, index) => photoIndexes[index] ?? null);
  const theme = getDemoFrameTheme(template.theme);
  const frameStyle = [
    styles.frame,
    template.layout === 'strip' && (progress ? styles.progressStrip : small ? styles.smallStrip : compact ? styles.compactStrip : highRes ? styles.highResStrip : styles.strip),
    template.layout === 'polaroid' && (progress ? styles.progressPolaroid : small ? styles.smallPolaroid : compact ? styles.compactPolaroid : highRes ? styles.highResPolaroid : styles.polaroid),
    template.layout === 'duo' && (progress ? styles.progressDuo : small ? styles.smallDuo : compact ? styles.compactDuo : highRes ? styles.highResDuo : styles.duo),
    template.layout === 'grid' && (progress ? styles.progressGrid : small ? styles.smallGrid : compact ? styles.compactGrid : highRes ? styles.highResGrid : styles.grid),
    small && styles.smallFrame,
    highRes && styles.highResFrame,
  ];

  const hasCustomArtwork = !neutral && Boolean(template.backgroundImageUri);

  return (
    <View style={[frameStyle, { backgroundColor: neutral ? '#FFFFFF' : theme.surface, borderColor: neutral ? '#E1DED5' : theme.border }]}>
      {hasCustomArtwork ? (
        <Image
          source={{ uri: template.backgroundImageUri }}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View
        style={[
          styles.slots,
          { backgroundColor: hasCustomArtwork ? 'transparent' : neutral ? '#FFFFFF' : theme.surface },
          template.layout === 'duo' && styles.duoSlots,
          template.layout === 'grid' && styles.gridSlots,
          highRes && styles.highResSlots,
        ]}>
        {(template.layout === 'grid'
          ? [0, 1].map((rowIndex) => (
              <View key={rowIndex} style={[styles.gridRow, highRes && styles.highResGridRow]}>
                {slots.slice(rowIndex * 2, rowIndex * 2 + 2).map((photoIndex, columnIndex) =>
                  renderSlot(photoIndex, rowIndex * 2 + columnIndex))}
              </View>
            ))
          : slots.map((photoIndex, slotIndex) => renderSlot(photoIndex, slotIndex)))}
      </View>

      {!small ? (template.layout === 'polaroid' ? (
        <Text style={[styles.polaroidCaption, highRes && styles.highResPolaroidCaption, { color: neutral ? '#665640' : theme.caption }]}>{neutral ? 'LAYOUT ONLY' : template.name}</Text>
      ) : (
        <Text style={[styles.frameCaption, highRes && styles.highResFrameCaption, { color: neutral ? '#665640' : theme.caption }]}>{neutral ? 'LAYOUT ONLY' : template.name}</Text>
      )) : null}
    </View>
  );

  function renderSlot(photoIndex: number | null, slotIndex: number) {
    const adjustment = adjustments[slotIndex] ?? { zoom: 1, x: 0, y: 0 };
    const imageSource = getShotImageSource(photoIndex, photoUris[slotIndex]);
    const slotStyle = [
      styles.slot,
      { backgroundColor: neutral ? '#F4F3EF' : theme.slot },
      template.layout === 'duo' && styles.duoSlot,
      template.layout === 'grid' && styles.gridSlot,
      activeSlot === slotIndex && styles.activeSlot,
    ];
    const slotContent = (
      <>
        {imageSource === null ? (
          <View style={[styles.emptySlot, { backgroundColor: neutral ? '#F4F3EF' : theme.slot }]}>
            <View style={styles.cameraBody}>
              <View style={styles.cameraLens} />
            </View>
            {!small && <Text style={styles.emptySlotText}>Photo {slotIndex + 1}</Text>}
          </View>
        ) : (
          <Image
            accessibilityLabel={`Photo in slot ${slotIndex + 1}`}
            source={imageSource}
            resizeMode="cover"
            style={[styles.photo, getCropStyle(adjustment)]}
          />
        )}
        {activeSlot === slotIndex && !small ? <View pointerEvents="none" style={styles.activeOverlay} /> : null}
      </>
    );

    if (onAdjustSlot && imageSource !== null) {
      return (
        <InteractivePhotoSlot
          key={slotIndex}
          slotIndex={slotIndex}
          adjustment={adjustment}
          slotStyle={slotStyle}
          onSelect={() => onSelectSlot?.(slotIndex)}
          onAdjust={(next) => onAdjustSlot(slotIndex, next)}>
          {slotContent}
        </InteractivePhotoSlot>
      );
    }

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

function getPinchDistance(event: GestureResponderEvent) {
  const touches = event.nativeEvent.touches;
  if (!touches || touches.length < 2) return null;
  const dx = touches[0].pageX - touches[1].pageX;
  const dy = touches[0].pageY - touches[1].pageY;
  return Math.hypot(dx, dy);
}

function InteractivePhotoSlot({
  slotIndex,
  adjustment,
  slotStyle,
  onSelect,
  onAdjust,
  children,
}: {
  slotIndex: number;
  adjustment: ShotAdjustment;
  slotStyle: StyleProp<ViewStyle>;
  onSelect: () => void;
  onAdjust: (adjustment: Partial<ShotAdjustment>) => void;
  children: React.ReactNode;
}) {
  const sizeRef = useRef({ width: 1, height: 1 });
  const gestureRef = useRef({
    startX: 0,
    startY: 0,
    startAdjustment: adjustment,
    startPinchDistance: null as number | null,
  });

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) sizeRef.current = { width, height };
  };

  const handleGrant = (event: GestureResponderEvent) => {
    const touch = event.nativeEvent.touches?.[0];
    gestureRef.current = {
      startX: touch?.pageX ?? event.nativeEvent.pageX,
      startY: touch?.pageY ?? event.nativeEvent.pageY,
      startAdjustment: adjustment,
      startPinchDistance: getPinchDistance(event),
    };
    onSelect();
  };

  const handleMove = (event: GestureResponderEvent) => {
    const pinchDistance = getPinchDistance(event);
    const start = gestureRef.current.startAdjustment;
    if (pinchDistance !== null) {
      if (gestureRef.current.startPinchDistance === null) {
        gestureRef.current.startPinchDistance = pinchDistance;
        gestureRef.current.startAdjustment = adjustment;
        return;
      }
      const scaleRatio = pinchDistance / Math.max(1, gestureRef.current.startPinchDistance);
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(start.zoom * scaleRatio * 100) / 100));
      onAdjust({ zoom: nextZoom });
      return;
    }

    if (start.zoom <= MIN_ZOOM) return;
    const touch = event.nativeEvent.touches?.[0];
    const pageX = touch?.pageX ?? event.nativeEvent.pageX;
    const pageY = touch?.pageY ?? event.nativeEvent.pageY;
    const dx = pageX - gestureRef.current.startX;
    const dy = pageY - gestureRef.current.startY;
    const maxShiftX = Math.max(1, (sizeRef.current.width * (start.zoom - 1)) / 2);
    const maxShiftY = Math.max(1, (sizeRef.current.height * (start.zoom - 1)) / 2);
    onAdjust({
      x: clampUnit(start.x + dx / maxShiftX),
      y: clampUnit(start.y + dy / maxShiftY),
    });
  };

  const handleRelease = () => {
    gestureRef.current.startPinchDistance = null;
  };

  return (
    <View
      onLayout={handleLayout}
      accessibilityLabel={`Adjust photo slot ${slotIndex + 1}`}
      style={slotStyle}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={handleGrant}
      onResponderMove={handleMove}
      onResponderRelease={handleRelease}
      onResponderTerminate={handleRelease}>
      {children}
    </View>
  );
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
  compactStrip: { width: 112, aspectRatio: 0.48 },
  compactPolaroid: { width: 152, aspectRatio: 0.82, paddingBottom: 10 },
  compactDuo: { width: 224, aspectRatio: 1.45 },
  compactGrid: { width: 152, aspectRatio: 0.82 },
  highResFrame: { padding: 24, gap: 18, borderRadius: 10, borderWidth: 2, shadowOpacity: 0, elevation: 0 },
  highResStrip: { width: 410, height: 854 },
  highResPolaroid: { width: 540, height: 660, paddingBottom: 40 },
  highResDuo: { width: 760, height: 524 },
  highResGrid: { width: 540, height: 660 },
  highResSlots: { gap: 16 },
  highResGridRow: { gap: 16 },
  highResFrameCaption: { fontSize: 22, paddingTop: 4 },
  highResPolaroidCaption: { fontSize: 24, paddingTop: 10 },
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
