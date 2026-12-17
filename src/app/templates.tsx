import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FlowHeader } from '@/components/flow-header';
import { FramePreview } from '@/components/frame-preview';
import { BoothFonts, Colors } from '@/constants/theme';
import { DEMO_LAYOUTS, getDefaultFrame, type DemoLayoutId } from '@/data/demo-templates';
import { useGuestSession } from '@/state/guest-session';

export default function TemplatesScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const isWide = width >= 900 && width > height;
  const isPortraitTablet = width >= 700 && height >= width;
  const { selectedLayoutId, sessionLayoutId, shotPhotoIndexes, selectLayout, startSession } = useGuestSession();
  const [pendingLayoutId, setPendingLayoutId] = useState<DemoLayoutId | null>(null);
  const selectedLayout = DEMO_LAYOUTS.find((layout) => layout.id === selectedLayoutId) ?? DEMO_LAYOUTS[0];
  const selectedTemplate = getDefaultFrame(selectedLayout.id);

  const beginCapture = () => {
    const hasCapturedPhotos = shotPhotoIndexes.some((photo) => photo !== null);
    if (hasCapturedPhotos && sessionLayoutId === selectedLayoutId) {
      const allPhotosCaptured = shotPhotoIndexes.length === selectedLayout.photoCount && shotPhotoIndexes.every((photo) => photo !== null);
      router.push(allPhotosCaptured ? '/review' : '/camera');
      return;
    }
    startSession(selectedLayoutId);
    router.push('/camera');
  };

  const chooseLayout = (layoutId: DemoLayoutId) => {
    const hasCapturedPhotos = shotPhotoIndexes.some((photo) => photo !== null);
    if (hasCapturedPhotos && sessionLayoutId !== null && layoutId !== sessionLayoutId) {
      setPendingLayoutId(layoutId);
      return;
    }
    selectLayout(layoutId);
  };

  const confirmLayoutRestart = () => {
    if (pendingLayoutId === null) return;
    startSession(pendingLayoutId);
    setPendingLayoutId(null);
  };

  const hasActiveLayoutPhotos = sessionLayoutId === selectedLayoutId && shotPhotoIndexes.some((photo) => photo !== null);
  const isCaptureComplete = shotPhotoIndexes.length === selectedLayout.photoCount && shotPhotoIndexes.every((photo) => photo !== null);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.page, isWide && styles.widePage, isPortraitTablet && styles.portraitTabletPage]}>
          <FlowHeader step="STEP 1 OF 4" title="Pick your layout" onBack={() => router.replace('/')} />

          <View style={[styles.content, isWide && styles.wideContent, isPortraitTablet && styles.portraitTabletContent]}>
            <View style={[styles.listPane, isWide && styles.wideListPane, isPortraitTablet && styles.portraitTabletListPane]}>
              <View style={[styles.intro, isPortraitTablet && styles.portraitTabletIntro]}>
                <Text style={[styles.description, isPortraitTablet && styles.portraitTabletDescription]}>
                  Choose the number and arrangement of photos. Frame designs come after capture.
                </Text>
                <Text style={styles.sampleBadge}>SAMPLE LAYOUTS</Text>
              </View>

              <View style={[styles.templateList, isWide && styles.wideTemplateList, isPortraitTablet && styles.portraitTabletTemplateList]}>
                {DEMO_LAYOUTS.map((layout) => {
                  const layoutPreview = getDefaultFrame(layout.id);
                  const selected = layout.id === selectedLayoutId;
                  return (
                    <Pressable
                      key={layout.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${layout.name}, ${layout.detail}`}
                      accessibilityState={{ selected }}
                      onPress={() => chooseLayout(layout.id)}
                      style={({ pressed }) => [
                        styles.templateCard,
                        isWide && styles.wideTemplateCard,
                        selected && styles.selectedCard,
                        pressed && styles.pressed,
                      ]}>
                      <FramePreview
                        template={layoutPreview}
                        photoIndexes={Array.from({ length: layout.photoCount }, () => null)}
                        neutral
                        small
                      />
                      <View style={styles.templateCopy}>
                        <Text style={styles.templateName}>{layout.name}</Text>
                        <Text style={styles.templateDetail}>{layout.detail}</Text>
                      </View>
                      <View style={[styles.selectionMark, selected && styles.selectedMark]}>
                        {selected ? <View style={styles.selectionDot} /> : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={[styles.previewPanel, isWide && styles.widePreviewPanel, isPortraitTablet && styles.portraitTabletPreviewPanel]}>
              <View style={styles.previewHeading}>
                <View style={styles.previewCopy}>
                  <Text style={styles.previewTitle}>{selectedLayout.name}</Text>
                  <Text style={styles.previewDetail}>{selectedLayout.detail}</Text>
                </View>
                <Text style={styles.previewBadge}>LAYOUT</Text>
              </View>

              <View style={styles.previewStage}>
                <FramePreview
                  template={selectedTemplate}
                  photoIndexes={Array.from({ length: selectedLayout.photoCount }, () => null)}
                  neutral
                />
              </View>

              <View style={styles.previewNote}>
                <View style={styles.noteDot} />
                <Text style={styles.noteText}>Choose the strip layout first. Frame designs come next.</Text>
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={beginCapture}
                style={({ pressed }) => [styles.primaryButton, isPortraitTablet && styles.portraitTabletPrimaryButton, pressed && styles.pressed]}>
                <Text style={styles.primaryButtonText}>{hasActiveLayoutPhotos ? isCaptureComplete ? 'Review your strip' : 'Continue photo session' : 'Use this layout'}</Text>
                <Text style={styles.buttonArrow}>→</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>

      <Modal transparent visible={pendingLayoutId !== null} animationType="fade" onRequestClose={() => setPendingLayoutId(null)}>
        <View style={styles.modalBackdrop}>
          <View accessibilityRole="alert" style={styles.confirmationCard}>
            <Text style={styles.confirmationTitle}>Change strip layout?</Text>
            <Text style={styles.confirmationMessage}>Changing the layout clears all photos from this session. You’ll need to take them again.</Text>
            <Pressable accessibilityRole="button" onPress={() => setPendingLayoutId(null)} style={({ pressed }) => [styles.cancelRestartButton, pressed && styles.pressed]}>
              <Text style={styles.cancelRestartText}>Keep my photos</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={confirmLayoutRestart} style={({ pressed }) => [styles.confirmRestartButton, pressed && styles.pressed]}>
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
  page: { flex: 1, width: '100%', maxWidth: 1320, alignSelf: 'center', padding: 24, gap: 22 },
  widePage: { paddingHorizontal: 40, paddingVertical: 22 },
  portraitTabletPage: { paddingHorizontal: 36 },
  content: { flex: 1, gap: 24 },
  wideContent: { flexDirection: 'row', alignItems: 'stretch', gap: 32 },
  portraitTabletContent: { width: '100%', maxWidth: 900, alignSelf: 'center', gap: 20 },
  listPane: { gap: 16 },
  wideListPane: { flex: 1.15 },
  portraitTabletListPane: { width: '100%', maxWidth: 700, alignSelf: 'center' },
  intro: { gap: 10 },
  portraitTabletIntro: { alignItems: 'center' },
  description: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 14, lineHeight: 22 },
  portraitTabletDescription: { maxWidth: 600, textAlign: 'center' },
  sampleBadge: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    borderRadius: 14,
    backgroundColor: '#F2EFE8',
    color: '#75674F',
    fontFamily: BoothFonts.mono,
    fontSize: 12,
    letterSpacing: 0.7,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  templateList: { gap: 10 },
  portraitTabletTemplateList: { width: '100%', maxWidth: 700, alignSelf: 'center' },
  wideTemplateList: { flexDirection: 'row', flexWrap: 'wrap' },
  templateCard: {
    minHeight: 94,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: '#FFFFFF',
    padding: 12,
  },
  wideTemplateCard: { flexBasis: '48%', flexGrow: 1, minHeight: 130 },
  selectedCard: { borderWidth: 2, borderColor: Colors.light.primary },
  pressed: { opacity: 0.74 },
  templateCopy: { flex: 1, gap: 5 },
  templateName: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 14 },
  templateDetail: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 11 },
  selectionMark: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#B8B8C0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedMark: { borderColor: Colors.light.primary },
  selectionDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.light.primary },
  previewPanel: {
    minHeight: 420,
    borderRadius: 24,
    backgroundColor: Colors.light.backgroundElement,
    padding: 18,
    alignItems: 'center',
    gap: 14,
  },
  widePreviewPanel: { flex: 0.85, minHeight: 570, padding: 24 },
  portraitTabletPreviewPanel: { width: '100%', maxWidth: 700, minHeight: 380, alignSelf: 'center' },
  previewHeading: { width: '100%', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  previewCopy: { flex: 1 },
  previewTitle: { color: Colors.light.text, fontFamily: BoothFonts.display, fontSize: 22 },
  previewDetail: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 12, marginTop: 4 },
  previewBadge: {
    overflow: 'hidden',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    color: '#75674F',
    fontFamily: BoothFonts.mono,
    fontSize: 9,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  previewStage: { flex: 1, minHeight: 260, width: '100%', alignItems: 'center', justifyContent: 'center' },
  previewNote: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  noteDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#75674F' },
  noteText: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 12 },
  primaryButton: {
    minHeight: 58,
    width: '100%',
    borderRadius: 30,
    backgroundColor: Colors.light.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 22,
  },
  portraitTabletPrimaryButton: { maxWidth: 480, alignSelf: 'center' },
  primaryButtonText: { color: '#FFFFFF', fontFamily: BoothFonts.bodyMedium, fontSize: 15 },
  buttonArrow: { color: '#FFFFFF', fontFamily: BoothFonts.body, fontSize: 20 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(20,20,22,0.48)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  confirmationCard: { width: '100%', maxWidth: 420, borderRadius: 24, backgroundColor: '#FFFFFF', padding: 24, gap: 12 },
  confirmationTitle: { color: Colors.light.text, fontFamily: BoothFonts.display, fontSize: 25, lineHeight: 32 },
  confirmationMessage: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 15, lineHeight: 23, marginBottom: 4 },
  cancelRestartButton: { minHeight: 48, borderRadius: 24, backgroundColor: Colors.light.backgroundElement, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  cancelRestartText: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 14 },
  confirmRestartButton: { minHeight: 48, borderRadius: 24, backgroundColor: '#9B3A32', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  confirmRestartText: { color: '#FFFFFF', fontFamily: BoothFonts.bodyMedium, fontSize: 14 },
});
