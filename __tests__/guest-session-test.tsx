import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import {
  DEFAULT_EVENT_LABEL,
  DEFAULT_OPERATOR_PIN,
  GuestSessionProvider,
  isValidOperatorPin,
  MAX_PIN_ATTEMPTS,
  useGuestSession,
} from '@/state/guest-session';

const wrapper = ({ children }: { children: ReactNode }) => (
  <GuestSessionProvider>{children}</GuestSessionProvider>
);

describe('GuestSessionProvider', () => {
  it('throws when useGuestSession is called outside GuestSessionProvider', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await expect(renderHook(() => useGuestSession())).rejects.toThrow(
        'useGuestSession must be used inside GuestSessionProvider'
      );
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });

  it('updates layout and restricts frame selection to compatible frames', async () => {
    const { result } = await renderHook(() => useGuestSession(), { wrapper });

    await act(() => result.current.selectLayout('polaroid'));
    expect(result.current.selectedLayoutId).toBe('polaroid');
    expect(result.current.selectedTemplateId).toBe('garden');

    // Incompatible frame for polaroid should be ignored
    await act(() => result.current.selectFrame('classic'));
    expect(result.current.selectedTemplateId).toBe('garden');

    // Compatible frame should be applied
    await act(() => result.current.selectFrame('polaroid-rose'));
    expect(result.current.selectedTemplateId).toBe('polaroid-rose');
  });

  it('runs capture, retake, adjustments, and clearSession', async () => {
    const { result } = await renderHook(() => useGuestSession(), { wrapper });

    await act(() => result.current.startSession('duo'));
    expect(result.current.sessionLayoutId).toBe('duo');
    expect(result.current.shotPhotoIndexes).toEqual([null, null]);

    await act(() => result.current.capturePhoto('file:///tmp/photo-1.jpg'));
    await act(() => result.current.capturePhoto('file:///tmp/photo-2.jpg'));
    expect(result.current.shotPhotoIndexes).toEqual([0, 1]);
    expect(result.current.capturedPhotoUris).toEqual(['file:///tmp/photo-1.jpg', 'file:///tmp/photo-2.jpg']);

    // Unsafe media URI should be rejected
    await act(() => result.current.requestRetake(0));
    expect(result.current.retakeShotIndex).toBe(0);
    await act(() => result.current.capturePhoto('javascript:alert(1)'));
    expect(result.current.capturedPhotoUris[0]).toBe('file:///tmp/photo-1.jpg');

    // Valid retake replaces slot 0
    await act(() => result.current.capturePhoto('file:///tmp/photo-1-retake.jpg'));
    expect(result.current.capturedPhotoUris[0]).toBe('file:///tmp/photo-1-retake.jpg');
    expect(result.current.retakeShotIndex).toBeNull();

    // Adjustments clamp x/y to [-1, 1] and reset when zooming back to 100%
    await act(() => result.current.adjustShot(0, { zoom: 1.5, x: 1.5, y: -1.5 }));
    expect(result.current.adjustments[0]).toEqual({ zoom: 1.5, x: 1, y: -1 });

    await act(() => result.current.adjustShot(0, { zoom: 1 }));
    expect(result.current.adjustments[0]).toEqual({ zoom: 1, x: 0, y: 0 });

    await act(() => result.current.adjustShot(0, { zoom: 1.8, x: 0.25, y: -0.25 }));
    await act(() => result.current.resetAdjustment(0));
    expect(result.current.adjustments[0]).toEqual({ zoom: 1, x: 0, y: 0 });

    // Clearing session resets sessionLayoutId and defaults to strip
    await act(() => result.current.clearSession());
    expect(result.current.sessionLayoutId).toBeNull();
    expect(result.current.selectedLayoutId).toBe('strip');
  });

  it('stores and clears live captured photo URIs', async () => {
    const { result } = await renderHook(() => useGuestSession(), { wrapper });

    await act(() => result.current.startSession('duo'));
    expect(result.current.capturedPhotoUris).toEqual([null, null]);

    await act(() => result.current.capturePhoto('file:///tmp/shot-1.jpg'));
    expect(result.current.capturedPhotoUris).toEqual(['file:///tmp/shot-1.jpg', null]);
    expect(result.current.shotPhotoIndexes[0]).not.toBeNull();

    await act(() => result.current.clearSession());
    expect(result.current.capturedPhotoUris).toEqual([null, null, null]);
  });

  it('unlocks, updates settings, validates PINs, and locks back to guest mode', async () => {
    const { result } = await renderHook(() => useGuestSession(), { wrapper });

    expect(result.current.isOperatorUnlocked).toBe(false);
    expect(result.current.eventLabel).toBe(DEFAULT_EVENT_LABEL);
    expect(isValidOperatorPin('1234')).toBe(true);
    expect(isValidOperatorPin('12a4')).toBe(false);

    let unlocked = false;
    await act(() => {
      unlocked = result.current.unlockOperator('0000');
    });
    expect(unlocked).toBe(false);
    expect(result.current.isOperatorUnlocked).toBe(false);

    await act(() => {
      unlocked = result.current.unlockOperator(DEFAULT_OPERATOR_PIN);
    });
    expect(unlocked).toBe(true);
    expect(result.current.isOperatorUnlocked).toBe(true);

    let saved = true;
    await act(() => {
      saved = result.current.updateOperatorSettings({ operatorPin: '12' });
    });
    expect(saved).toBe(false);

    await act(() => {
      saved = result.current.updateOperatorSettings({
        eventLabel: 'clarence & alex',
        operatorPin: '4321',
        autoPrintEnabled: false,
      });
    });
    expect(saved).toBe(true);
    expect(result.current.eventLabel).toBe('CLARENCE & ALEX');
    expect(result.current.autoPrintEnabled).toBe(false);

    await act(() => result.current.lockOperator());
    expect(result.current.isOperatorUnlocked).toBe(false);

    await act(() => {
      unlocked = result.current.unlockOperator('4321');
    });
    expect(unlocked).toBe(true);
  });

  it('imports custom frames into Operator Mode and toggles Guest Mode availability', async () => {
    const { result } = await renderHook(() => useGuestSession(), { wrapper });

    const initialStripCount = result.current.getAvailableFramesForLayout('strip').length;

    let importedId = '';
    await act(() => {
      const created = result.current.importCustomFrame({
        name: 'Garden Wedding',
        layout: 'strip',
        theme: 'rose',
        backgroundImageUri: 'file:///tmp/frame.png',
      });
      importedId = created.id;
    });

    // Kept in Operator Mode until published
    expect(result.current.customFrames).toHaveLength(1);
    expect(result.current.customFrames[0].published).toBe(false);
    expect(result.current.getAvailableFramesForLayout('strip')).toHaveLength(initialStripCount);

    // Publish to Guest Mode and select it
    await act(() => result.current.toggleCustomFramePublished(importedId));
    expect(result.current.customFrames[0].published).toBe(true);
    expect(result.current.getAvailableFramesForLayout('strip')).toHaveLength(initialStripCount + 1);

    await act(() => result.current.selectFrame(importedId));
    expect(result.current.selectedTemplateId).toBe(importedId);
    expect(result.current.selectedTemplate.backgroundImageUri).toBe('file:///tmp/frame.png');

    // Unpublish reverts active guest selection back to default frame
    await act(() => result.current.toggleCustomFramePublished(importedId));
    expect(result.current.getAvailableFramesForLayout('strip')).toHaveLength(initialStripCount);
    expect(result.current.selectedTemplateId).toBe('classic');

    // Remove cleans up customFrames
    await act(() => result.current.removeCustomFrame(importedId));
    expect(result.current.customFrames).toHaveLength(0);
  });

  it('tracks composed image URI and delivery upload transitions', async () => {
    const { result } = await renderHook(() => useGuestSession(), { wrapper });

    await act(() => result.current.startSession('strip'));
    await act(() => result.current.setComposedImageUri('file:///tmp/composed.png'));
    await act(() => result.current.setUploadPending());
    expect(result.current.composedImageUri).toBe('file:///tmp/composed.png');
    expect(result.current.uploadStatus).toBe('uploading');

    await act(() => result.current.setUploadFailed('Network offline'));
    expect(result.current.uploadStatus).toBe('failed');
    expect(result.current.deliveryError).toBe('Network offline');

    await act(() => result.current.setUploadReady('https://example.supabase.co/functions/v1/download-delivery?token=abc'));
    expect(result.current.uploadStatus).toBe('ready');
    expect(result.current.downloadUrl).toContain('download-delivery?token=abc');
    expect(result.current.deliveryError).toBeNull();

    await act(() => result.current.clearSession());
    expect(result.current.composedImageUri).toBeNull();
    expect(result.current.downloadUrl).toBeNull();
  });

  it('locks operator PIN entry after repeated failed attempts', async () => {
    const { result } = await renderHook(() => useGuestSession(), { wrapper });

    for (let i = 0; i < MAX_PIN_ATTEMPTS; i += 1) {
      await act(() => {
        expect(result.current.unlockOperator('0000')).toBe(false);
      });
    }

    expect(result.current.pinLockoutUntil).not.toBeNull();
    await act(() => {
      expect(result.current.unlockOperator(DEFAULT_OPERATOR_PIN)).toBe(false);
    });
  });
});
