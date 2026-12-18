import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

import {
  clampUnit,
  DEMO_PHOTOS,
  getDefaultFrame,
  getDemoFramesForLayout,
  getDemoLayout,
  getDemoTemplate,
  MAX_ZOOM,
  MIN_ZOOM,
  type DemoFrameTheme,
  type DemoLayoutId,
  type DemoTemplate,
} from '@/data/demo-templates';

export type ShotAdjustment = { zoom: number; x: number; y: number };
export type DemoStatus = 'waiting' | 'uploading' | 'ready' | 'failed';
export type CustomFrame = DemoTemplate & { published: boolean };
export const DEFAULT_OPERATOR_PIN = '1234';
export const DEFAULT_EVENT_LABEL = 'A MOMENT TO KEEP';
export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCKOUT_MS = 30000;

export function isValidOperatorPin(pin: string) {
  return /^\d{4}$/.test(pin);
}

type GuestSessionValue = {
  selectedTemplateId: DemoTemplate['id'];
  selectedTemplate: DemoTemplate;
  selectedLayoutId: DemoLayoutId;
  sessionLayoutId: DemoLayoutId | null;
  shotPhotoIndexes: (number | null)[];
  capturedPhotoUris: (string | null)[];
  activeShot: number;
  retakeShotIndex: number | null;
  adjustments: ShotAdjustment[];
  printStatus: DemoStatus;
  uploadStatus: DemoStatus;
  composedImageUri: string | null;
  downloadUrl: string | null;
  deliveryError: string | null;
  eventLabel: string;
  isOperatorUnlocked: boolean;
  isDefaultOperatorPin: boolean;
  pinLockoutUntil: number | null;
  failedPinAttempts: number;
  customFrames: CustomFrame[];
  getAvailableFramesForLayout: (layoutId: DemoLayoutId) => DemoTemplate[];
  selectLayout: (layoutId: DemoLayoutId) => void;
  selectFrame: (templateId: DemoTemplate['id']) => void;
  startSession: (layoutId: DemoLayoutId) => void;
  capturePhoto: (uri: string, slotIndex?: number) => void;
  captureMockShot: (slotIndex?: number) => void;
  requestRetake: (slotIndex: number) => void;
  setActiveShot: (slotIndex: number) => void;
  adjustShot: (slotIndex: number, adjustment: Partial<ShotAdjustment>) => void;
  resetAdjustment: (slotIndex: number) => void;
  startDemoDelivery: () => void;
  previewDemoFailures: () => void;
  retryDemoPrint: () => void;
  retryDemoUpload: () => void;
  setComposedImageUri: (uri: string | null) => void;
  setUploadPending: () => void;
  setUploadReady: (downloadUrl: string) => void;
  setUploadFailed: (error: string) => void;
  clearSession: () => void;
  unlockOperator: (pin: string) => boolean;
  lockOperator: () => void;
  updateOperatorSettings: (settings: { eventLabel?: string; operatorPin?: string }) => boolean;
  importCustomFrame: (input: {
    name: string;
    layout: DemoLayoutId;
    theme?: DemoFrameTheme;
    backgroundImageUri?: string;
  }) => CustomFrame;
  toggleCustomFramePublished: (frameId: string) => void;
  removeCustomFrame: (frameId: string) => void;
};

const GuestSessionContext = createContext<GuestSessionValue | null>(null);

const freshAdjustments = (count: number) =>
  Array.from({ length: count }, () => ({ zoom: 1, x: 0, y: 0 }));

