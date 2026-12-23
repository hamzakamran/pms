import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NotFound,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../env';
import { HttpError } from './http-error';

const UPLOAD_SECONDS = 15 * 60;
const OPEN_SECONDS = 5 * 60;

function connect() {
  const { R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = env;
  if (!R2_ENDPOINT || !R2_BUCKET || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) return null;
  const client = new S3Client({
    region: 'auto',
    endpoint: R2_ENDPOINT,
    forcePathStyle: true,
    credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
    // Otherwise signed upload links demand a checksum that browsers don't send.
    requestChecksumCalculation: 'WHEN_REQUIRED',
  });
  return { client, bucket: R2_BUCKET };
}

const connection = connect();

function storage() {
  if (!connection) {
    throw new HttpError(503, "File storage isn't set up yet. Add the R2 settings to the API.");
  }
  return connection;
}

export function createUploadUrl(key: string, contentType: string) {
  const { client, bucket } = storage();
  return getSignedUrl(
    client,
    new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType }),
    { expiresIn: UPLOAD_SECONDS, signableHeaders: new Set(['content-type']) },
  );
}

type OpenOptions = { fileName: string; contentType: string; download: boolean };

export function createOpenUrl(key: string, { fileName, contentType, download }: OpenOptions) {
  const { client, bucket } = storage();
  const disposition = download ? 'attachment' : 'inline';
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      ResponseContentType: contentType,
      ResponseContentDisposition: `${disposition}; filename*=UTF-8''${encodeRfc5987(fileName)}`,
    }),
    { expiresIn: OPEN_SECONDS },
  );
}

/** The stored file's size, or null when nothing was uploaded. */
export async function findFileSize(key: string): Promise<number | null> {
  const { client, bucket } = storage();
  try {
    const file = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return file.ContentLength ?? 0;
  } catch (error) {
    if (error instanceof NotFound) return null;
    throw error;
  }
}

export async function deleteFile(key: string) {
  const { client, bucket } = storage();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

const encodeRfc5987 = (text: string) =>
  encodeURIComponent(text).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
