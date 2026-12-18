import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OperatorModal } from '@/components/operator-modal';
import { BoothFonts, Colors } from '@/constants/theme';
import { DEMO_HERO_PHOTO } from '@/data/demo-templates';
import { useGuestSession } from '@/state/guest-session';

const emptySubscribe = () => () => {};

export default function WelcomeScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const layoutReady = Platform.OS !== 'web' || isClient;
  const isWide = layoutReady && width >= 1100;
  const isPortrait = (!layoutReady && Platform.OS === 'web') || (height > width && width <= 1200);
  const isCenteredLandscape = layoutReady && !isWide && width > height && width >= 700;
  const isTabletPortrait = layoutReady && isPortrait && width >= 700;
  const portraitPadding = layoutReady ? Math.max(16, Math.min(width * 0.04, 40)) : 16;
  const portraitRadius = isTabletPortrait ? 32 : 24;
  const portraitTitleSize = layoutReady ? Math.max(32, Math.min(width * 0.06, 56)) : 32;
  const portraitSmallSize = isTabletPortrait ? 14 : 12;
  const portraitDescriptionSize = isTabletPortrait ? 20 : 16;
  const portraitButtonHeight = isTabletPortrait ? 72 : 60;
  const portraitIconSize = isTabletPortrait ? 48 : 36;
  const { clearSession, sessionLayoutId, eventLabel } = useGuestSession();
  const [showOperatorModal, setShowOperatorModal] = useState(false);

  useFocusEffect(useCallback(() => {
    if (sessionLayoutId !== null) clearSession();
  }, [clearSession, sessionLayoutId]));

  const start = () => {
    clearSession();
    router.push('/templates');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.page, isWide && styles.widePage, isCenteredLandscape && styles.centeredLandscapePage, isPortrait && [styles.portraitPage, { padding: portraitPadding }]]}>
          <View style={[styles.header, isPortrait && { minHeight: isTabletPortrait ? 72 : 48 }]}>
            <Pressable
              delayLongPress={2500}
              onLongPress={() => setShowOperatorModal(true)}
              style={styles.brand}>
              <CameraMark size={isPortrait ? (isTabletPortrait ? 64 : 44) : 40} />
              <Text style={[styles.brandName, isPortrait && { fontSize: isTabletPortrait ? 32 : 22 }]}>iLitrato</Text>
            </Pressable>
            <View style={[styles.sampleBadge, isPortrait && { paddingHorizontal: isTabletPortrait ? 16 : 11, paddingVertical: isTabletPortrait ? 10 : 8 }]}>
              <View style={styles.sampleDot} />
              <Text style={[styles.sampleLabel, isPortrait && { fontSize: portraitSmallSize }]}>SAMPLE PREVIEW</Text>
            </View>
          </View>

          <View style={[styles.main, isWide && styles.wideMain, isCenteredLandscape && styles.centeredLandscapeMain, isPortrait && styles.portraitMain]}>
            <View style={[styles.copy, isWide && styles.wideCopy, isCenteredLandscape && styles.centeredLandscapeCopy, isPortrait && styles.portraitCopy]}>
              <Text style={[styles.eyebrow, isPortrait && { fontSize: portraitSmallSize }]}>{eventLabel}</Text>
              <Text style={[styles.title, isWide && styles.wideTitle, isCenteredLandscape && styles.centeredLandscapeTitle, isPortrait && { fontSize: portraitTitleSize, lineHeight: portraitTitleSize * 1.12, textAlign: 'center' }]}>Tap to begin your photo session</Text>
              <Text style={[styles.description, isWide && styles.wideDescription, isCenteredLandscape && styles.centeredLandscapeDescription, isPortrait && { fontSize: portraitDescriptionSize, textAlign: 'center', maxWidth: isTabletPortrait ? 560 : 380 }]}>
                Pick a frame, pose together, and preview a keepsake made for your moment.
              </Text>

              {isPortrait ? (
                <View style={styles.portraitSteps}>
                  <ProcessStep icon="frame" label="Choose a frame" iconSize={portraitIconSize} textSize={portraitSmallSize} />
                  <ProcessStep icon="camera" label="Take your photos" iconSize={portraitIconSize} textSize={portraitSmallSize} />
                  <ProcessStep icon="heart" label="Keep your favorite" iconSize={portraitIconSize} textSize={portraitSmallSize} />
                </View>
              ) : null}

              <Pressable
                accessibilityRole="button"
                onPress={start}
                style={({ pressed }) => [styles.startButton, isCenteredLandscape && styles.centeredLandscapeStartButton, isPortrait && styles.portraitStartButton, isTabletPortrait && styles.tabletPortraitStartButton, isPortrait && { minHeight: portraitButtonHeight }, pressed && styles.pressed]}>
                <Text style={styles.startButtonText}>Start photo session</Text>
                <Text style={styles.buttonArrow}>→</Text>
              </Pressable>

              {!isPortrait ? <Text style={[styles.flowNote, isCenteredLandscape && styles.centeredLandscapeFlowNote]}>Choose a frame · Take your photos · Keep your favorite</Text> : null}
            </View>

            <View style={[styles.artworkStage, isWide && styles.wideArtworkStage, isCenteredLandscape && styles.centeredLandscapeArtworkStage, isPortrait && [styles.portraitArtworkStage, { borderRadius: portraitRadius }]]}>
              <View style={[styles.photoCard, isPortrait && [styles.portraitPhotoCard, { borderRadius: portraitRadius }]]}>
                <View style={[styles.cornerTopLeft, isPortrait && styles.noPortraitCorners]} />
                <View style={[styles.cornerTopRight, isPortrait && styles.noPortraitCorners]} />
                <View style={[styles.cornerBottomLeft, isPortrait && styles.noPortraitCorners]} />
                <View style={[styles.cornerBottomRight, isPortrait && styles.noPortraitCorners]} />
                <Image
                  accessibilityLabel="Sample couple photo in a sunlit garden"
                  source={DEMO_HERO_PHOTO}
                  resizeMode="cover"
                  style={[styles.heroImage, isPortrait && { borderRadius: portraitRadius }]}
                />
              </View>
              <Text style={[styles.stageCaption, isPortrait && { fontSize: portraitSmallSize }]}>SAMPLE COUPLE PHOTO</Text>
            </View>
          </View>

          <Text style={[styles.footer, isPortrait && { fontSize: portraitSmallSize }]}>Made for moments worth remembering</Text>
        </View>
      </ScrollView>
      <OperatorModal visible={showOperatorModal} onClose={() => setShowOperatorModal(false)} />
    </SafeAreaView>
  );
}

