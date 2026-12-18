import { isValidDeliveryUrl } from '@/lib/delivery';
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
});
