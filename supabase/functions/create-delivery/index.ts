// @ts-nocheck — Deno Edge Function
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_LAYOUTS = new Set(['strip', 'polaroid', 'duo', 'grid']);
const ALLOWED_MIME_TYPES = new Map([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/webp', 'webp'],
]);
const MAX_FILE_BYTES = 15 * 1024 * 1024;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function matchesImageSignature(bytes: Uint8Array, ext: string): boolean {
  if (bytes.length < 12) return false;
  if (ext === 'png') {
    return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (ext === 'jpg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (ext === 'webp') {
    return (
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    );
  }
  return false;
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function generateShortToken(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return Response.json({ error: 'Server not configured' }, { status: 500, headers: corsHeaders });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const layout = String(formData.get('layout') ?? '');

    if (!ALLOWED_LAYOUTS.has(layout)) {
      return Response.json({ error: 'Invalid layout' }, { status: 400, headers: corsHeaders });
    }
    if (!(file instanceof File)) {
      return Response.json({ error: 'Missing image file' }, { status: 400, headers: corsHeaders });
    }

    const ext = ALLOWED_MIME_TYPES.get(file.type);
    if (!ext) {
      return Response.json({ error: 'Unsupported image type' }, { status: 400, headers: corsHeaders });
    }
    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      return Response.json({ error: 'File size out of allowed range' }, { status: 400, headers: corsHeaders });
    }

    const buffer = await file.arrayBuffer();
    if (!matchesImageSignature(new Uint8Array(buffer), ext)) {
      return Response.json({ error: 'Invalid image file content' }, { status: 400, headers: corsHeaders });
    }

    const token = generateShortToken();
    const tokenHash = await sha256Hex(token);
    const storagePath = `deliveries/${crypto.randomUUID()}.${ext}`;

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const { error: uploadError } = await supabase.storage
      .from('keepsakes')
      .upload(storagePath, buffer, { contentType: file.type, upsert: false });

    if (uploadError) {
      console.error('create-delivery storage error', uploadError.code ?? uploadError.name);
      return Response.json({ error: 'Storage upload failed' }, { status: 500, headers: corsHeaders });
    }

    const { data: row, error: insertError } = await supabase
      .from('deliveries')
      .insert({ token_hash: tokenHash, storage_path: storagePath, layout })
      .select('expires_at')
      .single();

    if (insertError || !row) {
      console.error('create-delivery db error', insertError?.code ?? 'no-row');
      await supabase.storage.from('keepsakes').remove([storagePath]);
      return Response.json({ error: 'Failed to create delivery record' }, { status: 500, headers: corsHeaders });
    }

    const downloadUrl = `${supabaseUrl}/functions/v1/download-delivery?t=${token}`;
    return Response.json({ token, downloadUrl, expiresAt: row.expires_at }, { status: 201, headers: corsHeaders });
  } catch {
    return Response.json({ error: 'Invalid upload request' }, { status: 400, headers: corsHeaders });
  }
});