function CameraMark({ size = 40 }: { size?: number }) {
  const scale = size / 40;
  return (
    <View style={[styles.brandMark, { width: size, height: size, borderRadius: size / 2 }]}>
      <View style={[styles.cameraTop, { top: 10 * scale, left: 13 * scale, width: 7 * scale, height: 4 * scale }]} />
      <View style={[styles.cameraBody, { width: 20 * scale, height: 15 * scale, borderRadius: 4 * scale }]}>
        <View style={[styles.cameraLens, { width: 7 * scale, height: 7 * scale, borderRadius: 4 * scale }]} />
      </View>
      <View style={[styles.cameraDot, { right: 11 * scale, top: 12 * scale, width: 2 * scale, height: 2 * scale }]} />
    </View>
  );
}

function ProcessStep({ icon, label, iconSize, textSize }: { icon: 'frame' | 'camera' | 'heart'; label: string; iconSize: number; textSize: number }) {
  return (
    <View style={styles.processStep}>
      <View style={[styles.processIcon, { width: iconSize, height: iconSize, borderRadius: iconSize / 2 }]}>
        <StepIcon icon={icon} size={iconSize * 0.48} />
      </View>
      <Text numberOfLines={2} style={[styles.processLabel, { fontSize: textSize }]}>{label}</Text>
    </View>
  );
}

