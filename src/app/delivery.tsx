import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useRef, useState } from 'react';

import { FlowHeader } from '@/components/flow-header';
import { FramePreview } from '@/components/frame-preview';
import { BoothFonts, Colors } from '@/constants/theme';
import { useGuestSession } from '@/state/guest-session';

type DeliveryStage = 'preview' | 'status';

export default function DeliveryScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const isWide = width >= 900 && width > height;
  const isPortraitTablet = width >= 700 && height >= width;
  const [stage, setStage] = useState<DeliveryStage>('preview');
  const isFinishingRef = useRef(false);
  const {
    selectedTemplate,
    shotPhotoIndexes,
    adjustments,
    printStatus,
    uploadStatus,
    startDemoDelivery,
    previewDemoFailures,
    retryDemoPrint,
    retryDemoUpload,
  } = useGuestSession();

  useEffect(() => {
    if (isFinishingRef.current) return;

    if (shotPhotoIndexes.length !== selectedTemplate.photoCount) {
      router.replace('/templates');
    } else if (shotPhotoIndexes.includes(null)) {
      router.replace('/camera');
    }
  }, [router, selectedTemplate.photoCount, shotPhotoIndexes]);

  const confirmPreview = () => {
    startDemoDelivery();
    setStage('status');
  };

  const finishSession = () => {
    isFinishingRef.current = true;
    router.dismissTo('/');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.page, isWide && styles.widePage, isPortraitTablet && styles.portraitTabletPage]}>
          <FlowHeader
            step={stage === 'preview' ? 'FINAL PREVIEW' : 'DEMO DELIVERY'}
            title={stage === 'preview' ? 'Your keepsake' : 'Delivery status'}
            onBack={() => stage === 'status' ? setStage('preview') : router.back()}
          />

          {stage === 'preview' ? (
            <View style={[styles.content, isWide && styles.wideContent, isPortraitTablet && styles.portraitTabletContent]}>
              <View style={[styles.previewStage, isWide && styles.widePreviewStage, isPortraitTablet && styles.portraitTabletPreviewStage]}>
                <Text style={styles.sampleBadge}>SAMPLE PREVIEW</Text>
                <View style={styles.frameStage}>
                  <FramePreview
                    template={selectedTemplate}
                    photoIndexes={shotPhotoIndexes}
                    adjustments={adjustments}
                  />
                </View>
                <Text style={styles.frameLabel}>{selectedTemplate.name} · sample photos</Text>
              </View>

              <View style={[styles.deliveryChoices, isWide && styles.wideDeliveryChoices, isPortraitTablet && styles.portraitTabletDeliveryChoices]}>
                <Text style={[styles.title, isPortraitTablet && styles.portraitTabletTitle]}>Love how it looks?</Text>
                <Text style={[styles.description, isPortraitTablet && styles.portraitTabletDescription]}>
                  The finished keepsake includes a physical print and a private 7-day digital download.
                </Text>

                <DeliveryOption icon="▣" title="Physical print" detail="Print status shown after confirmation" />
                <DeliveryOption icon="▦" title="Digital QR download" detail="Available after upload is confirmed" />

                <Pressable
                  accessibilityRole="button"
                  onPress={confirmPreview}
                  style={({ pressed }) => [styles.primaryButton, isPortraitTablet && styles.portraitTabletPrimaryButton, pressed && styles.pressed]}>
                  <Text style={styles.primaryButtonText}>Confirm finished photo</Text>
                  <Text style={styles.buttonArrow}>→</Text>
                </Pressable>
                <Text style={styles.demoNote}>This demo advances to sample delivery states only.</Text>
              </View>
            </View>
          ) : (
            <View style={[styles.content, isWide && styles.wideContent]}>
              <View style={[styles.statusIntro, isWide && styles.wideStatusIntro, isPortraitTablet && styles.portraitTabletStatusIntro]}>
                <Text style={[styles.title, isPortraitTablet && styles.portraitTabletTitle]}>Your keepsake is ready</Text>
                <Text style={[styles.description, isPortraitTablet && styles.portraitTabletDescription]}>Print and digital delivery are shown separately.</Text>
                <View style={[styles.demoBadge, isPortraitTablet && styles.portraitTabletDemoBadge]}>
                  <View style={styles.demoDot} />
                  <Text style={styles.demoBadgeText}>SIMULATED · NO DEVICE OR SERVER CONNECTED</Text>
                </View>
                <StatusCard
                  icon="▣"
                  title="Booth printer"
                  status={printStatus}
                  readyText="Sample print ready"
                  failedText="Printer unavailable (demo)"
                  description={printStatus === 'failed' ? 'The finished image stays in this demo session.' : 'This is a preview state, not a real print job.'}
                  actionLabel="Retry sample print"
                  onRetry={retryDemoPrint}
                />
                <StatusCard
                  icon="☁"
                  title="Digital delivery"
                  status={uploadStatus}
                  readyText="Sample upload ready"
                  failedText="Upload paused (demo)"
                  description={uploadStatus === 'failed' ? 'The demo QR stays hidden until the sample upload is ready.' : 'Seven-day download window · simulated only.'}
                  actionLabel="Retry sample upload"
                  onRetry={retryDemoUpload}
                />
                <Pressable
                  accessibilityRole="button"
                  onPress={previewDemoFailures}
                  style={({ pressed }) => [styles.failurePreviewButton, isPortraitTablet && styles.portraitTabletFailureButton, pressed && styles.pressed]}>
                  <Text style={styles.failurePreviewText}>Preview sample failure states</Text>
                </Pressable>
              </View>

              <View style={[styles.qrPanel, isWide && styles.wideQrPanel, isPortraitTablet && styles.portraitTabletQrPanel]}>
                {uploadStatus === 'ready' ? (
                  <>
                    <DemoQrPlaceholder />
                    <Text style={styles.qrTitle}>Scan to download</Text>
                    <Text style={styles.qrDescription}>Demo QR · not scannable</Text>
                  </>
                ) : (
                  <View style={styles.qrPending}>
                    <View style={styles.pendingIcon}><Text style={styles.pendingGlyph}>↥</Text></View>
                    <Text style={styles.qrTitle}>QR preview unavailable</Text>
                    <Text style={styles.qrDescription}>A real QR appears only after a server confirms the photo is available.</Text>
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
  status: 'waiting' | 'ready' | 'failed';
  readyText: string;
  failedText: string;
  description: string;
  actionLabel: string;
  onRetry: () => void;
}) {
  return (
    <View style={styles.statusCard}>
      <View style={styles.statusCardTop}>
        <View style={styles.statusIcon}><Text style={styles.statusIconText}>{icon}</Text></View>
        <View style={styles.statusCopy}>
          <Text style={styles.statusTitle}>{title}</Text>
          <Text style={[styles.statusLabel, status === 'failed' && styles.statusFailed]}>
            {status === 'failed' ? failedText : status === 'ready' ? readyText : 'Waiting'}
          </Text>
        </View>
        <View style={[styles.stateDot, status === 'ready' && styles.stateDotReady, status === 'failed' && styles.stateDotFailed]} />
      </View>
      <Text style={styles.statusDescription}>{description}</Text>
      {status === 'failed' ? (
        <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function DemoQrPlaceholder() {
  const cells = Array.from({ length: 121 }, (_, index) => {
    const row = Math.floor(index / 11);
    const column = index % 11;
    const finder = (row < 3 && column < 3) || (row < 3 && column > 7) || (row > 7 && column < 3);
    const edge = finder && (row % 8 === 0 || column % 8 === 0 || row % 8 === 2 || column % 8 === 2);
    const center = finder && row % 8 === 1 && column % 8 === 1;
    const filled = finder ? edge || center : (row * 7 + column * 5 + row * column) % 4 === 0;
    return <View key={index} style={[styles.qrCell, filled && styles.qrCellFilled]} />;
  });

  return (
    <View accessibilityLabel="Demo QR placeholder, not scannable" style={styles.qrCode}>
      <View style={styles.qrGrid}>{cells}</View>
      <View style={styles.qrStamp}><Text style={styles.qrStampText}>DEMO</Text></View>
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
  previewStage: { minHeight: 450, borderRadius: 24, backgroundColor: Colors.light.backgroundElement, padding: 18, alignItems: 'center' },
  widePreviewStage: { flex: 1, minHeight: 580 },
  portraitTabletPreviewStage: { width: '100%', maxWidth: 820, minHeight: 390, alignSelf: 'center' },
  sampleBadge: { alignSelf: 'flex-start', color: '#75674F', backgroundColor: '#FFFFFF', overflow: 'hidden', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 7, fontFamily: BoothFonts.mono, fontSize: 9, letterSpacing: 0.5 },
  frameStage: { flex: 1, width: '100%', minHeight: 300, alignItems: 'center', justifyContent: 'center', paddingVertical: 10 },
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
  failurePreviewButton: { minHeight: 40, alignSelf: 'flex-start', justifyContent: 'center', borderRadius: 20, borderWidth: 1, borderColor: Colors.light.border, paddingHorizontal: 14 },
  portraitTabletFailureButton: { alignSelf: 'center' },
  failurePreviewText: { color: Colors.light.textSecondary, fontFamily: BoothFonts.bodyMedium, fontSize: 10 },
  qrPanel: { minHeight: 390, borderRadius: 24, backgroundColor: Colors.light.backgroundElement, padding: 22, alignItems: 'center', justifyContent: 'center', gap: 12 },
  wideQrPanel: { flex: 0.9, minHeight: 500 },
  portraitTabletQrPanel: { width: '100%', maxWidth: 760, minHeight: 360, alignSelf: 'center' },
  qrCode: { width: 198, height: 198, backgroundColor: '#FFFFFF', borderRadius: 12, alignItems: 'center', justifyContent: 'center', padding: 12 },
  qrGrid: { width: '100%', height: '100%', flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start' },
  qrCell: { width: '9.09%', height: '9.09%', backgroundColor: '#FFFFFF' },
  qrCellFilled: { backgroundColor: '#18181B' },
  qrStamp: { position: 'absolute', minWidth: 66, height: 30, borderWidth: 2, borderColor: '#FFFFFF', borderRadius: 6, backgroundColor: Colors.light.primary, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  qrStampText: { color: '#FFFFFF', fontFamily: BoothFonts.mono, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  qrTitle: { color: Colors.light.text, fontFamily: BoothFonts.display, fontSize: 22, textAlign: 'center' },
  qrDescription: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 11, lineHeight: 17, textAlign: 'center', maxWidth: 270 },
  qrPending: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 18 },
  pendingIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  pendingGlyph: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 26 },
});
