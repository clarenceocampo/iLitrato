import { useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { captureRef } from 'react-native-view-shot';

import { FlowHeader } from '@/components/flow-header';
import { FramePreview } from '@/components/frame-preview';
import { BoothFonts, Colors } from '@/constants/theme';
import { uploadKeepsakeToSupabase } from '@/lib/delivery';
import { printKeepsake } from '@/lib/print';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useGuestSession, type DemoStatus } from '@/state/guest-session';

type DeliveryStage = 'preview' | 'status';

export default function DeliveryScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const isWide = width >= 900 && width > height;
  const isPortraitTablet = width >= 700 && height >= width;
  const [stage, setStage] = useState<DeliveryStage>('preview');
  const [isComposing, setIsComposing] = useState(false);
  const isFinishingRef = useRef(false);
  const frameCaptureRef = useRef<ComponentRef<typeof View> | null>(null);
  const {
    selectedTemplate,
    shotPhotoIndexes,
    capturedPhotoUris,
    adjustments,
    printStatus,
    uploadStatus,
    composedImageUri,
    downloadUrl,
    deliveryError,
    autoPrintEnabled,
    startDemoDelivery,
    setComposedImageUri,
    setPrintReady,
    setPrintFailed,
    setUploadPending,
    setUploadReady,
    setUploadFailed,
  } = useGuestSession();

  useFocusEffect(useCallback(() => {
    if (isFinishingRef.current) return;

    if (shotPhotoIndexes.length !== selectedTemplate.photoCount) {
      router.replace('/templates');
    } else if (shotPhotoIndexes.includes(null)) {
      router.replace('/camera');
    }
  }, [router, selectedTemplate.photoCount, shotPhotoIndexes]));

  const runUpload = async (imageUri: string) => {
    setUploadPending();
    try {
      const result = await uploadKeepsakeToSupabase({
        imageUri,
        layout: selectedTemplate.layout,
      });
      setUploadReady(result.downloadUrl);
    } catch (error) {
      setUploadFailed(
        error instanceof Error ? error.message : 'Upload failed. Please try again.'
      );
    }
  };

  const runPrint = async (imageUri: string) => {
    try {
      const result = await printKeepsake(imageUri, selectedTemplate.layout);
      if (result.printed) {
        setPrintReady();
      } else {
        setPrintFailed(result.reason ?? 'Printer not connected on this device.');
      }
    } catch (error) {
      setPrintFailed(error instanceof Error ? error.message : 'Print failed. Please try again.');
    }
  };

  const confirmPreview = async () => {
    if (isComposing) return;
    setIsComposing(true);
    startDemoDelivery();

    let capturedUri: string | null = composedImageUri;
    let captureErrorMessage: string | null = null;
    try {
      if (frameCaptureRef.current) {
        capturedUri = await captureRef(frameCaptureRef, {
          format: 'png',
          quality: 1,
          result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile',
        });
        setComposedImageUri(capturedUri);
      }
    } catch (error) {
      capturedUri = null;
      captureErrorMessage = error instanceof Error ? error.message : 'Could not export keepsake image.';
    } finally {
      setIsComposing(false);
    }

    setStage('status');

    if (!capturedUri) {
      setPrintFailed(captureErrorMessage ?? 'Could not export keepsake image.');
      setUploadFailed(captureErrorMessage ?? 'Could not export keepsake image. Please go back and try again.');
      return;
    }

    if (autoPrintEnabled) {
      if (Platform.OS === 'web') {
        void runPrint(capturedUri);
      } else {
        setPrintReady();
      }
    }

    if (!isSupabaseConfigured) {
      setUploadFailed('Supabase keys are not configured in .env.local.');
      return;
    }

    await runUpload(capturedUri);
  };

  const handleRetryUpload = () => {
    if (!composedImageUri) return;
    void runUpload(composedImageUri);
  };

  const finishSession = () => {
    isFinishingRef.current = true;
    if (router.canDismiss()) {
      router.dismissTo('/');
    } else {
      router.replace('/');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.page, isWide && styles.widePage, isPortraitTablet && styles.portraitTabletPage]}>
          <FlowHeader
            step={stage === 'preview' ? 'FINAL PREVIEW' : 'DELIVERY STATUS'}
            title={stage === 'preview' ? 'Your keepsake' : 'Delivery status'}
            onBack={() => stage === 'status' ? setStage('preview') : router.back()}
          />

          {stage === 'preview' ? (
            <View style={[styles.content, isWide && styles.wideContent, isPortraitTablet && styles.portraitTabletContent]}>
              <View style={[styles.previewStage, isWide && styles.widePreviewStage, isPortraitTablet && styles.portraitTabletPreviewStage]}>
                <Text style={styles.sampleBadge}>FINAL KEEPSAKE</Text>
                <View style={styles.frameStage}>
                  <FramePreview
                    template={selectedTemplate}
                    photoIndexes={shotPhotoIndexes}
                    photoUris={capturedPhotoUris}
                    adjustments={adjustments}
                  />
                </View>
                <View pointerEvents="none" style={styles.offscreenCapture}>
                  <View ref={frameCaptureRef} collapsable={false} style={styles.captureWrapper}>
                    <FramePreview
                      template={selectedTemplate}
                      photoIndexes={shotPhotoIndexes}
                      photoUris={capturedPhotoUris}
                      adjustments={adjustments}
                      highRes
                    />
                  </View>
                </View>
                <Text style={styles.frameLabel}>{selectedTemplate.name}</Text>
              </View>

              <View style={[styles.deliveryChoices, isWide && styles.wideDeliveryChoices, isPortraitTablet && styles.portraitTabletDeliveryChoices]}>
                <Text style={[styles.title, isPortraitTablet && styles.portraitTabletTitle]}>Love how it looks?</Text>
                <Text style={[styles.description, isPortraitTablet && styles.portraitTabletDescription]}>
                  {autoPrintEnabled
                    ? 'The finished keepsake includes a physical print and a private 7-day digital download.'
                    : 'Your finished keepsake will be ready for private 7-day digital download.'}
                </Text>

                {autoPrintEnabled ? (
                  <DeliveryOption icon="▣" title="Physical print" detail="Prints automatically when you confirm" />
                ) : null}
                <DeliveryOption icon="▦" title="Digital QR download" detail="Uploads finished keepsake and generates a 7-day QR link" />

                <Pressable
                  accessibilityRole="button"
                  disabled={isComposing}
                  onPress={confirmPreview}
                  style={({ pressed }) => [styles.primaryButton, isPortraitTablet && styles.portraitTabletPrimaryButton, pressed && styles.pressed, isComposing && styles.disabledButton]}>
                  <Text style={styles.primaryButtonText}>{isComposing ? 'Preparing keepsake…' : 'Confirm finished photo'}</Text>
                  <Text style={styles.buttonArrow}>→</Text>
                </Pressable>
                <Text style={styles.demoNote}>Your keepsake will be exported and uploaded for QR download.</Text>
              </View>
            </View>
          ) : (
            <View style={[styles.content, isWide && styles.wideContent]}>
              <View style={[styles.statusIntro, isWide && styles.wideStatusIntro, isPortraitTablet && styles.portraitTabletStatusIntro]}>
                <Text style={[styles.title, isPortraitTablet && styles.portraitTabletTitle]}>Your keepsake is ready</Text>
                <Text style={[styles.description, isPortraitTablet && styles.portraitTabletDescription]}>
                  {autoPrintEnabled
                    ? 'Your print is on the way, and you can scan the QR code to save a digital copy.'
                    : 'Scan the QR code to save your digital copy.'}
                </Text>
                <View style={[styles.demoBadge, isPortraitTablet && styles.portraitTabletDemoBadge]}>
                  <View style={[styles.demoDot, styles.liveStatusDot]} />
                  <Text style={styles.demoBadgeText}>KEEPSAKE DELIVERY</Text>
                </View>
                {autoPrintEnabled ? (
                  <StatusCard
                    icon="▣"
                    title="Physical print"
                    status={printStatus}
                    readyText="Printing your keepsake"
                    failedText="Printing paused"
                    description={
                      printStatus === 'failed'
                        ? 'Your QR download still works. Please ask the booth attendant if your print does not come out.'
                        : 'Please collect your keepsake from the booth printer.'
                    }
                  />
                ) : null}
                <StatusCard
                  icon="☁"
                  title="Digital delivery"
                  status={uploadStatus}
                  readyText="Uploaded · 7-day link ready"
                  failedText="Upload failed"
                  description={
                    uploadStatus === 'failed'
                      ? deliveryError ?? 'The QR stays hidden until the upload succeeds.'
                      : uploadStatus === 'uploading'
                        ? 'Uploading keepsake to private storage…'
                        : 'Seven-day private download link ready.'
                  }
                  actionLabel="Retry upload"
                  onRetry={handleRetryUpload}
                />
              </View>

              <View style={[styles.qrPanel, isWide && styles.wideQrPanel, isPortraitTablet && styles.portraitTabletQrPanel]}>
                {uploadStatus === 'ready' && downloadUrl ? (
                  <>
                    <View accessibilityLabel="Scannable QR code for keepsake download" style={styles.qrCode}>
                      <QRCode value={downloadUrl} size={172} color={Colors.light.primary} backgroundColor="#FFFFFF" />
                    </View>
                    <Text style={styles.qrTitle}>Scan to download</Text>
                    <Text style={styles.qrDescription}>Private 7-day link · scan with your phone camera</Text>
                  </>
                ) : uploadStatus === 'uploading' ? (
                  <View style={styles.qrPending}>
                    <ActivityIndicator size="large" color={Colors.light.primary} />
                    <Text style={styles.qrTitle}>Uploading keepsake…</Text>
                    <Text style={styles.qrDescription}>Preparing your private 7-day QR download link.</Text>
                  </View>
                ) : (
                  <View style={styles.qrPending}>
                    <View style={styles.pendingIcon}><Text style={styles.pendingGlyph}>↥</Text></View>
                    <Text style={styles.qrTitle}>QR unavailable</Text>
                    <Text style={styles.qrDescription}>A scannable QR appears only after your keepsake upload succeeds.</Text>
                  </View>
                )}
                <Pressable
                  accessibilityRole="button"
                  onPress={finishSession}
                  style={({ pressed }) => [styles.primaryButton, isPortraitTablet && styles.portraitTabletPrimaryButton, pressed && styles.pressed]}>
                  <Text style={styles.primaryButtonText}>Finish & clear session</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function DeliveryOption({ icon, title, detail }: { icon: string; title: string; detail: string }) {
  return (
    <View style={styles.optionCard}>
      <View style={styles.optionIcon}><Text style={styles.optionGlyph}>{icon}</Text></View>
      <View style={styles.optionCopy}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.optionDetail}>{detail}</Text>
      </View>
      <View style={styles.includedMark}><Text style={styles.includedCheck}>✓</Text></View>
    </View>
  );
}

function StatusCard({
  icon,
  title,
  status,
  readyText,
  failedText,
  description,
  actionLabel,
  onRetry,
}: {
  icon: string;
  title: string;
  status: DemoStatus;
  readyText: string;
  failedText: string;
  description: string;
  actionLabel?: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.statusCard}>
      <View style={styles.statusCardTop}>
        <View style={styles.statusIcon}><Text style={styles.statusIconText}>{icon}</Text></View>
        <View style={styles.statusCopy}>
          <Text style={styles.statusTitle}>{title}</Text>
          <Text style={[styles.statusLabel, status === 'failed' && styles.statusFailed]}>
            {status === 'failed' ? failedText : status === 'ready' ? readyText : status === 'uploading' ? 'Uploading…' : 'Waiting'}
          </Text>
        </View>
        <View style={[styles.stateDot, status === 'ready' && styles.stateDotReady, status === 'failed' && styles.stateDotFailed]} />
      </View>
      <Text style={styles.statusDescription}>{description}</Text>
      {status === 'failed' && onRetry && actionLabel ? (
        <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.light.background },
  scrollContent: { flexGrow: 1 },
  page: { flex: 1, width: '100%', maxWidth: 1320, alignSelf: 'center', padding: 24, gap: 18 },
  widePage: { paddingHorizontal: 40, paddingVertical: 22 },
  portraitTabletPage: { paddingHorizontal: 36 },
  content: { flex: 1, gap: 20 },
  wideContent: { flexDirection: 'row', alignItems: 'stretch', gap: 30 },
  portraitTabletContent: { width: '100%', maxWidth: 900, alignSelf: 'center', gap: 18 },
  previewStage: { minHeight: 450, borderRadius: 24, backgroundColor: Colors.light.backgroundElement, padding: 18, alignItems: 'center', overflow: 'hidden' },
  widePreviewStage: { flex: 1, minHeight: 580 },
  portraitTabletPreviewStage: { width: '100%', maxWidth: 820, minHeight: 390, alignSelf: 'center' },
  sampleBadge: { alignSelf: 'flex-start', color: '#75674F', backgroundColor: '#FFFFFF', overflow: 'hidden', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 7, fontFamily: BoothFonts.mono, fontSize: 9, letterSpacing: 0.5 },
  frameStage: { flex: 1, width: '100%', minHeight: 300, alignItems: 'center', justifyContent: 'center', paddingVertical: 10 },
  offscreenCapture: { position: 'absolute', left: 0, top: 0, zIndex: -1, opacity: 0.01 },
  captureWrapper: { alignItems: 'center', justifyContent: 'center' },
  frameLabel: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 11, textAlign: 'center' },
  deliveryChoices: { gap: 13 },
  wideDeliveryChoices: { flex: 0.95, justifyContent: 'center' },
  portraitTabletDeliveryChoices: { width: '100%', maxWidth: 700, alignSelf: 'center' },
  title: { color: Colors.light.text, fontFamily: BoothFonts.display, fontSize: 30, lineHeight: 38 },
  portraitTabletTitle: { textAlign: 'center' },
  description: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 13, lineHeight: 21 },
  portraitTabletDescription: { textAlign: 'center', alignSelf: 'center', maxWidth: 600 },
  optionCard: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: '#FFFFFF', padding: 13 },
  optionIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F3F1EC', alignItems: 'center', justifyContent: 'center' },
  optionGlyph: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 20 },
  optionCopy: { flex: 1, gap: 4 },
  optionTitle: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 13 },
  optionDetail: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 10, lineHeight: 15 },
  includedMark: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#E7F5EC', alignItems: 'center', justifyContent: 'center' },
  includedCheck: { color: '#0E381C', fontFamily: BoothFonts.bodyMedium, fontSize: 12 },
  primaryButton: { minHeight: 58, width: '100%', borderRadius: 30, backgroundColor: Colors.light.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 18, marginTop: 3 },
  disabledButton: { opacity: 0.55 },
  portraitTabletPrimaryButton: { maxWidth: 520, alignSelf: 'center' },
  primaryButtonText: { color: '#FFFFFF', fontFamily: BoothFonts.bodyMedium, fontSize: 14 },
  buttonArrow: { color: '#FFFFFF', fontFamily: BoothFonts.body, fontSize: 20 },
  pressed: { opacity: 0.74 },
  demoNote: { color: '#777780', fontFamily: BoothFonts.body, fontSize: 10, lineHeight: 16, textAlign: 'center' },
  statusIntro: { gap: 12 },
  wideStatusIntro: { flex: 1.1, justifyContent: 'center' },
  portraitTabletStatusIntro: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  demoBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', borderRadius: 16, backgroundColor: '#F2EFE8', paddingHorizontal: 10, paddingVertical: 8 },
  portraitTabletDemoBadge: { alignSelf: 'center' },
  demoDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#8C4A00' },
  liveStatusDot: { backgroundColor: '#1E5631' },
  demoBadgeText: { color: '#665640', fontFamily: BoothFonts.mono, fontSize: 8, letterSpacing: 0.3 },
  statusCard: { borderRadius: 16, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: '#FFFFFF', padding: 14, gap: 8 },
  statusCardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statusIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F3F1EC', alignItems: 'center', justifyContent: 'center' },
  statusIconText: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 17 },
  statusCopy: { flex: 1, gap: 3 },
  statusTitle: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 12 },
  statusLabel: { color: '#1E5631', fontFamily: BoothFonts.bodyMedium, fontSize: 11 },
  statusFailed: { color: '#93000A' },
  stateDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#D8D8DC' },
  stateDotReady: { backgroundColor: '#1E5631' },
  stateDotFailed: { backgroundColor: '#BA1A1A' },
  statusDescription: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 10, lineHeight: 16, marginLeft: 46 },
  retryButton: { minHeight: 40, alignSelf: 'flex-start', justifyContent: 'center', borderRadius: 20, backgroundColor: Colors.light.primary, paddingHorizontal: 13, marginLeft: 46 },
  retryButtonText: { color: '#FFFFFF', fontFamily: BoothFonts.bodyMedium, fontSize: 10 },
  qrPanel: { minHeight: 390, borderRadius: 24, backgroundColor: Colors.light.backgroundElement, padding: 22, alignItems: 'center', justifyContent: 'center', gap: 12 },
  wideQrPanel: { flex: 0.9, minHeight: 500 },
  portraitTabletQrPanel: { width: '100%', maxWidth: 760, minHeight: 360, alignSelf: 'center' },
  qrCode: { width: 198, height: 198, backgroundColor: '#FFFFFF', borderRadius: 12, alignItems: 'center', justifyContent: 'center', padding: 12 },
  qrTitle: { color: Colors.light.text, fontFamily: BoothFonts.display, fontSize: 22, textAlign: 'center' },
  qrDescription: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 11, lineHeight: 17, textAlign: 'center', maxWidth: 270 },
  qrPending: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 18 },
  pendingIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  pendingGlyph: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 26 },
});
