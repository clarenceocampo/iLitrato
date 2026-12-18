import { Platform } from 'react-native';

import type { DemoLayoutId } from '@/data/demo-templates';
import { getSupabaseConfig } from '@/lib/supabase';

const UPLOAD_TIMEOUT_MS = 20000;

export type DeliveryUploadResult = {
  downloadUrl: string;
  expiresAt: string;
};

export function isValidDeliveryUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function uploadKeepsakeToSupabase({
  imageUri,
  layout,
}: {
  imageUri: string;
  layout: DemoLayoutId;
}): Promise<DeliveryUploadResult> {
  const { url, anonKey, configured } = getSupabaseConfig();
  if (!configured) {
    throw new Error('Supabase is not configured. Check EXPO_PUBLIC_SUPABASE_* in .env.local.');
  }

  const formData = new FormData();
  formData.append('layout', layout);

  if (Platform.OS === 'web') {
    const blobResponse = await fetch(imageUri);
    const blob = await blobResponse.blob();
    formData.append('file', blob, 'ilitrato-keepsake.png');
  } else {
    formData.append('file', {
      uri: imageUri,
      name: 'ilitrato-keepsake.png',
      type: 'image/png',
    } as unknown as Blob);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${url}/functions/v1/create-delivery`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${anonKey}`,
        apikey: anonKey,
      },
      body: formData,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Upload timed out. Check your internet connection and retry.');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }

  const payload = (await response.json().catch(() => null)) as
    | { downloadUrl?: string; expiresAt?: string; error?: string; message?: string }
    | null;

  if (!response.ok || !payload?.downloadUrl) {
    const serverDetail = payload?.error || payload?.message;
    throw new Error(
      serverDetail
        ? `${serverDetail} (HTTP ${response.status})`
        : `Upload failed (HTTP ${response.status}). Check that create-delivery is deployed.`
    );
  }

  if (!isValidDeliveryUrl(payload.downloadUrl)) {
    throw new Error('Server returned an invalid download link.');
  }

  return {
    downloadUrl: payload.downloadUrl,
    expiresAt: payload.expiresAt ?? '',
  };
}
