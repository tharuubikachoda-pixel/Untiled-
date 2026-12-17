import {
  MAX_AUDIO_FILE_BYTES,
  MAX_PHOTO_DATA_URL_LENGTH,
  MAX_VIDEO_FILE_BYTES,
} from './birthday';

export interface EncodedAudioPayload {
  mimeType: string;
  fileName: string;
  chunks: string[];
}

export interface EncodedVideoPayload {
  mimeType: string;
  fileName: string;
  chunks: string[];
}

export const AUDIO_CHUNK_CHAR_LIMIT = 450000;
export const MAX_AUDIO_CHUNKS = 12;
export const VIDEO_CHUNK_CHAR_LIMIT = 450000;
export const MAX_VIDEO_CHUNKS = 45;

function resolvePlayableVideoMime(file: File): string {
  const rawType = (file.type || '').toLowerCase();
  if (rawType === 'video/webm') return 'video/webm';
  if (rawType === 'video/ogg') return 'video/ogg';
  if (rawType === 'video/mp4') return 'video/mp4';
  if (rawType === 'video/quicktime' || /\.(mov|m4v|mp4)$/i.test(file.name)) {
    return 'video/mp4';
  }
  if (/\.webm$/i.test(file.name)) return 'video/webm';
  return rawType.startsWith('video/') ? rawType : 'video/mp4';
}

export async function encodeVideoFileToChunks(file: File): Promise<EncodedVideoPayload> {
  const hasVideoExtension = /\.(mp4|mov|m4v|webm|3gp|mkv|avi)$/i.test(file.name);
  if (!file.type.startsWith('video/') && !hasVideoExtension) {
    throw new Error('Please choose a valid video file (MP4, MOV, or WebM).');
  }
  if (file.size > MAX_VIDEO_FILE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`Video is ${sizeMb} MB — please select a clip 15 MB or smaller.`);
  }

  const buffer = await file.arrayBuffer();
  const base64 = arrayBufferToBase64(buffer);
  const chunks: string[] = [];
  for (let offset = 0; offset < base64.length; offset += VIDEO_CHUNK_CHAR_LIMIT) {
    chunks.push(base64.slice(offset, offset + VIDEO_CHUNK_CHAR_LIMIT));
  }

  if (chunks.length === 0 || chunks.length > MAX_VIDEO_CHUNKS) {
    throw new Error('Video file exceeds the 15 MB limit.');
  }

  return {
    mimeType: resolvePlayableVideoMime(file),
    fileName: file.name,
    chunks,
  };
}

export async function compressPhotoFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected photo.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not process the selected photo.'));
    image.src = rawDataUrl;
  });

  const maxSide = 900;
  let targetWidth = img.naturalWidth || img.width;
  let targetHeight = img.naturalHeight || img.height;

  if (targetWidth > maxSide || targetHeight > maxSide) {
    const scale = Math.min(maxSide / targetWidth, maxSide / targetHeight);
    targetWidth = Math.max(1, Math.round(targetWidth * scale));
    targetHeight = Math.max(1, Math.round(targetHeight * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image canvas is unavailable in this browser.');
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const qualities = [0.84, 0.72, 0.58, 0.44];
  for (const quality of qualities) {
    const encoded = canvas.toDataURL('image/jpeg', quality);
    if (encoded.length <= MAX_PHOTO_DATA_URL_LENGTH) {
      return encoded;
    }
  }

  // Last-resort downscale for ultra-high-entropy photos
  const fallbackCanvas = document.createElement('canvas');
  fallbackCanvas.width = Math.max(1, Math.round(targetWidth * 0.55));
  fallbackCanvas.height = Math.max(1, Math.round(targetHeight * 0.55));
  const fCtx = fallbackCanvas.getContext('2d');
  if (!fCtx) {
    throw new Error('Unable to compress photo.');
  }
  fCtx.drawImage(canvas, 0, 0, fallbackCanvas.width, fallbackCanvas.height);
  const smallest = fallbackCanvas.toDataURL('image/jpeg', 0.55);
  if (smallest.length > MAX_PHOTO_DATA_URL_LENGTH) {
    throw new Error('Photo is still too large after compression. Please pick a smaller image.');
  }
  return smallest;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const blockSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += blockSize) {
    const slice = bytes.subarray(i, i + blockSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function encodeAudioFileToChunks(file: File): Promise<EncodedAudioPayload> {
  const hasAudioExtension = /\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(file.name);
  if (!file.type.startsWith('audio/') && !hasAudioExtension) {
    throw new Error('Please upload an audio file (MP3, WAV, OGG, or M4A).');
  }
  if (file.size > MAX_AUDIO_FILE_BYTES) {
    throw new Error('Audio file must be 3 MB or smaller.');
  }

  const buffer = await file.arrayBuffer();
  const base64 = arrayBufferToBase64(buffer);
  const chunks: string[] = [];
  for (let offset = 0; offset < base64.length; offset += AUDIO_CHUNK_CHAR_LIMIT) {
    chunks.push(base64.slice(offset, offset + AUDIO_CHUNK_CHAR_LIMIT));
  }

  if (chunks.length === 0 || chunks.length > MAX_AUDIO_CHUNKS) {
    throw new Error('Audio file exceeds the maximum allowed size.');
  }

  return {
    mimeType: file.type || 'audio/mpeg',
    fileName: file.name,
    chunks,
  };
}

export function decodeChunksToObjectUrl(
  chunks: Array<{ index: number; mimeType: string; data: string }>,
  fallbackMimeType = 'audio/mpeg'
): string | null {
  if (chunks.length === 0) return null;
  const sorted = [...chunks].sort((a, b) => a.index - b.index);
  const fullBase64 = sorted.map((c) => c.data).join('');
  const bytes = base64ToUint8Array(fullBase64);
  const rawMime = sorted[0]?.mimeType || fallbackMimeType;
  const mimeType = rawMime === 'video/quicktime' ? 'video/mp4' : rawMime;
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
  return URL.createObjectURL(blob);
}
