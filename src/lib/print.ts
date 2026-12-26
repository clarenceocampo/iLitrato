import { Platform } from 'react-native';

import type { DemoLayoutId } from '@/data/demo-templates';

export type PrintResult = {
  printed: boolean;
  reason?: string;
};

function isSafeImageUri(uri: string): boolean {
  return uri.startsWith('data:image/') || uri.startsWith('blob:') || uri.startsWith('https://') || uri.startsWith('file://');
}

export function buildPrintDocumentHtml(imageUri: string, layout: DemoLayoutId): string {
  const isLandscape = layout === 'duo';
  const escapedSrc = imageUri.replace(/"/g, '&quot;');
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>iLitrato Print</title>
  <style>
    @page { size: ${isLandscape ? '6in 4in' : '4in 6in'}; margin: 0; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #ffffff;
    }
    img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      display: block;
    }
  </style>
</head>
<body>
  <img src="${escapedSrc}" alt="iLitrato keepsake" />
</body>
</html>`;
}

export async function printKeepsake(imageUri: string, layout: DemoLayoutId): Promise<PrintResult> {
  if (!isSafeImageUri(imageUri)) {
    throw new Error('Invalid keepsake image URI for printing.');
  }

  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return {
      printed: false,
      reason: 'Mobile hardware printing requires a native printer adapter or expo-print.',
    };
  }

  return new Promise<PrintResult>((resolve, reject) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.setAttribute('aria-hidden', 'true');

    const cleanup = () => {
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 500);
    };

    iframe.onload = () => {
      try {
        const win = iframe.contentWindow;
        if (!win) {
          cleanup();
          reject(new Error('Could not open browser print frame.'));
          return;
        }
        win.focus();
        win.print();
        cleanup();
        resolve({ printed: true });
      } catch (error) {
        cleanup();
        reject(error instanceof Error ? error : new Error('Browser print failed.'));
      }
    };

    document.body.appendChild(iframe);
    const doc = iframe.contentDocument;
    if (!doc) {
      cleanup();
      reject(new Error('Could not initialize print document.'));
      return;
    }
    doc.open();
    doc.write(buildPrintDocumentHtml(imageUri, layout));
    doc.close();
  });
}