export function GuestSessionProvider({ children }: { children: ReactNode }) {
  const [selectedLayoutId, setSelectedLayoutId] = useState<DemoLayoutId>('strip');
  const [sessionLayoutId, setSessionLayoutId] = useState<DemoLayoutId | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<DemoTemplate['id']>('classic');
  const [shotPhotoIndexes, setShotPhotoIndexes] = useState<(number | null)[]>([]);
  const [capturedPhotoUris, setCapturedPhotoUris] = useState<(string | null)[]>([]);
  const [activeShot, setActiveShot] = useState(0);
  const [retakeShotIndex, setRetakeShotIndex] = useState<number | null>(null);
  const [adjustments, setAdjustments] = useState<ShotAdjustment[]>([]);
  const [printStatus, setPrintStatus] = useState<DemoStatus>('waiting');
  const [uploadStatus, setUploadStatus] = useState<DemoStatus>('waiting');
  const [composedImageUri, setComposedImageUri] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [operatorPin, setOperatorPin] = useState(DEFAULT_OPERATOR_PIN);
  const [failedPinAttempts, setFailedPinAttempts] = useState(0);
  const [pinLockoutUntil, setPinLockoutUntil] = useState<number | null>(null);
  const [eventLabel, setEventLabel] = useState(DEFAULT_EVENT_LABEL);
  const [isOperatorUnlocked, setIsOperatorUnlocked] = useState(false);
  const [customFrames, setCustomFrames] = useState<CustomFrame[]>([]);
  const photoCursor = useRef(0);
  const customFrameCounter = useRef(1);

  const getAvailableFramesForLayout = (layoutId: DemoLayoutId): DemoTemplate[] => {
    const builtIn = getDemoFramesForLayout(layoutId);
    const publishedCustom = customFrames.filter((frame) => frame.published && frame.layout === layoutId);
    return [...builtIn, ...publishedCustom];
  };

  const selectLayout = (layoutId: DemoLayoutId) => {
    if (layoutId === selectedLayoutId) return;
    setSelectedLayoutId(layoutId);
    setSelectedTemplateId(getDefaultFrame(layoutId).id);
  };

  const selectFrame = (templateId: DemoTemplate['id']) => {
    const layout = getDemoLayout(selectedLayoutId);
    const available = getAvailableFramesForLayout(selectedLayoutId);
    const match = available.find((frame) => frame.id === templateId);
    if (match && match.photoCount === layout.photoCount) {
      setSelectedTemplateId(match.id);
    }
  };

  const startSession = useCallback((layoutId: DemoLayoutId) => {
    const layout = getDefaultFrame(layoutId);
    setSelectedLayoutId(layoutId);
    setSessionLayoutId(layoutId);
    setSelectedTemplateId(layout.id);
    setShotPhotoIndexes(Array.from({ length: layout.photoCount }, () => null));
    setCapturedPhotoUris(Array.from({ length: layout.photoCount }, () => null));
    setAdjustments(freshAdjustments(layout.photoCount));
    setActiveShot(0);
    setRetakeShotIndex(null);
    setPrintStatus('waiting');
    setUploadStatus('waiting');
    setComposedImageUri(null);
    setDownloadUrl(null);
    setDeliveryError(null);
    photoCursor.current = 0;
  }, []);

  const capturePhoto = (uri: string, requestedSlot?: number) => {
    const slotIndex = requestedSlot ?? retakeShotIndex ?? shotPhotoIndexes.findIndex((photo) => photo === null);
    if (slotIndex < 0 || slotIndex >= shotPhotoIndexes.length) return;

    setShotPhotoIndexes((current) => current.map((photo, index) => (index === slotIndex ? slotIndex % DEMO_PHOTOS.length : photo)));
    setCapturedPhotoUris((current) => current.map((existing, index) => (index === slotIndex ? uri : existing)));
    setActiveShot(slotIndex);
    setRetakeShotIndex(null);
  };

  const captureMockShot = (requestedSlot?: number) => {
    const slotIndex = requestedSlot ?? retakeShotIndex ?? shotPhotoIndexes.findIndex((photo) => photo === null);
    if (slotIndex < 0 || slotIndex >= shotPhotoIndexes.length) return;

    const photoIndex = photoCursor.current % DEMO_PHOTOS.length;
    photoCursor.current += 1;
    setShotPhotoIndexes((current) => current.map((photo, index) => (index === slotIndex ? photoIndex : photo)));
    setCapturedPhotoUris((current) => current.map((existing, index) => (index === slotIndex ? null : existing)));
    setActiveShot(slotIndex);
    setRetakeShotIndex(null);
  };

  const requestRetake = (slotIndex: number) => {
    const previousPhoto = shotPhotoIndexes[slotIndex];
    photoCursor.current = previousPhoto === null || previousPhoto === undefined ? 0 : (previousPhoto + 1) % DEMO_PHOTOS.length;
    setActiveShot(slotIndex);
    setRetakeShotIndex(slotIndex);
  };

  const adjustShot = (slotIndex: number, adjustment: Partial<ShotAdjustment>) => {
    setAdjustments((current) =>
      current.map((item, index) => {
        if (index !== slotIndex) return item;
        const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, adjustment.zoom ?? item.zoom));
        if (zoom <= MIN_ZOOM) {
          return { zoom: MIN_ZOOM, x: 0, y: 0 };
        }
        return {
          zoom,
          x: clampUnit(adjustment.x ?? item.x),
          y: clampUnit(adjustment.y ?? item.y),
        };
      })
    );
  };

  const resetAdjustment = (slotIndex: number) => adjustShot(slotIndex, { zoom: 1, x: 0, y: 0 });

  const startDemoDelivery = () => {
    setPrintStatus('ready');
    setUploadStatus('ready');
  };

  const previewDemoFailures = () => {
    setPrintStatus('failed');
    setUploadStatus('failed');
  };

  const setUploadPending = () => {
    setUploadStatus('uploading');
    setDeliveryError(null);
  };

  const setUploadReady = (url: string) => {
    setDownloadUrl(url);
    setDeliveryError(null);
    setUploadStatus('ready');
  };

  const setUploadFailed = (error: string) => {
    setDeliveryError(error);
    setUploadStatus('failed');
  };

  const clearSession = useCallback(() => {
    startSession('strip');
    setSessionLayoutId(null);
  }, [startSession]);

  const unlockOperator = (pin: string) => {
    const now = Date.now();
    if (pinLockoutUntil !== null && now < pinLockoutUntil) {
      return false;
    }
    if (pinLockoutUntil !== null && now >= pinLockoutUntil) {
      setPinLockoutUntil(null);
    }
    if (pin !== operatorPin) {
      const nextAttempts = failedPinAttempts + 1;
      setFailedPinAttempts(nextAttempts);
      if (nextAttempts >= MAX_PIN_ATTEMPTS) {
        setPinLockoutUntil(now + PIN_LOCKOUT_MS);
        setFailedPinAttempts(0);
      }
      return false;
    }
    setFailedPinAttempts(0);
    setPinLockoutUntil(null);
    setIsOperatorUnlocked(true);
    return true;
  };

  const lockOperator = () => {
    setIsOperatorUnlocked(false);
  };

  const updateOperatorSettings = ({ eventLabel: nextLabel, operatorPin: nextPin }: { eventLabel?: string; operatorPin?: string }) => {
    if (nextPin !== undefined && !isValidOperatorPin(nextPin)) {
      return false;
    }
    if (nextLabel !== undefined) {
      const trimmed = nextLabel.trim();
      setEventLabel(trimmed.length > 0 ? trimmed.toUpperCase() : DEFAULT_EVENT_LABEL);
    }
    if (nextPin !== undefined) {
      setOperatorPin(nextPin);
    }
    return true;
  };

  const importCustomFrame = ({
    name,
    layout,
    theme = 'linen',
    backgroundImageUri,
  }: {
    name: string;
    layout: DemoLayoutId;
    theme?: DemoFrameTheme;
    backgroundImageUri?: string;
  }): CustomFrame => {
    const layoutConfig = getDemoLayout(layout);
    const trimmedName = name.trim() || `Custom ${layoutConfig.name}`;
    const newFrame: CustomFrame = {
      id: `custom-${customFrameCounter.current++}`,
      name: trimmedName,
      detail: backgroundImageUri ? 'Custom imported artwork' : 'Custom operator frame',
      layout,
      photoCount: layoutConfig.photoCount,
      theme,
      backgroundImageUri,
      published: false,
    };
    setCustomFrames((current) => [...current, newFrame]);
    return newFrame;
  };

  const toggleCustomFramePublished = (frameId: string) => {
    setCustomFrames((current) =>
      current.map((frame) => {
        if (frame.id !== frameId) return frame;
        const nextPublished = !frame.published;
        if (!nextPublished && selectedTemplateId === frameId) {
          setSelectedTemplateId(getDefaultFrame(selectedLayoutId).id);
        }
        return { ...frame, published: nextPublished };
      })
    );
  };

  const removeCustomFrame = (frameId: string) => {
    setCustomFrames((current) => current.filter((frame) => frame.id !== frameId));
    if (selectedTemplateId === frameId) {
      setSelectedTemplateId(getDefaultFrame(selectedLayoutId).id);
    }
  };

  const selectedTemplate =
    customFrames.find((frame) => frame.id === selectedTemplateId && frame.published) ??
    getDemoTemplate(selectedTemplateId);

  return (
    <GuestSessionContext.Provider
      value={{
        selectedTemplateId,
        selectedTemplate,
        selectedLayoutId,
        sessionLayoutId,
        shotPhotoIndexes,
        capturedPhotoUris,
        activeShot,
        retakeShotIndex,
        adjustments,
        printStatus,
        uploadStatus,
        composedImageUri,
        downloadUrl,
        deliveryError,
        eventLabel,
        isOperatorUnlocked,
        isDefaultOperatorPin: operatorPin === DEFAULT_OPERATOR_PIN,
        pinLockoutUntil,
        failedPinAttempts,
        customFrames,
        getAvailableFramesForLayout,
        selectLayout,
        selectFrame,
        startSession,
        capturePhoto,
        captureMockShot,
        requestRetake,
        setActiveShot,
        adjustShot,
        resetAdjustment,
        startDemoDelivery,
        previewDemoFailures,
        retryDemoPrint: () => setPrintStatus('ready'),
        retryDemoUpload: () => setUploadStatus('ready'),
        setComposedImageUri,
        setUploadPending,
        setUploadReady,
        setUploadFailed,
        clearSession,
        unlockOperator,
        lockOperator,
        updateOperatorSettings,
        importCustomFrame,
        toggleCustomFramePublished,
        removeCustomFrame,
      }}>
      {children}
    </GuestSessionContext.Provider>
  );
}

export function useGuestSession() {
  const value = useContext(GuestSessionContext);
  if (!value) throw new Error('useGuestSession must be used inside GuestSessionProvider');
  return value;
}
