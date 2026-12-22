import { S3Client, DeleteObjectsCommand } from '@aws-sdk/client-s3';

export function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() || '';
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || '';
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || '';
  const bucketName = process.env.R2_BUCKET_NAME?.trim() || '';
  const publicUrl = (process.env.R2_PUBLIC_URL?.trim() || '').replace(/\/+$/, '');

  // R2_PUBLIC_URL bersifat opsional karena gambar disajikan lewat /api/r2/image
  const isConfigured = Boolean(
    accountId && accessKeyId && secretAccessKey && bucketName
  );

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl,
    isConfigured,
  };
}

export function createR2Client() {
  const { accountId, accessKeyId, secretAccessKey } = getR2Config();

  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

export function extractR2KeyFromUrl(url: string, publicUrl?: string): string | null {
  if (!url) return null;

  // Format 1: Proxy internal (/api/r2/image?key=articles/...)
  if (url.includes('/api/r2/image')) {
    try {
      const parsed = new URL(url, 'http://localhost');
      const key = parsed.searchParams.get('key');
      if (key) return key;
    } catch {
      // Abaikan jika gagal parse
    }
  }

  // Format 2: URL publik R2 (jika sebelumnya pernah tersimpan memakai R2_PUBLIC_URL)
  if (publicUrl) {
    const cleanPublicUrl = publicUrl.replace(/\/+$/, '');
    if (url.startsWith(cleanPublicUrl + '/')) {
      const key = url.slice(cleanPublicUrl.length + 1).split('?')[0];
      return key || null;
    }
  }

  // Format 3: Fallback jika URL mengandung path /articles/...
  const match = url.match(/\/(articles\/[^?#]+)/);
  if (match && match[1]) {
    return decodeURIComponent(match[1]);
  }

  return null;
}

export async function deleteR2ImagesByUrls(urls: string[]): Promise<number> {
  const config = getR2Config();
  if (!config.isConfigured || !urls || urls.length === 0) return 0;

  const keys = urls
    .map((url) => extractR2KeyFromUrl(url, config.publicUrl))
    .filter((key): key is string => Boolean(key));

  if (keys.length === 0) return 0;

  const client = createR2Client();
  await client.send(
    new DeleteObjectsCommand({
      Bucket: config.bucketName,
      Delete: {
        Objects: keys.map((Key) => ({ Key })),
        Quiet: true,
      },
    })
  );

  return keys.length;
}
