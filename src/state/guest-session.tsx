import { createContext, useContext, useRef, useState, type ReactNode } from 'react';

import { DEMO_PHOTOS, getDefaultFrame, getDemoLayout, getDemoTemplate, type DemoLayoutId, type DemoTemplate } from '@/data/demo-templates';

export type ShotAdjustment = { zoom: number; x: number; y: number };
export type DemoStatus = 'waiting' | 'ready' | 'failed';

type GuestSessionValue = {
  selectedTemplateId: DemoTemplate['id'];
  selectedTemplate: DemoTemplate;
  selectedLayoutId: DemoLayoutId;
  sessionLayoutId: DemoLayoutId | null;
  shotPhotoIndexes: (number | null)[];
  activeShot: number;
  retakeShotIndex: number | null;
  adjustments: ShotAdjustment[];
  printStatus: DemoStatus;
  uploadStatus: DemoStatus;
  selectLayout: (layoutId: DemoLayoutId) => void;
  selectFrame: (templateId: DemoTemplate['id']) => void;
  startSession: (layoutId: DemoLayoutId) => void;
  captureMockShot: (slotIndex?: number) => void;
  requestRetake: (slotIndex: number) => void;
  setActiveShot: (slotIndex: number) => void;
  adjustShot: (slotIndex: number, adjustment: Partial<ShotAdjustment>) => void;
  nudgeShot: (slotIndex: number, x: number, y: number) => void;
  resetAdjustment: (slotIndex: number) => void;
  startDemoDelivery: () => void;
  previewDemoFailures: () => void;
  retryDemoPrint: () => void;
  retryDemoUpload: () => void;
  clearSession: () => void;
};

const GuestSessionContext = createContext<GuestSessionValue | null>(null);

const freshAdjustments = (count: number) =>
  Array.from({ length: count }, () => ({ zoom: 1, x: 0, y: 0 }));

export function GuestSessionProvider({ children }: { children: ReactNode }) {
  const [selectedLayoutId, setSelectedLayoutId] = useState<DemoLayoutId>('strip');
  const [sessionLayoutId, setSessionLayoutId] = useState<DemoLayoutId | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<DemoTemplate['id']>('classic');
  const [shotPhotoIndexes, setShotPhotoIndexes] = useState<(number | null)[]>([]);
  const [activeShot, setActiveShot] = useState(0);
  const [retakeShotIndex, setRetakeShotIndex] = useState<number | null>(null);
  const [adjustments, setAdjustments] = useState<ShotAdjustment[]>([]);
  const [printStatus, setPrintStatus] = useState<DemoStatus>('waiting');
  const [uploadStatus, setUploadStatus] = useState<DemoStatus>('waiting');
  const photoCursor = useRef(0);

  const selectLayout = (layoutId: DemoLayoutId) => {
    if (layoutId === selectedLayoutId) return;
    setSelectedLayoutId(layoutId);
    setSelectedTemplateId(getDefaultFrame(layoutId).id);
  };

  const selectFrame = (templateId: DemoTemplate['id']) => {
    const template = getDemoTemplate(templateId);
    const layout = getDemoLayout(selectedLayoutId);
    if (template.layout === layout.id && template.photoCount === layout.photoCount) setSelectedTemplateId(template.id);
  };

  const startSession = (layoutId: DemoLayoutId) => {
    const layout = getDefaultFrame(layoutId);
    setSelectedLayoutId(layoutId);
    setSessionLayoutId(layoutId);
    setSelectedTemplateId(layout.id);
    setShotPhotoIndexes(Array.from({ length: layout.photoCount }, () => null));
    setAdjustments(freshAdjustments(layout.photoCount));
    setActiveShot(0);
    setRetakeShotIndex(null);
    setPrintStatus('waiting');
    setUploadStatus('waiting');
    photoCursor.current = 0;
  };

  const captureMockShot = (requestedSlot?: number) => {
    const slotIndex = requestedSlot ?? retakeShotIndex ?? shotPhotoIndexes.findIndex((photo) => photo === null);
    if (slotIndex < 0 || slotIndex >= shotPhotoIndexes.length) return;

    const photoIndex = photoCursor.current % DEMO_PHOTOS.length;
    photoCursor.current += 1;
    setShotPhotoIndexes((current) => current.map((photo, index) => (index === slotIndex ? photoIndex : photo)));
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
      current.map((item, index) => (index === slotIndex ? { ...item, ...adjustment } : item))
    );
  };

  const nudgeShot = (slotIndex: number, x: number, y: number) => {
    setAdjustments((current) =>
      current.map((item, index) =>
        index === slotIndex
          ? { ...item, x: Math.max(-24, Math.min(24, item.x + x)), y: Math.max(-24, Math.min(24, item.y + y)) }
          : item
      )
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

  const clearSession = () => {
    startSession('strip');
    setSessionLayoutId(null);
  };
  const selectedTemplate = getDemoTemplate(selectedTemplateId);

  return (
    <GuestSessionContext.Provider
      value={{
        selectedTemplateId,
        selectedTemplate,
        selectedLayoutId,
        sessionLayoutId,
        shotPhotoIndexes,
        activeShot,
        retakeShotIndex,
        adjustments,
        printStatus,
        uploadStatus,
        selectLayout,
        selectFrame,
        startSession,
        captureMockShot,
        requestRetake,
        setActiveShot,
        adjustShot,
        nudgeShot,
        resetAdjustment,
        startDemoDelivery,
        previewDemoFailures,
        retryDemoPrint: () => setPrintStatus('ready'),
        retryDemoUpload: () => setUploadStatus('ready'),
        clearSession,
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
