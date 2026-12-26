import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

import { FramePreview } from '@/components/frame-preview';
import { BoothFonts, Colors } from '@/constants/theme';
import { DEMO_FRAME_THEME_OPTIONS, DEMO_LAYOUTS, DEMO_TEMPLATES, type DemoFrameTheme, type DemoLayoutId, type DemoTemplate } from '@/data/demo-templates';
import { printKeepsake } from '@/lib/print';
import { isValidOperatorPin, useGuestSession } from '@/state/guest-session';

type LayoutFilter = 'all' | DemoLayoutId;
type StatusFilter = 'all' | 'guest' | 'operator';

type FrameListItem = DemoTemplate & {
  isCustom: boolean;
  published: boolean;
};

export default function OperatorScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 960;
  const isMobile = width < 700;
  const {
    eventLabel,
    autoPrintEnabled,
    isOperatorUnlocked,
    customFrames,
    lockOperator,
    updateOperatorSettings,
    clearSession,
    importCustomFrame,
    toggleCustomFramePublished,
    removeCustomFrame,
  } = useGuestSession();

  const [layoutFilter, setLayoutFilter] = useState<LayoutFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [frameName, setFrameName] = useState('');
  const [frameLayout, setFrameLayout] = useState<DemoLayoutId>('strip');
  const [frameTheme, setFrameTheme] = useState<DemoFrameTheme>('linen');
  const [frameArtworkUri, setFrameArtworkUri] = useState<string | undefined>(undefined);

  const [draftEventLabel, setDraftEventLabel] = useState(eventLabel);
  const [draftPin, setDraftPin] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const testPrintRef = useRef<ComponentRef<typeof View> | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(() =>
    Platform.OS === 'web' && typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  useFocusEffect(
    useCallback(() => {
      if (!isOperatorUnlocked) {
        router.replace('/');
      }
    }, [isOperatorUnlocked, router])
  );

  const allFrames = useMemo<FrameListItem[]>(() => {
    const builtIn = DEMO_TEMPLATES.map((frame) => ({ ...frame, isCustom: false, published: true }));
    const custom = customFrames.map((frame) => ({ ...frame, isCustom: true }));
    return [...custom, ...builtIn];
  }, [customFrames]);

  const filteredFrames = useMemo(() => {
    return allFrames.filter((frame) => {
      if (layoutFilter !== 'all' && frame.layout !== layoutFilter) return false;
      if (statusFilter === 'guest' && !frame.published) return false;
      if (statusFilter === 'operator' && frame.published) return false;
      return true;
    });
  }, [allFrames, layoutFilter, statusFilter]);

  const draftPreviewTemplate: DemoTemplate = useMemo(
    () => ({
      id: 'draft-preview',
      name: frameName.trim() || 'Custom Frame',
      detail: frameArtworkUri ? 'Custom imported artwork' : 'Custom operator frame',
      layout: frameLayout,
      photoCount: DEMO_LAYOUTS.find((l) => l.id === frameLayout)?.photoCount ?? 3,
      theme: frameTheme,
      backgroundImageUri: frameArtworkUri,
    }),
    [frameArtworkUri, frameLayout, frameName, frameTheme]
  );

  const handlePickArtwork = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        setFrameArtworkUri(result.assets[0].uri);
        setFeedback('Artwork selected. Tap "Import to Operator Mode" to add it.');
      }
    } catch {
      setFeedback('Could not open photo library.');
    }
  };

  const handleImportFrame = () => {
    const imported = importCustomFrame({
      name: frameName,
      layout: frameLayout,
      theme: frameTheme,
      backgroundImageUri: frameArtworkUri,
    });
    setFrameName('');
    setFrameArtworkUri(undefined);
    setLayoutFilter('all');
    setStatusFilter('all');
    setFeedback(`"${imported.name}" imported to Operator Mode. Tap "Put in Guest Mode" when ready.`);
  };

  const handleSaveSettings = () => {
    const trimmedPin = draftPin.trim();
    if (trimmedPin.length > 0 && !isValidOperatorPin(trimmedPin)) {
      setFeedback('Operator PIN must be exactly 4 digits.');
      return;
    }

    updateOperatorSettings({
      eventLabel: draftEventLabel,
      operatorPin: trimmedPin.length > 0 ? trimmedPin : undefined,
    });
    setDraftPin('');
    setFeedback('Booth settings saved.');
  };

  const handleLockToGuest = () => {
    lockOperator();
    if (router.canDismiss()) {
      router.dismissTo('/');
    } else {
      router.replace('/');
    }
  };

  const handleTestPrint = async () => {
    if (Platform.OS !== 'web') {
      setFeedback('Test print is currently supported on web.');
      return;
    }
    try {
      if (!testPrintRef.current) return;
      const uri = await captureRef(testPrintRef, { format: 'png', quality: 1, result: 'data-uri' });
      const result = await printKeepsake(uri, frameLayout);
      setFeedback(result.printed ? 'Test print sent to printer.' : result.reason ?? 'Printer unavailable.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Test print failed.');
    }
  };

  const handleToggleFullscreen = async () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      } else {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      }
    } catch {
      setFeedback('Browser blocked fullscreen toggle. Use F11 or Chrome --kiosk mode.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.page, isWide && styles.widePage]}>
          <View style={styles.topBar}>
            <View style={styles.topBarTitle}>
              <Text style={styles.eyebrow}>OPERATOR MODE</Text>
              <Text style={styles.title}>Booth & Frame Manager</Text>
            </View>
            <View style={styles.topBarActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  clearSession();
                  setFeedback('Active guest session cleared.');
                }}
                style={({ pressed }) => [styles.outlineButton, pressed && styles.pressed]}>
                <Text style={styles.outlineButtonText}>Reset guest session</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={handleLockToGuest}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                <Text style={styles.primaryButtonText}>Lock to Guest Mode</Text>
              </Pressable>
            </View>
          </View>

          {feedback ? (
            <View style={styles.feedbackBanner}>
              <Text style={styles.feedbackText}>{feedback}</Text>
            </View>
          ) : null}

          <View style={[styles.columns, isWide && styles.wideColumns]}>
            <View style={[styles.leftColumn, isWide && styles.wideLeftColumn]}>
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Import frame design</Text>
                <Text style={styles.sectionHint}>
                  Preview how your frame looks, import it into Operator Mode, then publish it to Guest Mode when ready.
                </Text>

                <View ref={testPrintRef} collapsable={false} style={styles.draftPreviewStage}>
                  <FramePreview template={draftPreviewTemplate} photoIndexes={[0, 1, 2, 3]} />
                </View>

                <TextInput
                  value={frameName}
                  onChangeText={setFrameName}
                  placeholder="Frame name (e.g. Garden Wedding)"
                  placeholderTextColor="#85858D"
                  style={styles.input}
                />

                <Text style={styles.fieldLabel}>Layout type</Text>
                <View style={styles.chipRow}>
                  {DEMO_LAYOUTS.map((layout) => {
                    const active = frameLayout === layout.id;
                    return (
                      <Pressable
                        key={layout.id}
                        accessibilityRole="button"
                        onPress={() => setFrameLayout(layout.id)}
                        style={[styles.chip, active && styles.chipActive]}>
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{layout.id}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.fieldLabel}>Theme color</Text>
                <View style={styles.chipRow}>
                  {DEMO_FRAME_THEME_OPTIONS.map((theme) => {
                    const active = frameTheme === theme.id;
                    return (
                      <Pressable
                        key={theme.id}
                        accessibilityRole="button"
                        onPress={() => setFrameTheme(theme.id)}
                        style={[styles.chip, active && styles.chipActive]}>
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{theme.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Pressable accessibilityRole="button" onPress={handlePickArtwork} style={({ pressed }) => [styles.outlineButton, pressed && styles.pressed]}>
                  <Text style={styles.outlineButtonText}>
                    {frameArtworkUri ? '✓ Artwork picked (tap to change)' : '+ Pick frame artwork image (optional)'}
                  </Text>
                </Pressable>

                <Pressable accessibilityRole="button" onPress={handleImportFrame} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                  <Text style={styles.primaryButtonText}>Import to Operator Mode</Text>
                </Pressable>
              </View>

              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Booth settings</Text>

                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Event header label</Text>
                  <TextInput
                    value={draftEventLabel}
                    onChangeText={setDraftEventLabel}
                    placeholder="A MOMENT TO KEEP"
                    placeholderTextColor="#85858D"
                    autoCapitalize="characters"
                    style={styles.input}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>New 4-digit Operator PIN (optional)</Text>
                  <TextInput
                    value={draftPin}
                    onChangeText={(text) => setDraftPin(text.replace(/[^0-9]/g, '').slice(0, 4))}
                    placeholder="Leave blank to keep current PIN"
                    placeholderTextColor="#85858D"
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={4}
                    style={styles.input}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Auto-print on guest confirm</Text>
                  <View style={styles.chipRow}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        updateOperatorSettings({ autoPrintEnabled: true });
                        setFeedback('Auto-print enabled.');
                      }}
                      style={[styles.chip, autoPrintEnabled && styles.chipActive]}>
                      <Text style={[styles.chipText, autoPrintEnabled && styles.chipTextActive]}>On</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        updateOperatorSettings({ autoPrintEnabled: false });
                        setFeedback('Auto-print disabled (QR only).');
                      }}
                      style={[styles.chip, !autoPrintEnabled && styles.chipActive]}>
                      <Text style={[styles.chipText, !autoPrintEnabled && styles.chipTextActive]}>Off (QR only)</Text>
                    </Pressable>
                  </View>
                </View>

                <Pressable accessibilityRole="button" onPress={handleSaveSettings} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                  <Text style={styles.secondaryButtonText}>Save booth settings</Text>
                </Pressable>

                {Platform.OS === 'web' ? (
                  <Pressable accessibilityRole="button" onPress={handleTestPrint} style={({ pressed }) => [styles.outlineButton, pressed && styles.pressed]}>
                    <Text style={styles.outlineButtonText}>Run test print</Text>
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Kiosk lock &amp; device exit</Text>
                <Text style={styles.sectionHint}>
                  Lock the device so guests cannot switch tabs or leave iLitrato during an event.
                </Text>

                {Platform.OS === 'web' ? (
                  <Pressable accessibilityRole="button" onPress={handleToggleFullscreen} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                    <Text style={styles.secondaryButtonText}>
                      {isFullscreen ? 'Exit fullscreen mode' : 'Enter fullscreen kiosk'}
                    </Text>
                  </Pressable>
                ) : null}

                <View style={styles.kioskGuide}>
                  <Text style={styles.kioskItem}>
                    <Text style={styles.kioskBold}>Windows / Mac Chrome: </Text>
                    Launch with <Text style={styles.kioskMono}>--kiosk --kiosk-printing</Text> for no tabs and silent print. To block <Text style={styles.kioskMono}>Alt+Tab</Text> on Windows, enable Windows Assigned Access (Kiosk Mode). Exit with <Text style={styles.kioskMono}>Alt+F4</Text> (Win) or <Text style={styles.kioskMono}>Cmd+Q</Text> (Mac).
                  </Text>
                  <Text style={styles.kioskItem}>
                    <Text style={styles.kioskBold}>iPad / iPhone: </Text>
                    Add to Home Screen, then triple-click side button for Guided Access. Triple-click + passcode to exit.
                  </Text>
                  <Text style={styles.kioskItem}>
                    <Text style={styles.kioskBold}>Android: </Text>
                    Add to Home Screen and enable App Pinning. Hold Back + Recents (or swipe up &amp; hold) + PIN to exit.
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.rightColumn, isWide && styles.wideRightColumn]}>
              <View style={styles.libraryHeader}>
                <Text style={styles.sectionTitle}>All frames ({filteredFrames.length})</Text>
                <Text style={styles.sectionHint}>Filter by frame layout or visibility, and preview each frame as guests see it.</Text>
              </View>

              <View style={styles.filterGroup}>
                <Text style={styles.fieldLabel}>Filter by layout</Text>
                <View style={styles.chipRow}>
                  {(['all', 'strip', 'polaroid', 'duo', 'grid'] as const).map((layout) => {
                    const active = layoutFilter === layout;
                    return (
                      <Pressable
                        key={layout}
                        accessibilityRole="button"
                        onPress={() => setLayoutFilter(layout)}
                        style={[styles.chip, active && styles.chipActive]}>
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {layout === 'all' ? 'All layouts' : layout}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.filterGroup}>
                <Text style={styles.fieldLabel}>Filter by status</Text>
                <View style={styles.chipRow}>
                  {([
                    { id: 'all', label: 'All' },
                    { id: 'guest', label: 'In Guest Mode' },
                    { id: 'operator', label: 'Operator only' },
                  ] as const).map((status) => {
                    const active = statusFilter === status.id;
                    return (
                      <Pressable
                        key={status.id}
                        accessibilityRole="button"
                        onPress={() => setStatusFilter(status.id)}
                        style={[styles.chip, active && styles.chipActive]}>
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{status.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {filteredFrames.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyTitle}>No matching frames</Text>
                  <Text style={styles.sectionHint}>Adjust your layout or status filter, or import a new frame.</Text>
                </View>
              ) : (
                <View style={[styles.frameGrid, isMobile && styles.mobileFrameGrid]}>
                  {filteredFrames.map((frame) => (
                    <View key={frame.id} style={[styles.frameGridCard, isMobile && styles.mobileFrameGridCard]}>
                      <View style={[styles.frameGridPreview, isMobile && styles.mobileFrameGridPreview]}>
                        <FramePreview template={frame} photoIndexes={[0, 1, 2, 3]} compact={!isMobile} small={isMobile} />
                      </View>
                      <View style={styles.frameGridMeta}>
                        <Text numberOfLines={1} style={styles.frameCardName}>{frame.name}</Text>
                        <Text style={styles.frameCardDetail}>
                          {frame.layout.toUpperCase()} · {frame.isCustom ? (frame.published ? 'In Guest Mode' : 'Operator only') : 'Built-in · In Guest Mode'}
                        </Text>
                      </View>
                      {frame.isCustom ? (
                        <View style={styles.frameCardActions}>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => toggleCustomFramePublished(frame.id)}
                            style={({ pressed }) => [
                              styles.publishButton,
                              frame.published && styles.unpublishButton,
                              pressed && styles.pressed,
                            ]}>
                            <Text style={[styles.publishButtonText, frame.published && styles.unpublishButtonText]}>
                              {frame.published ? 'Keep in Operator Mode' : 'Put in Guest Mode'}
                            </Text>
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => removeCustomFrame(frame.id)}
                            style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}>
                            <Text style={styles.removeButtonText}>Remove</Text>
                          </Pressable>
                        </View>
                      ) : null}
                    </View>
                  ))}
                </View>
              )}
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
  page: { flex: 1, width: '100%', maxWidth: 1360, alignSelf: 'center', padding: 20, gap: 18 },
  widePage: { paddingHorizontal: 36, paddingVertical: 24 },
  topBar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  topBarTitle: { gap: 2 },
  eyebrow: { color: '#75674F', fontFamily: BoothFonts.mono, fontSize: 10, letterSpacing: 1 },
  title: { color: Colors.light.text, fontFamily: BoothFonts.display, fontSize: 28, lineHeight: 34 },
  topBarActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  feedbackBanner: { borderRadius: 12, backgroundColor: '#E7F5EC', paddingHorizontal: 14, paddingVertical: 10 },
  feedbackText: { color: '#1E5631', fontFamily: BoothFonts.bodyMedium, fontSize: 12 },
  columns: { gap: 20 },
  wideColumns: { flexDirection: 'row', alignItems: 'flex-start', gap: 28 },
  leftColumn: { gap: 16 },
  wideLeftColumn: { width: 380 },
  rightColumn: { flex: 1, gap: 14 },
  wideRightColumn: { minWidth: 0 },
  sectionCard: { borderRadius: 20, backgroundColor: Colors.light.backgroundElement, padding: 16, gap: 10 },
  sectionTitle: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 16 },
  sectionHint: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 12, lineHeight: 18 },
  draftPreviewStage: { alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.light.border },
  field: { gap: 6 },
  fieldLabel: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 12 },
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    color: Colors.light.text,
    fontFamily: BoothFonts.body,
    fontSize: 13,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: 14, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 7 },
  chipActive: { borderColor: Colors.light.primary, backgroundColor: Colors.light.primary },
  chipText: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 11, textTransform: 'capitalize' },
  chipTextActive: { color: '#FFFFFF' },
  libraryHeader: { gap: 4 },
  filterGroup: { gap: 6 },
  frameGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  mobileFrameGrid: { gap: 10 },
  frameGridCard: {
    flexBasis: 210,
    maxWidth: 270,
    flexGrow: 1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundElement,
    padding: 14,
    gap: 10,
    alignItems: 'center',
  },
  mobileFrameGridCard: {
    flexBasis: '47%',
    maxWidth: '49%',
    borderRadius: 14,
    padding: 10,
    gap: 8,
  },
  frameGridPreview: { minHeight: 200, justifyContent: 'center', alignItems: 'center', width: '100%' },
  mobileFrameGridPreview: { minHeight: 124 },
  frameGridMeta: { width: '100%', gap: 2 },
  frameCardName: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 14 },
  frameCardDetail: { color: Colors.light.textSecondary, fontFamily: BoothFonts.mono, fontSize: 10 },
  frameCardActions: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  publishButton: { flex: 1, minHeight: 36, borderRadius: 18, backgroundColor: Colors.light.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  unpublishButton: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.light.border },
  publishButtonText: { color: '#FFFFFF', fontFamily: BoothFonts.bodyMedium, fontSize: 11 },
  unpublishButtonText: { color: Colors.light.text },
  removeButton: { minHeight: 36, borderRadius: 18, backgroundColor: '#FDECEC', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  removeButtonText: { color: '#8A1C1C', fontFamily: BoothFonts.bodyMedium, fontSize: 11 },
  emptyState: { borderRadius: 18, backgroundColor: Colors.light.backgroundElement, padding: 24, alignItems: 'center', gap: 6 },
  emptyTitle: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 15 },
  primaryButton: { minHeight: 46, borderRadius: 23, backgroundColor: Colors.light.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  primaryButtonText: { color: '#FFFFFF', fontFamily: BoothFonts.bodyMedium, fontSize: 13 },
  secondaryButton: { minHeight: 44, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.light.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  secondaryButtonText: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium, fontSize: 13 },
  outlineButton: { minHeight: 42, borderRadius: 21, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  outlineButtonText: { color: Colors.light.textSecondary, fontFamily: BoothFonts.bodyMedium, fontSize: 12 },
  kioskGuide: { gap: 6, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.light.border, padding: 12 },
  kioskItem: { color: Colors.light.textSecondary, fontFamily: BoothFonts.body, fontSize: 11, lineHeight: 16 },
  kioskBold: { color: Colors.light.text, fontFamily: BoothFonts.bodyMedium },
  kioskMono: { fontFamily: BoothFonts.mono, fontSize: 10, color: Colors.light.text },
  pressed: { opacity: 0.72 },
});
