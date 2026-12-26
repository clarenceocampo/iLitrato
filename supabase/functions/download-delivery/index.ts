// @ts-nocheck — Deno Edge Function
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function textResponse(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    },
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'GET') {
    return textResponse('Method not allowed', 405);
  }

  const url = new URL(req.url);
  const token = url.searchParams.get('t') ?? url.searchParams.get('token') ?? '';
  if (!/^[A-Za-z0-9_-]{22}$|^[a-f0-9]{64}$/.test(token)) {
    return textResponse('This photo link is invalid or has expired.', 404);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return textResponse('Download service is not configured.', 500);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const tokenHash = await sha256Hex(token);
  const { data: delivery, error } = await supabase
    .from('deliveries')
    .select('storage_path, expires_at, deleted_at')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (error || !delivery || delivery.deleted_at || new Date(delivery.expires_at) <= new Date()) {
    return textResponse('This keepsake link has expired or is no longer available.', 410);
  }

  const { data: signed, error: signError } = await supabase.storage
    .from('keepsakes')
    .createSignedUrl(delivery.storage_path, 120, { download: 'ilitrato-keepsake.png' });

  if (signError || !signed?.signedUrl) {
    return textResponse('Could not prepare your photo download. Please try again.', 500);
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: signed.signedUrl,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    },
  });
});
