import { CameraView, useCameraPermissions } from 'expo-camera';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FlowHeader } from '@/components/flow-header';
import { FramePreview } from '@/components/frame-preview';
import { BoothFonts, Colors } from '@/constants/theme';
import { DEMO_PHOTOS } from '@/data/demo-templates';
import { useGuestSession } from '@/state/guest-session';

export default function CameraScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const isWide = width >= 900 && width > height;
  const isPortraitTablet = width >= 700 && height >= width;
  const portraitCameraHeight = Math.min(height * 0.42, width * 0.72, 500);
  const {
    selectedTemplate,
    shotPhotoIndexes,
    capturedPhotoUris,
    activeShot,
    retakeShotIndex,
    capturePhoto,
    captureMockShot,
    requestRetake,
  } = useGuestSession();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [useSamplePreview, setUseSamplePreview] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [showCaptureMessage, setShowCaptureMessage] = useState(false);
  const cameraRef = useRef<CameraView | null>(null);
  const isLiveCamera = Boolean(permission?.granted) && !useSamplePreview;
  const canCapture = isLiveCamera || useSamplePreview;
  const nextEmpty = shotPhotoIndexes.findIndex((photo) => photo === null);
  const activeSlot = retakeShotIndex ?? Math.max(nextEmpty, 0);
  const capturedCount = shotPhotoIndexes.filter((photo) => photo !== null).length;
  const allPhotosCaptured = capturedCount === selectedTemplate.photoCount;
  const previewPhoto = DEMO_PHOTOS[(activeSlot + capturedCount) % DEMO_PHOTOS.length];

  useFocusEffect(useCallback(() => {
    if (shotPhotoIndexes.length !== selectedTemplate.photoCount) router.replace('/templates');
  }, [router, selectedTemplate.photoCount, shotPhotoIndexes.length]));

  const performCapture = useCallback(async () => {
    setCaptureError(null);
    if (isLiveCamera && cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.85 });
        if (photo?.uri) {
          capturePhoto(photo.uri, activeSlot);
          setShowCaptureMessage(true);
          return;
        }
        setCaptureError('Could not save photo. Please try again.');
      } catch {
        setCaptureError('Camera capture failed. Please try again.');
      }
      return;
    }

    captureMockShot(activeSlot);
    setShowCaptureMessage(true);
  }, [activeSlot, captureMockShot, capturePhoto, isLiveCamera]);

  useEffect(() => {
    if (countdown === null) return undefined;

    if (countdown === 0) {
      const timer = setTimeout(() => {
        setCountdown(null);
        void performCapture();
      }, 420);
      return () => clearTimeout(timer);
    }

    const timer = setTimeout(() => setCountdown((value) => (value === null ? null : value - 1)), 850);
    return () => clearTimeout(timer);
  }, [countdown, performCapture]);

  const beginCountdown = () => {
    if (allPhotosCaptured && retakeShotIndex === null) {
      router.push('/review');
      return;
    }
    if (!canCapture) return;
    setCaptureError(null);
    setShowCaptureMessage(false);
    setCountdown(3);
  };

  const toggleFacing = () => setFacing((current) => (current === 'front' ? 'back' : 'front'));

  const retakeLastPhoto = () => {
    requestRetake(activeShot);
    setShowCaptureMessage(false);
  };

  const currentShot = retakeShotIndex !== null
    ? `Retaking photo ${activeSlot + 1}`
    : allPhotosCaptured
      ? 'All photos captured'
      : `Photo ${activeSlot + 1} of ${selectedTemplate.photoCount}`;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.page, isWide && styles.widePage, isPortraitTablet && styles.portraitTabletPage]}>
          <FlowHeader step="STEP 2 OF 4" title="Get ready" onBack={() => router.back()} />

          <View style={[styles.content, isWide && styles.wideContent, isPortraitTablet && styles.portraitTabletContent]}>
            <View style={[styles.cameraStage, isWide && styles.wideCameraStage, isPortraitTablet && [styles.portraitTabletCameraStage, { height: portraitCameraHeight }]]}>
              {isLiveCamera ? (
                <CameraView ref={cameraRef} facing={facing} style={styles.cameraImage} />
              ) : useSamplePreview ? (
                <Image
                  source={previewPhoto}
                  resizeMode="cover"
                  accessibilityLabel="Sample photo shown in a simulated camera preview"
                  style={styles.cameraImage}
                />
              ) : (
                <View style={styles.permissionStage}>
                  <Text style={styles.permissionTitle}>
                    {!permission ? 'Checking camera access…' : 'Camera access needed'}
                  </Text>
                  <Text style={styles.permissionDescription}>
                    {!permission
                      ? 'Preparing the booth camera.'
                      : 'Allow camera access to take live booth photos, or continue with the sample preview.'}
                  </Text>
                  {permission && !permission.granted ? (
                    <View style={styles.permissionActions}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={requestPermission}
                        style={({ pressed }) => [styles.permissionButton, pressed && styles.pressed]}>
                        <Text style={styles.permissionButtonText}>Allow camera</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setUseSamplePreview(true)}
                        style={({ pressed }) => [styles.permissionSecondaryButton, pressed && styles.pressed]}>
                        <Text style={styles.permissionSecondaryText}>Use sample preview</Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              )}
              <View pointerEvents="none" style={styles.cameraShade} />
              <View style={styles.topStageBar}>
                <View style={styles.demoPill}>
                  <View style={[styles.demoDot, isLiveCamera && styles.liveDot]} />
                  <Text style={styles.demoPillText}>{isLiveCamera ? 'LIVE CAMERA' : 'SAMPLE CAMERA PREVIEW'}</Text>
                </View>
                {isLiveCamera ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Switch to ${facing === 'front' ? 'back' : 'front'} camera`}
                    onPress={toggleFacing}
                    style={({ pressed }) => [styles.flipButton, pressed && styles.pressed]}>
                    <Text style={styles.flipButtonText}>↻ Flip</Text>
                  </Pressable>
                ) : null}
              </View>
              <View pointerEvents="none" style={styles.viewfinder}>
                <View style={[styles.corner, styles.topLeft]} />
                <View style={[styles.corner, styles.topRight]} />
                <View style={[styles.corner, styles.bottomLeft]} />
                <View style={[styles.corner, styles.bottomRight]} />
              </View>
              <View style={styles.stageFooter}>
                <Text style={styles.shotLabel}>{currentShot}</Text>
                <Text style={styles.shotCount}>{capturedCount} of {selectedTemplate.photoCount} captured</Text>
              </View>
              {countdown !== null ? (
                <View style={styles.countdownOverlay}>
                  <Text style={styles.countdownLabel}>GET READY</Text>
                  <Text accessibilityLiveRegion="polite" style={styles.countdownNumber}>
                    {countdown === 0 ? 'SMILE' : countdown}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={[styles.controls, isWide && styles.wideControls, isPortraitTablet && styles.portraitTabletControls]}>
              <Text style={[styles.title, isPortraitTablet && styles.portraitTabletTitle]}>{retakeShotIndex !== null ? 'Let’s try that once again.' : 'Find your pose.'}</Text>
              <Text style={[styles.description, isPortraitTablet && styles.portraitTabletDescription]}>
                {countdown !== null
                  ? 'Hold your pose — capturing on smile.'
                  : isLiveCamera
                    ? 'Stand together in the frame and tap Take photo when ready.'
                    : 'Stand together in the frame. Grant camera access or use sample preview.'}
              </Text>

              {captureError ? (
                <View style={styles.errorRow}>
                  <Text style={styles.errorText}>{captureError}</Text>
                </View>
              ) : null}

              {showCaptureMessage && retakeShotIndex === null ? (
                <View style={[styles.captureMessageRow, isPortraitTablet && styles.portraitTabletCaptureMessage]}>
                  <Text style={styles.captureMessageText}>
                    {allPhotosCaptured ? 'All photos are ready to review.' : `Photo ${activeShot + 1} saved.`}
                  </Text>
                  {shotPhotoIndexes[activeShot] !== null ? (
                    <Pressable accessibilityRole="button" onPress={retakeLastPhoto} style={({ pressed }) => [styles.retakeLastButton, pressed && styles.pressed]}>
                      <Text style={styles.retakeLastText}>Retake last</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              <View style={[styles.captureStripProgress, isPortraitTablet && styles.portraitTabletCaptureStripProgress]}>
                <FramePreview template={selectedTemplate} photoIndexes={shotPhotoIndexes} photoUris={capturedPhotoUris} progress neutral />
                <View style={styles.captureStripCopy}>
                  <Text style={styles.captureStripTitle}>Your selected layout</Text>
                  <Text style={styles.progressText}>{capturedCount} of {selectedTemplate.photoCount} photos saved</Text>
                  <Text style={styles.captureStripHint}>Each capture fills its matching space.</Text>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                disabled={countdown !== null || (!canCapture && !(allPhotosCaptured && retakeShotIndex === null))}
                onPress={beginCountdown}
                style={({ pressed }) => [styles.primaryButton, isPortraitTablet && styles.portraitTabletPrimaryButton, pressed && styles.pressed, (countdown !== null || (!canCapture && !(allPhotosCaptured && retakeShotIndex === null))) && styles.disabledButton]}>
                <Text style={styles.primaryButtonText}>
                  {allPhotosCaptured && retakeShotIndex === null ? 'Review strip' : retakeShotIndex !== null ? 'Retake photo' : 'Take photo'}
                </Text>
                <Text style={styles.buttonArrow}>{allPhotosCaptured && retakeShotIndex === null ? '→' : '◉'}</Text>
              </Pressable>

              <Text style={[styles.demoFootnote, isPortraitTablet && styles.portraitTabletFootnote]}>
                {isLiveCamera ? 'Photos stay in this session only until you finish.' : 'Sample preview mode · grant camera access for live capture.'}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.light.background },
  scrollContent: { flexGrow: 1 },
  page: { flex: 1, width: '100%', maxWidth: 1320, alignSelf: 'center', padding: 24, gap: 18 },
  widePage: { paddingHorizontal: 40, paddingVertical: 22 },
  portraitTabletPage: { paddingHorizontal: 36, gap: 14 },
  content: { flex: 1, gap: 20 },
  wideContent: { flexDirection: 'row', alignItems: 'stretch', gap: 34 },
  portraitTabletContent: { width: '100%', maxWidth: 900, alignSelf: 'center', gap: 16 },
  cameraStage: {
    aspectRatio: 4 / 3,
    maxHeight: 600,
    width: '100%',
    alignSelf: 'center',
    overflow: 'hidden',
    borderRadius: 28,
    backgroundColor: '#DEDCD4',
    justifyContent: 'center',
  },
  wideCameraStage: { flex: 1.4, height: '100%', minHeight: 520, maxHeight: undefined, aspectRatio: undefined },
  portraitTabletCameraStage: { minHeight: 280, maxHeight: undefined, aspectRatio: undefined, alignSelf: 'center' },
  cameraImage: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  cameraShade: { ...StyleSheet.absoluteFill, backgroundColor: '#171717', opacity: 0.12 },
  topStageBar: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  demoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  demoDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#8C4A00' },
  liveDot: { backgroundColor: '#1E7E34' },
  demoPillText: { color: '#504A3F', fontFamily: BoothFonts.mono, fontSize: 9, letterSpacing: 0.5 },
  flipButton: {
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 12,
  },
  flipButtonText: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 12 },
  permissionStage: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
    backgroundColor: '#F3F1EA',
  },
  permissionTitle: { color: Colors.light.text, fontFamily: BoothFonts.display, fontSize: 22, textAlign: 'center' },
  permissionDescription: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 13, lineHeight: 20, textAlign: 'center', maxWidth: 340 },
  permissionActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 4 },
  permissionButton: { minHeight: 44, justifyContent: 'center', borderRadius: 22, backgroundColor: Colors.light.primary, paddingHorizontal: 18 },
  permissionButtonText: { color: '#FFFFFF', fontFamily: BoothFonts.bodyMedium, fontSize: 13 },
  permissionSecondaryButton: { minHeight: 44, justifyContent: 'center', borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.light.border, paddingHorizontal: 16 },
  permissionSecondaryText: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 13 },
  errorRow: { width: '100%', borderRadius: 12, backgroundColor: '#FDECEC', paddingHorizontal: 14, paddingVertical: 10 },
  errorText: { color: '#8A1C1C', fontFamily: BoothFonts.bodyMedium, fontSize: 12 },
  viewfinder: { position: 'absolute', top: 50, right: 30, bottom: 50, left: 30 },
  corner: { position: 'absolute', width: 30, height: 30, borderColor: '#FFFFFF' },
  topLeft: { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2 },
  topRight: { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2 },
  stageFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    minHeight: 56,
    backgroundColor: 'rgba(20,20,22,0.65)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  shotLabel: { color: '#FFFFFF', fontFamily: BoothFonts.bodyMedium, fontSize: 13 },
  shotCount: { color: '#F3F3F3', fontFamily: BoothFonts.mono, fontSize: 10 },
  countdownOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20,20,22,0.24)',
  },
  countdownLabel: { color: '#FFFFFF', fontFamily: BoothFonts.mono, fontSize: 12, letterSpacing: 2 },
  countdownNumber: { color: '#FFFFFF', fontFamily: BoothFonts.mono, fontSize: 86, lineHeight: 100, fontWeight: '700' },
  controls: { alignItems: 'flex-start', gap: 12 },
  wideControls: { flex: 0.9, justifyContent: 'center', paddingVertical: 24 },
  portraitTabletControls: { width: '100%', maxWidth: 760, alignSelf: 'center', gap: 10 },
  portraitTabletTitle: { width: '100%', textAlign: 'center' },
  portraitTabletDescription: { width: '100%', textAlign: 'center' },
  portraitTabletCaptureMessage: { alignSelf: 'center' },
  portraitTabletCaptureStripProgress: { alignSelf: 'center' },
  portraitTabletShotProgress: { alignSelf: 'center' },
  title: { color: Colors.light.text, fontFamily: BoothFonts.display, fontSize: 32, lineHeight: 40 },
  description: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 14, lineHeight: 22, maxWidth: 480 },
  captureMessageRow: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderRadius: 12, backgroundColor: '#E7F5EC', paddingHorizontal: 14, paddingVertical: 8 },
  captureMessageText: { flex: 1, color: '#0E381C', fontFamily: BoothFonts.bodyMedium, fontSize: 12, lineHeight: 18 },
  retakeLastButton: { minHeight: 44, justifyContent: 'center', borderRadius: 22, backgroundColor: '#FFFFFF', paddingHorizontal: 12 },
  retakeLastText: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 12 },
  captureStripProgress: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 16, backgroundColor: Colors.light.backgroundElement, padding: 12 },
  captureStripCopy: { flex: 1, gap: 4 },
  captureStripTitle: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 13 },
  progressText: { color: Colors.light.textSecondary, fontFamily: BoothFonts.mono, fontSize: 12 },
  captureStripHint: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 12, lineHeight: 18 },
  primaryButton: {
    minHeight: 60,
    width: '100%',
    maxWidth: 480,
    borderRadius: 32,
    backgroundColor: Colors.light.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 13,
    paddingHorizontal: 22,
    marginTop: 3,
  },
  portraitTabletPrimaryButton: { alignSelf: 'center' },
  pressed: { opacity: 0.76 },
  disabledButton: { opacity: 0.55 },
  primaryButtonText: { color: '#FFFFFF', fontFamily: BoothFonts.bodyMedium, fontSize: 15 },
  buttonArrow: { color: '#FFFFFF', fontFamily: BoothFonts.body, fontSize: 20 },
  demoFootnote: { color: '#777780', fontFamily: BoothFonts.body, fontSize: 11, lineHeight: 17, marginTop: 2 },
  portraitTabletFootnote: { textAlign: 'center' },
});
