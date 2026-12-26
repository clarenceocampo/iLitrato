import { isValidDeliveryUrl, resolveDeliveryUrl } from '@/lib/delivery';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

describe('supabase client helper', () => {
  it('returns null when EXPO_PUBLIC_SUPABASE_* env vars are not set', () => {
    if (!isSupabaseConfigured) {
      expect(getSupabaseClient()).toBeNull();
    } else {
      expect(getSupabaseClient()).not.toBeNull();
    }
  });

  it('validates HTTPS delivery URLs', () => {
    expect(isValidDeliveryUrl('https://example.supabase.co/functions/v1/download-delivery?token=abc')).toBe(true);
    expect(isValidDeliveryUrl('http://example.supabase.co/functions/v1/download-delivery?token=abc')).toBe(false);
    expect(isValidDeliveryUrl('javascript:alert(1)')).toBe(false);
  });

  it('uses custom delivery base URL when provided', () => {
    expect(
      resolveDeliveryUrl(
        { token: 'kX9mP2qR7vL4nW8zB1cD3e', downloadUrl: 'https://proj.supabase.co/functions/v1/download-delivery?t=kX9mP2qR7vL4nW8zB1cD3e' },
        'https://ilitrato.vercel.app/'
      )
    ).toBe('https://ilitrato.vercel.app/d/kX9mP2qR7vL4nW8zB1cD3e');
  });
});
