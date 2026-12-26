import { Platform } from 'react-native';

import type { DemoLayoutId } from '@/data/demo-templates';
import { getSupabaseConfig } from '@/lib/supabase';

const UPLOAD_TIMEOUT_MS = 20000;

type UploadPayload = {
  token?: string;
  downloadUrl?: string;
  expiresAt?: string;
  error?: string;
  message?: string;
};

export function resolveDeliveryUrl(payload: { token?: string; downloadUrl: string }, customBaseUrl?: string): string {
  const trimmedBase = customBaseUrl?.trim().replace(/\/+$/, '');
  if (trimmedBase && payload.token) {
    return `${trimmedBase}/d/${encodeURIComponent(payload.token)}`;
  }
  return payload.downloadUrl;
}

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

function postFormDataWithXhr(
  endpoint: string,
  anonKey: string,
  formData: FormData,
  timeoutMs: number
): Promise<{ status: number; bodyText: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint);
    xhr.timeout = timeoutMs;
    xhr.setRequestHeader('Authorization', `Bearer ${anonKey}`);
    xhr.setRequestHeader('apikey', anonKey);
    xhr.onload = () => resolve({ status: xhr.status, bodyText: xhr.responseText ?? '' });
    xhr.onerror = () => reject(new Error('Network request failed. Check your internet connection and retry.'));
    xhr.ontimeout = () => reject(new Error('Upload timed out. Check your internet connection and retry.'));
    xhr.send(formData);
  });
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
  const endpoint = `${url}/functions/v1/create-delivery`;

  let status = 0;
  let payload: UploadPayload | null = null;

  if (Platform.OS === 'web') {
    const blobResponse = await fetch(imageUri);
    const blob = await blobResponse.blob();
    formData.append('file', blob, 'ilitrato-keepsake.png');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(endpoint, {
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

    status = response.status;
    payload = (await response.json().catch(() => null)) as UploadPayload | null;
  } else {
    const normalizedUri = imageUri.startsWith('/') ? `file://${imageUri}` : imageUri;
    formData.append('file', {
      uri: normalizedUri,
      name: 'ilitrato-keepsake.png',
      type: 'image/png',
    } as unknown as Blob);

    const result = await postFormDataWithXhr(endpoint, anonKey, formData, UPLOAD_TIMEOUT_MS);
    status = result.status;
    try {
      payload = JSON.parse(result.bodyText) as UploadPayload | null;
    } catch {
      payload = null;
    }
  }

  if (status < 200 || status >= 300 || !payload?.downloadUrl) {
    const serverDetail = payload?.error || payload?.message;
    throw new Error(
      serverDetail
        ? `${serverDetail} (HTTP ${status})`
        : `Upload failed (HTTP ${status}). Check that create-delivery is deployed.`
    );
  }

  const finalUrl = resolveDeliveryUrl(
    { token: payload.token, downloadUrl: payload.downloadUrl },
    process.env.EXPO_PUBLIC_DELIVERY_BASE_URL
  );

  if (!isValidDeliveryUrl(finalUrl)) {
    throw new Error('Server returned an invalid download link.');
  }

  return {
    downloadUrl: finalUrl,
    expiresAt: payload.expiresAt ?? '',
  };
}
