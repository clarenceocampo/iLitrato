import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FlowHeader } from '@/components/flow-header';
import { FramePreview } from '@/components/frame-preview';
import { BoothFonts, Colors } from '@/constants/theme';
import { MAX_ZOOM, MIN_ZOOM } from '@/data/demo-templates';
import { useGuestSession } from '@/state/guest-session';

export default function ReviewScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const isWide = width >= 900 && width > height;
  const isPortraitTablet = width >= 700 && height >= width;
  const isCompactMobile = !isWide && !isPortraitTablet;
  const [showLayoutWarning, setShowLayoutWarning] = useState(false);
  const {
    selectedLayoutId,
    selectedTemplate,
    shotPhotoIndexes,
    capturedPhotoUris,
    activeShot,
    setActiveShot,
    requestRetake,
    selectFrame,
    getAvailableFramesForLayout,
    startSession,
    adjustments,
    adjustShot,
    resetAdjustment,
  } = useGuestSession();
  const compatibleFrames = getAvailableFramesForLayout(selectedLayoutId);
  const currentAdjustment = adjustments[activeShot] ?? { zoom: 1, x: 0, y: 0 };

  useFocusEffect(useCallback(() => {
    if (shotPhotoIndexes.length !== selectedTemplate.photoCount) {
      router.replace('/templates');
    } else if (shotPhotoIndexes.includes(null)) {
      router.replace('/camera');
    }
  }, [router, selectedTemplate.photoCount, shotPhotoIndexes]));

  const zoomDown = () => adjustShot(activeShot, { zoom: Math.max(MIN_ZOOM, Math.round((currentAdjustment.zoom - 0.1) * 10) / 10) });
  const zoomUp = () => adjustShot(activeShot, { zoom: Math.min(MAX_ZOOM, Math.round((currentAdjustment.zoom + 0.1) * 10) / 10) });

  const retake = () => {
    requestRetake(activeShot);
    router.push('/camera');
  };

  const restartWithNewLayout = () => {
    startSession(selectedLayoutId);
    setShowLayoutWarning(false);
    router.replace('/templates');
  };

  const compositionPane = (
    <View style={[styles.compositionPane, isWide && styles.wideCompositionPane, isPortraitTablet && styles.portraitTabletCompositionPane, isCompactMobile && styles.mobileCompositionPane]}>
      <View style={styles.previewBadge}><Text style={styles.previewBadgeText}>LIVE PREVIEW</Text></View>
      <View style={[styles.compositionStage, isCompactMobile && styles.mobileCompositionStage]}>
        <FramePreview
          template={selectedTemplate}
          photoIndexes={shotPhotoIndexes}
          photoUris={capturedPhotoUris}
          compact={isCompactMobile}
          activeSlot={activeShot}
          adjustments={adjustments}
          onSelectSlot={setActiveShot}
          onAdjustSlot={adjustShot}
        />
      </View>
      <Text style={styles.lockedNote}>Tap a slot to select · pinch to zoom · drag photo to reposition</Text>
    </View>
  );

  const editControls = (
    <View style={[styles.editPane, isWide && styles.wideEditPane, isPortraitTablet && styles.portraitTabletEditPane]}>
              <View style={styles.frameSection}>
                <View style={styles.frameSectionHeading}>
                  <Text style={[styles.sectionTitle, isPortraitTablet && styles.portraitTabletSectionTitle]}>Choose your frame</Text>
                  <Text style={[styles.sectionDescription, isPortraitTablet && styles.portraitTabletSectionDescription]}>Only frames that fit this layout are shown.</Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.frameChoices}>
                  {compatibleFrames.map((frame) => {
                    const selected = frame.id === selectedTemplate.id;
                    return (
                      <Pressable
                        key={frame.id}
                        accessibilityRole="button"
                        accessibilityLabel={`${frame.name}, ${frame.detail}`}
                        accessibilityState={{ selected }}
                        onPress={() => selectFrame(frame.id)}
                        style={({ pressed }) => [styles.frameChoice, selected && styles.selectedFrameChoice, pressed && styles.pressed]}>
                        <FramePreview template={frame} photoIndexes={shotPhotoIndexes} photoUris={capturedPhotoUris} small />
                        <Text numberOfLines={1} style={styles.frameChoiceName}>{frame.name}</Text>
                        <Text numberOfLines={1} style={styles.frameChoiceDetail}>{frame.detail}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
                <Pressable accessibilityRole="button" onPress={() => setShowLayoutWarning(true)} style={({ pressed }) => [styles.changeLayoutButton, pressed && styles.pressed]}>
                  <Text style={styles.changeLayoutButtonText}>Change strip layout</Text>
                </Pressable>
              </View>

              <View style={styles.adjustCard}>
                <View style={styles.adjustHeader}>
                  <View>
                    <Text style={styles.adjustTitle}>Photo {activeShot + 1}</Text>
                    <Text style={styles.zoomValue}>{Math.round(currentAdjustment.zoom * 100)}% zoom</Text>
                  </View>
                  <View style={styles.adjustActions}>
                    <Pressable accessibilityRole="button" onPress={retake} style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}>
                      <Text style={styles.resetText}>↻ Retake</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" onPress={() => resetAdjustment(activeShot)} style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}>
                      <Text style={styles.resetText}>Reset</Text>
                    </Pressable>
                  </View>
                </View>

                <View style={styles.zoomControls}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Zoom out"
                    disabled={currentAdjustment.zoom <= MIN_ZOOM}
                    onPress={zoomDown}
                    style={({ pressed }) => [styles.roundControl, currentAdjustment.zoom <= MIN_ZOOM && styles.controlDisabled, pressed && styles.pressed]}>
                    <Text style={styles.controlGlyph}>−</Text>
                  </Pressable>
                  <View style={styles.zoomTrack}><View style={[styles.zoomFill, { width: `${((currentAdjustment.zoom - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM)) * 100}%` }]} /></View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Zoom in"
                    disabled={currentAdjustment.zoom >= MAX_ZOOM}
                    onPress={zoomUp}
                    style={({ pressed }) => [styles.roundControl, currentAdjustment.zoom >= MAX_ZOOM && styles.controlDisabled, pressed && styles.pressed]}>
                    <Text style={styles.controlGlyph}>+</Text>
                  </Pressable>
                </View>
                <Text style={styles.nudgeLabel}>
                  {currentAdjustment.zoom > MIN_ZOOM
                    ? 'Drag the photo in the preview to reposition it.'
                    : 'Zoom in above 100% (pinch or tap +) to reposition.'}
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/delivery')}
                style={({ pressed }) => [styles.primaryButton, isPortraitTablet && styles.portraitTabletPrimaryButton, pressed && styles.pressed]}>
                <Text style={styles.primaryButtonText}>Preview your keepsake</Text>
                <Text style={styles.buttonArrow}>→</Text>
              </Pressable>
              <Text style={[styles.demoFootnote, isPortraitTablet && styles.portraitTabletDemoFootnote]}>Zoom & crop apply to your keepsake preview.</Text>
            </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      {isWide ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={[styles.page, styles.widePage]}>
            <FlowHeader step="STEP 3 OF 4" title="Review & adjust" onBack={() => router.back()} />
            <View style={[styles.content, styles.wideContent]}>
              {compositionPane}
              {editControls}
            </View>
          </View>
        </ScrollView>
      ) : (
        <View style={[styles.page, isPortraitTablet && styles.portraitTabletPage, isCompactMobile && styles.mobilePage]}>
          <FlowHeader step="STEP 3 OF 4" title="Review & adjust" onBack={() => router.back()} />
          <View style={[styles.content, styles.pinnedContent, isPortraitTablet && styles.portraitTabletContent]}>
            {compositionPane}
            <ScrollView style={styles.controlsScroll} contentContainerStyle={styles.controlsScrollContent} showsVerticalScrollIndicator={false}>
              {editControls}
            </ScrollView>
          </View>
        </View>
      )}

      <Modal transparent visible={showLayoutWarning} animationType="fade" onRequestClose={() => setShowLayoutWarning(false)}>
        <View style={styles.modalBackdrop}>
          <View accessibilityRole="alert" style={styles.confirmationCard}>
            <Text style={styles.confirmationTitle}>Change strip layout?</Text>
            <Text style={styles.confirmationMessage}>Changing the layout clears all photos from this session. You’ll need to take them again.</Text>
            <Pressable accessibilityRole="button" onPress={() => setShowLayoutWarning(false)} style={({ pressed }) => [styles.cancelRestartButton, pressed && styles.pressed]}>
              <Text style={styles.cancelRestartText}>Keep my photos</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={restartWithNewLayout} style={({ pressed }) => [styles.confirmRestartButton, pressed && styles.pressed]}>
              <Text style={styles.confirmRestartText}>Clear photos and restart</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.light.background },
  scrollContent: { flexGrow: 1 },
  page: { flex: 1, width: '100%', maxWidth: 1320, alignSelf: 'center', padding: 24, gap: 18 },
  widePage: { paddingHorizontal: 40, paddingVertical: 22 },
  portraitTabletPage: { paddingHorizontal: 36 },
  mobilePage: { paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  content: { flex: 1, gap: 20 },
  pinnedContent: { minHeight: 0, gap: 12 },
  wideContent: { flexDirection: 'row', alignItems: 'stretch', gap: 32 },
  portraitTabletContent: { width: '100%', maxWidth: 900, alignSelf: 'center', gap: 18 },
  controlsScroll: { flex: 1, minHeight: 0 },
  controlsScrollContent: { paddingBottom: 16 },
  compositionPane: { minHeight: 350, borderRadius: 24, backgroundColor: Colors.light.backgroundElement, padding: 18, alignItems: 'center' },
  wideCompositionPane: { flex: 1.1, minHeight: 610 },
  portraitTabletCompositionPane: { width: '100%', maxWidth: 820, alignSelf: 'center', minHeight: 0 },
  mobileCompositionPane: { minHeight: 0, borderRadius: 18, padding: 12, gap: 4 },
  previewBadge: { alignSelf: 'flex-start', borderRadius: 14, backgroundColor: '#FFFFFF', paddingHorizontal: 10, paddingVertical: 7 },
  previewBadgeText: { color: '#75674F', fontFamily: BoothFonts.mono, fontSize: 9, letterSpacing: 0.5 },
  compositionStage: { flex: 1, width: '100%', minHeight: 255, alignItems: 'center', justifyContent: 'center', paddingVertical: 14 },
  mobileCompositionStage: { flex: 0, minHeight: 0, paddingVertical: 4 },
  lockedNote: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 10, textAlign: 'center', lineHeight: 16 },
  editPane: { gap: 11 },
  wideEditPane: { flex: 0.9, justifyContent: 'center' },
  portraitTabletEditPane: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  sectionTitle: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 18 },
  portraitTabletSectionTitle: { textAlign: 'center' },
  sectionDescription: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 12, marginTop: -7 },
  frameSection: { gap: 8, borderRadius: 18, backgroundColor: Colors.light.backgroundElement, padding: 13 },
  frameSectionHeading: { gap: 5 },
  frameChoices: { flexDirection: 'row', gap: 10, paddingVertical: 2 },
  frameChoice: { width: 118, minHeight: 156, alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 14, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: '#FFFFFF', padding: 8 },
  selectedFrameChoice: { borderWidth: 2, borderColor: Colors.light.primary },
  frameChoiceName: { width: '100%', color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 11, textAlign: 'center' },
  frameChoiceDetail: { width: '100%', color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 10, textAlign: 'center' },
  changeLayoutButton: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', borderRadius: 22, paddingHorizontal: 12 },
  changeLayoutButtonText: { color: Colors.light.textSecondary, fontFamily: BoothFonts.bodyMedium, fontSize: 12, textDecorationLine: 'underline' },
  portraitTabletSectionDescription: { textAlign: 'center' },
  pressed: { opacity: 0.72 },
  adjustCard: { borderRadius: 18, backgroundColor: Colors.light.backgroundElement, padding: 15, gap: 13 },
  adjustHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  adjustActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  adjustTitle: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 14 },
  zoomValue: { color: Colors.light.textSecondary, fontFamily: BoothFonts.mono, fontSize: 10, marginTop: 4 },
  resetButton: { minHeight: 36, justifyContent: 'center', borderRadius: 18, backgroundColor: '#FFFFFF', paddingHorizontal: 13 },
  resetText: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 11 },
  zoomControls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  zoomTrack: { flex: 1, height: 5, overflow: 'hidden', borderRadius: 3, backgroundColor: '#D9D9DE' },
  zoomFill: { height: '100%', borderRadius: 3, backgroundColor: Colors.light.primary },
  nudgeLabel: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 11 },
  roundControl: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  controlDisabled: { opacity: 0.35 },
  controlGlyph: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 18, lineHeight: 22 },
  primaryButton: { minHeight: 58, width: '100%', borderRadius: 30, backgroundColor: Colors.light.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 20, marginTop: 2 },
  portraitTabletPrimaryButton: { maxWidth: 520, alignSelf: 'center' },
  primaryButtonText: { color: '#FFFFFF', fontFamily: BoothFonts.bodyMedium, fontSize: 14 },
  buttonArrow: { color: '#FFFFFF', fontFamily: BoothFonts.body, fontSize: 20 },
  demoFootnote: { color: '#777780', fontFamily: BoothFonts.body, fontSize: 10, textAlign: 'center' },
  portraitTabletDemoFootnote: { alignSelf: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(20,20,22,0.48)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  confirmationCard: { width: '100%', maxWidth: 420, borderRadius: 24, backgroundColor: '#FFFFFF', padding: 24, gap: 12 },
  confirmationTitle: { color: Colors.light.text, fontFamily: BoothFonts.display, fontSize: 25, lineHeight: 32 },
  confirmationMessage: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 15, lineHeight: 23, marginBottom: 4 },
  cancelRestartButton: { minHeight: 48, borderRadius: 24, backgroundColor: Colors.light.backgroundElement, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  cancelRestartText: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 14 },
  confirmRestartButton: { minHeight: 48, borderRadius: 24, backgroundColor: Colors.light.primary, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  confirmRestartText: { color: '#FFFFFF', fontFamily: BoothFonts.bodyMedium, fontSize: 14 },
});