function StepIcon({ icon, size }: { icon: 'frame' | 'camera' | 'heart'; size: number }) {
  const stroke = Colors.light.text;

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      {icon === 'frame' ? (
        <>
          <Rect x={4} y={4} width={16} height={16} rx={2.5} />
          <Rect x={8} y={8} width={8} height={8} rx={1} />
        </>
      ) : null}
      {icon === 'camera' ? (
        <>
          <Path d="M3.5 8h4l1.5-2h6l1.5 2h4A1.5 1.5 0 0 1 22 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18.5v-9A1.5 1.5 0 0 1 3.5 8Z" />
          <Circle cx={12} cy={14} r={3.25} />
        </>
      ) : null}
      {icon === 'heart' ? <Path d="M20.4 8.8c0 5.2-8.4 10-8.4 10s-8.4-4.8-8.4-10A4.7 4.7 0 0 1 12 6.3a4.7 4.7 0 0 1 8.4 2.5Z" /> : null}
    </Svg>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.light.background },
  scrollContent: { flexGrow: 1 },
  page: { flex: 1, width: '100%', maxWidth: 1320, alignSelf: 'center', padding: 24, paddingTop: 14, paddingBottom: 22 },
  widePage: { paddingHorizontal: 48, paddingVertical: 22 },
  centeredLandscapePage: { paddingHorizontal: 36, paddingVertical: 20 },
  portraitPage: { minHeight: '100%', paddingTop: 12, paddingBottom: 12 },
  header: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: Colors.light.border, alignItems: 'center', justifyContent: 'center' },
  cameraBody: { width: 20, height: 15, borderWidth: 1.4, borderColor: Colors.light.primary, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  cameraTop: { position: 'absolute', top: 10, left: 13, width: 7, height: 4, borderTopLeftRadius: 2, borderTopRightRadius: 2, borderWidth: 1.2, borderBottomWidth: 0, borderColor: Colors.light.primary },
  cameraLens: { width: 7, height: 7, borderRadius: 4, borderWidth: 1.2, borderColor: Colors.light.primary },
  cameraDot: { position: 'absolute', right: 11, top: 12, width: 2, height: 2, borderRadius: 1, backgroundColor: Colors.light.primary },
  brandName: { color: Colors.light.text, fontFamily: BoothFonts.display, fontSize: 22 },
  sampleBadge: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 20, backgroundColor: Colors.light.backgroundElement, paddingHorizontal: 11, paddingVertical: 8 },
  sampleDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#8C4A00' },
  sampleLabel: { color: Colors.light.textSecondary, fontFamily: BoothFonts.mono, fontSize: 9, letterSpacing: 0.5 },
  main: { flex: 1, paddingTop: 22, paddingBottom: 24, gap: 26 },
  wideMain: { flexDirection: 'row', alignItems: 'center', gap: 56, paddingVertical: 30 },
  centeredLandscapeMain: { width: '100%', maxWidth: 900, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', flexDirection: 'column-reverse', gap: 24, paddingTop: 28, paddingBottom: 28 },
  portraitMain: { flex: 1, minHeight: 0, flexDirection: 'column-reverse', gap: 10, paddingTop: 10, paddingBottom: 10 },
  copy: { alignItems: 'flex-start' },
  wideCopy: { flex: 1, maxWidth: 540 },
  centeredLandscapeCopy: { width: '100%', maxWidth: 760, alignSelf: 'center', alignItems: 'center' },
  portraitCopy: { width: '100%', maxWidth: 600, alignSelf: 'center', alignItems: 'center' },
  eyebrow: { color: '#75674F', fontFamily: BoothFonts.mono, fontSize: 10, letterSpacing: 1.2, marginBottom: 12 },
  title: { color: Colors.light.text, fontFamily: BoothFonts.display, fontSize: 38, lineHeight: 46 },
  wideTitle: { fontSize: 58, lineHeight: 66, letterSpacing: -0.6 },
  centeredLandscapeTitle: { maxWidth: 760, fontSize: 48, lineHeight: 56, textAlign: 'center' },
  description: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 15, lineHeight: 24, marginTop: 13, maxWidth: 440 },
  wideDescription: { fontSize: 17, lineHeight: 27, marginTop: 18 },
  centeredLandscapeDescription: { maxWidth: 600, textAlign: 'center' },
  portraitSteps: { width: '100%', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginTop: 12, marginBottom: 10 },
  processStep: { flex: 1, alignItems: 'center', gap: 5 },
  processIcon: { backgroundColor: Colors.light.backgroundElement, alignItems: 'center', justifyContent: 'center' },
  processLabel: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, lineHeight: 17, textAlign: 'center', minHeight: 30 },
  startButton: { minHeight: 58, alignSelf: 'stretch', maxWidth: 390, paddingHorizontal: 24, marginTop: 26, borderRadius: 30, backgroundColor: Colors.light.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 13 },
  centeredLandscapeStartButton: { width: '100%', maxWidth: 480, alignSelf: 'center', marginTop: 18 },
  portraitStartButton: { width: '100%', maxWidth: 520, alignSelf: 'center', marginTop: 8 },
  tabletPortraitStartButton: { maxWidth: 480 },
  pressed: { opacity: 0.76, transform: [{ scale: 0.99 }] },
  startButtonText: { color: '#FFFFFF', fontFamily: BoothFonts.bodyMedium, fontSize: 15 },
  buttonArrow: { color: '#FFFFFF', fontFamily: BoothFonts.body, fontSize: 20 },
  flowNote: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 11, lineHeight: 18, marginTop: 16, maxWidth: 420 },
  centeredLandscapeFlowNote: { alignSelf: 'center', textAlign: 'center' },
  artworkStage: { minHeight: 260, borderRadius: 28, backgroundColor: Colors.light.backgroundElement, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: 22 },
  wideArtworkStage: { flex: 1, maxWidth: 600, minHeight: 490 },
  centeredLandscapeArtworkStage: { width: '100%', maxWidth: 860, minHeight: 380, alignSelf: 'center' },
  portraitArtworkStage: { flex: 1, width: '100%', minHeight: 0, alignSelf: 'stretch', padding: 0, borderRadius: 24, backgroundColor: 'transparent', justifyContent: 'flex-start' },
  photoCard: { width: '100%', maxWidth: 500, aspectRatio: 4 / 3, borderRadius: 18, borderWidth: 1, borderColor: '#E1E0DB', backgroundColor: '#FFFFFF', padding: 12 },
  portraitPhotoCard: { flex: 1, width: '100%', maxWidth: undefined, aspectRatio: undefined, borderWidth: 0, padding: 0, backgroundColor: 'transparent' },
  heroImage: { width: '100%', height: '100%', borderRadius: 10 },
  cornerTopLeft: { position: 'absolute', zIndex: 1, top: 8, left: 8, width: 14, height: 14, borderTopWidth: 1, borderLeftWidth: 1, borderColor: '#FFFFFF' },
  cornerTopRight: { position: 'absolute', zIndex: 1, top: 8, right: 8, width: 14, height: 14, borderTopWidth: 1, borderRightWidth: 1, borderColor: '#FFFFFF' },
  cornerBottomLeft: { position: 'absolute', zIndex: 1, bottom: 8, left: 8, width: 14, height: 14, borderBottomWidth: 1, borderLeftWidth: 1, borderColor: '#FFFFFF' },
  cornerBottomRight: { position: 'absolute', zIndex: 1, bottom: 8, right: 8, width: 14, height: 14, borderBottomWidth: 1, borderRightWidth: 1, borderColor: '#FFFFFF' },
  noPortraitCorners: { display: 'none' },
  stageCaption: { color: Colors.light.textSecondary, fontFamily: BoothFonts.mono, fontSize: 9, letterSpacing: 1.1, textAlign: 'center', marginTop: 14 },
  footer: { color: '#85858D', fontFamily: BoothFonts.body, fontSize: 11, textAlign: 'center', paddingTop: 8 },
});
