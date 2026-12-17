import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FlowHeader } from '@/components/flow-header';
import { FramePreview } from '@/components/frame-preview';
import { BoothFonts, Colors } from '@/constants/theme';
import { DEMO_PHOTOS, getDemoFramesForLayout } from '@/data/demo-templates';
import { useGuestSession } from '@/state/guest-session';

export default function ReviewScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const isWide = width >= 900 && width > height;
  const isPortraitTablet = width >= 700 && height >= width;
  const [showLayoutWarning, setShowLayoutWarning] = useState(false);
  const {
    selectedLayoutId,
    selectedTemplate,
    shotPhotoIndexes,
    activeShot,
    setActiveShot,
    requestRetake,
    selectFrame,
    startSession,
    adjustments,
    adjustShot,
    nudgeShot,
    resetAdjustment,
  } = useGuestSession();
  const compatibleFrames = getDemoFramesForLayout(selectedLayoutId);
  const currentAdjustment = adjustments[activeShot] ?? { zoom: 1, x: 0, y: 0 };

  useEffect(() => {
    if (shotPhotoIndexes.length !== selectedTemplate.photoCount) {
      router.replace('/templates');
    } else if (shotPhotoIndexes.includes(null)) {
      router.replace('/camera');
    }
  }, [router, selectedTemplate.photoCount, shotPhotoIndexes]);

  const zoomDown = () => adjustShot(activeShot, { zoom: Math.max(1, Math.round((currentAdjustment.zoom - 0.1) * 10) / 10) });
  const zoomUp = () => adjustShot(activeShot, { zoom: Math.min(1.5, Math.round((currentAdjustment.zoom + 0.1) * 10) / 10) });

  const retake = () => {
    requestRetake(activeShot);
    router.push('/camera');
  };

  const restartWithNewLayout = () => {
    startSession(selectedLayoutId);
    setShowLayoutWarning(false);
    router.replace('/templates');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.page, isWide && styles.widePage, isPortraitTablet && styles.portraitTabletPage]}>
          <FlowHeader step="STEP 3 OF 4" title="Review & adjust" onBack={() => router.back()} />

          <View style={[styles.content, isWide && styles.wideContent, isPortraitTablet && styles.portraitTabletContent]}>
            <View style={[styles.compositionPane, isWide && styles.wideCompositionPane, isPortraitTablet && styles.portraitTabletCompositionPane]}>
              <View style={styles.previewBadge}><Text style={styles.previewBadgeText}>SAMPLE PREVIEW</Text></View>
              <View style={styles.compositionStage}>
                <FramePreview
                  template={selectedTemplate}
                  photoIndexes={shotPhotoIndexes}
                  activeSlot={activeShot}
                  adjustments={adjustments}
                  onSelectSlot={setActiveShot}
                />
              </View>
              <Text style={styles.lockedNote}>Frame artwork stays in place · tap a photo slot to select it</Text>
            </View>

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
                        <FramePreview template={frame} photoIndexes={shotPhotoIndexes} small />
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

              <Text style={[styles.sectionTitle, isPortraitTablet && styles.portraitTabletSectionTitle]}>Captured shots</Text>
              <Text style={[styles.sectionDescription, isPortraitTablet && styles.portraitTabletSectionDescription]}>Choose a photo to adjust or retake.</Text>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.shotList, isPortraitTablet && styles.portraitTabletShotList]}>
                {shotPhotoIndexes.map((photoIndex, index) => (
                  <Pressable
                    key={index}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit photo ${index + 1}`}
                    accessibilityState={{ selected: activeShot === index }}
                    onPress={() => setActiveShot(index)}
                    style={({ pressed }) => [styles.shotCard, activeShot === index && styles.activeShotCard, pressed && styles.pressed]}>
                    <View style={styles.shotThumbnail}>
                      {photoIndex === null ? (
                        <View style={styles.emptyThumbnail}><Text style={styles.emptyThumbnailText}>—</Text></View>
                      ) : (
                        <View style={styles.thumbnailCrop}>
                          <Image
                            source={DEMO_PHOTOS[photoIndex % DEMO_PHOTOS.length]}
                            resizeMode="cover"
                            style={[
                              styles.thumbnailImage,
                              {
                                transform: [
                                  { scale: adjustments[index]?.zoom ?? 1 },
                                  { translateX: adjustments[index]?.x ?? 0 },
                                  { translateY: adjustments[index]?.y ?? 0 },
                                ],
                              },
                            ]}
                          />
                        </View>
                      )}
                    </View>
                    <View style={styles.shotCopy}>
                      <Text style={styles.shotName}>Photo {index + 1}</Text>
                      <Text style={styles.shotSubtext}>{photoIndex === null ? 'Sample slot' : 'Sample photo'}</Text>
                    </View>
                    {activeShot === index ? <View style={styles.selectedCheck}><Text style={styles.checkText}>✓</Text></View> : null}
                  </Pressable>
                ))}
              </ScrollView>

              <Pressable
                accessibilityRole="button"
                onPress={retake}
                style={({ pressed }) => [styles.secondaryButton, isPortraitTablet && styles.portraitTabletSecondaryButton, pressed && styles.pressed]}>
                <Text style={styles.secondaryButtonText}>↻  Retake photo {activeShot + 1}</Text>
              </Pressable>

              <View style={styles.adjustCard}>
                <View style={styles.adjustHeader}>
                  <View>
                    <Text style={styles.adjustTitle}>Adjust placement</Text>
                    <Text style={styles.zoomValue}>{Math.round(currentAdjustment.zoom * 100)}% zoom</Text>
                  </View>
                  <Pressable accessibilityRole="button" onPress={() => resetAdjustment(activeShot)} style={styles.resetButton}>
                    <Text style={styles.resetText}>Reset</Text>
                  </Pressable>
                </View>

                <View style={styles.zoomControls}>
                  <Pressable accessibilityRole="button" accessibilityLabel="Zoom out" onPress={zoomDown} style={styles.roundControl}>
                    <Text style={styles.controlGlyph}>−</Text>
                  </Pressable>
                  <View style={styles.zoomTrack}><View style={[styles.zoomFill, { width: `${((currentAdjustment.zoom - 1) / 0.5) * 100}%` }]} /></View>
                  <Pressable accessibilityRole="button" accessibilityLabel="Zoom in" onPress={zoomUp} style={styles.roundControl}>
                    <Text style={styles.controlGlyph}>+</Text>
                  </Pressable>
                </View>
                <Text style={styles.nudgeLabel}>Nudge photo position</Text>
                <View style={styles.nudgePad}>
                  <View style={styles.nudgeRow}>
                    <View style={styles.nudgeSpacer} />
                    <NudgeButton label="Move photo up" glyph="↑" onPress={() => nudgeShot(activeShot, 0, -6)} />
                    <View style={styles.nudgeSpacer} />
                  </View>
                  <View style={styles.nudgeRow}>
                    <NudgeButton label="Move photo left" glyph="←" onPress={() => nudgeShot(activeShot, -6, 0)} />
                    <View style={styles.nudgeCenter} />
                    <NudgeButton label="Move photo right" glyph="→" onPress={() => nudgeShot(activeShot, 6, 0)} />
                  </View>
                  <View style={styles.nudgeRow}>
                    <View style={styles.nudgeSpacer} />
                    <NudgeButton label="Move photo down" glyph="↓" onPress={() => nudgeShot(activeShot, 0, 6)} />
                    <View style={styles.nudgeSpacer} />
                  </View>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/delivery')}
                style={({ pressed }) => [styles.primaryButton, isPortraitTablet && styles.portraitTabletPrimaryButton, pressed && styles.pressed]}>
                <Text style={styles.primaryButtonText}>Preview your keepsake</Text>
                <Text style={styles.buttonArrow}>→</Text>
              </Pressable>
              <Text style={[styles.demoFootnote, isPortraitTablet && styles.portraitTabletDemoFootnote]}>Adjustments are temporary demo values.</Text>
            </View>
          </View>
        </View>
      </ScrollView>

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

function NudgeButton({ label, glyph, onPress }: { label: string; glyph: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.roundControl, pressed && styles.pressed]}>
      <Text style={styles.controlGlyph}>{glyph}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.light.background },
  scrollContent: { flexGrow: 1 },
  page: { flex: 1, width: '100%', maxWidth: 1320, alignSelf: 'center', padding: 24, gap: 18 },
  widePage: { paddingHorizontal: 40, paddingVertical: 22 },
  portraitTabletPage: { paddingHorizontal: 36 },
  content: { flex: 1, gap: 20 },
  wideContent: { flexDirection: 'row', alignItems: 'stretch', gap: 32 },
  portraitTabletContent: { width: '100%', maxWidth: 900, alignSelf: 'center', gap: 18 },
  compositionPane: { minHeight: 350, borderRadius: 24, backgroundColor: Colors.light.backgroundElement, padding: 18, alignItems: 'center' },
  wideCompositionPane: { flex: 1.1, minHeight: 610 },
  portraitTabletCompositionPane: { width: '100%', maxWidth: 820, alignSelf: 'center' },
  previewBadge: { alignSelf: 'flex-start', borderRadius: 14, backgroundColor: '#FFFFFF', paddingHorizontal: 10, paddingVertical: 7 },
  previewBadgeText: { color: '#75674F', fontFamily: BoothFonts.mono, fontSize: 9, letterSpacing: 0.5 },
  compositionStage: { flex: 1, width: '100%', minHeight: 255, alignItems: 'center', justifyContent: 'center', paddingVertical: 14 },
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
  shotList: { flexDirection: 'row', gap: 9, marginVertical: 2 },
  portraitTabletShotList: { flexGrow: 1, justifyContent: 'center' },
  shotCard: { width: 132, minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: '#FFFFFF', padding: 7 },
  activeShotCard: { borderWidth: 2, borderColor: Colors.light.primary },
  pressed: { opacity: 0.72 },
  shotThumbnail: { width: 48, height: 56, overflow: 'hidden', borderRadius: 7, backgroundColor: '#F1F1F3' },
  thumbnailCrop: { ...StyleSheet.absoluteFill },
  thumbnailImage: { width: '100%', height: '100%' },
  emptyThumbnail: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyThumbnailText: { color: '#777780', fontFamily: BoothFonts.body, fontSize: 20 },
  shotCopy: { flex: 1 },
  shotName: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 11 },
  shotSubtext: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 9, marginTop: 3 },
  selectedCheck: { width: 16, height: 16, borderRadius: 8, backgroundColor: Colors.light.primary, alignItems: 'center', justifyContent: 'center' },
  checkText: { color: '#FFFFFF', fontFamily: BoothFonts.bodyMedium, fontSize: 10 },
  secondaryButton: { minHeight: 46, alignSelf: 'flex-start', justifyContent: 'center', borderRadius: 23, backgroundColor: '#F1F1F3', paddingHorizontal: 16 },
  portraitTabletSecondaryButton: { alignSelf: 'center' },
  secondaryButtonText: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 12 },
  adjustCard: { borderRadius: 18, backgroundColor: Colors.light.backgroundElement, padding: 15, gap: 13 },
  adjustHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  adjustTitle: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 14 },
  zoomValue: { color: Colors.light.textSecondary, fontFamily: BoothFonts.mono, fontSize: 10, marginTop: 4 },
  resetButton: { minHeight: 36, justifyContent: 'center', borderRadius: 18, backgroundColor: '#FFFFFF', paddingHorizontal: 13 },
  resetText: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 11 },
  zoomControls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  zoomTrack: { flex: 1, height: 5, overflow: 'hidden', borderRadius: 3, backgroundColor: '#D9D9DE' },
  zoomFill: { height: '100%', borderRadius: 3, backgroundColor: Colors.light.primary },
  nudgeLabel: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 11 },
  nudgePad: { alignSelf: 'center', gap: 5 },
  nudgeRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  nudgeSpacer: { width: 40, height: 40 },
  nudgeCenter: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E4E4EA' },
  roundControl: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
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
