import { buildPrintDocumentHtml, printKeepsake } from '@/lib/print';

describe('print service', () => {
  it('formats portrait 4x6 and landscape 6x4 print HTML', () => {
    const stripHtml = buildPrintDocumentHtml('data:image/png;base64,abc', 'strip');
    expect(stripHtml).toContain('size: 4in 6in');
    expect(stripHtml).toContain('data:image/png;base64,abc');

    const duoHtml = buildPrintDocumentHtml('data:image/png;base64,xyz', 'duo');
    expect(duoHtml).toContain('size: 6in 4in');
  });

  it('rejects unsafe image URIs', async () => {
    await expect(printKeepsake('javascript:alert(1)', 'strip')).rejects.toThrow(
      'Invalid keepsake image URI for printing.'
    );
  });

  it('reports native printer pending on non-web platforms', async () => {
    const result = await printKeepsake('file:///tmp/keepsake.png', 'strip');
    expect(result.printed).toBe(false);
    expect(result.reason).toContain('Mobile hardware printing');
  });
});
