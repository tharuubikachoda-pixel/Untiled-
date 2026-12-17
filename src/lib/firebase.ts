import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  collectWishPhotos,
  derivePasscodeFromDob,
  generateWishId,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PHOTO_DATA_URL_LENGTH,
  type BirthdayWishInput,
  type BirthdayWishRecord,
} from '../utils/birthday';
import {
  decodeChunksToObjectUrl,
  type EncodedAudioPayload,
  type EncodedVideoPayload,
} from '../utils/media';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInAdminWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export async function createBirthdayWish(
  input: BirthdayWishInput,
  audioPayload: EncodedAudioPayload | null,
  videoPayload: EncodedVideoPayload | null = null,
  onProgress?: (percent: number) => void
): Promise<BirthdayWishRecord> {
  const wishId = generateWishId();
  const wishPath = `wishes/${wishId}`;

  const recipientName = input.recipientName.trim().slice(0, MAX_NAME_LENGTH);
  const senderName = input.senderName.trim().slice(0, MAX_NAME_LENGTH);
  const message = input.message.trim().slice(0, MAX_MESSAGE_LENGTH);
  const allPhotos = collectWishPhotos(input).map((p) => p.slice(0, MAX_PHOTO_DATA_URL_LENGTH));
  const photoDataUrl = allPhotos[0] ?? '';
  const secondaryPhotoDataUrl = allPhotos[1] ?? '';
  const photo3DataUrl = allPhotos[2] ?? '';
  const photo4DataUrl = allPhotos[3] ?? '';
  const photo5DataUrl = allPhotos[4] ?? '';

  const passcode = /^\d{4}$/.test(input.passcode)
    ? input.passcode
    : derivePasscodeFromDob(input.dateOfBirth);

  const chunks = input.musicType === 'upload' && audioPayload ? audioPayload.chunks : [];
  const musicType =
    input.musicType === 'upload' && chunks.length === 0 ? 'none' : input.musicType;
  const musicPresetId = musicType === 'preset' ? input.musicPresetId.slice(0, 40) : '';
  const musicTitle =
    musicType === 'none' ? '' : input.musicTitle.trim().slice(0, 120);

  const videoChunks = videoPayload ? videoPayload.chunks : [];
  const videoTitle =
    videoChunks.length > 0
      ? (input.videoTitle || videoPayload?.fileName || 'Birthday Video').trim().slice(0, 120)
      : '';

  const batch = writeBatch(db);
  const wishRef = doc(db, 'wishes', wishId);

  batch.set(wishRef, {
    id: wishId,
    recipientName,
    senderName,
    dateOfBirth: input.dateOfBirth,
    passcode,
    message,
    photoDataUrl,
    secondaryPhotoDataUrl,
    photo3DataUrl,
    photo4DataUrl,
    photo5DataUrl,
    videoTitle,
    videoChunkCount: videoChunks.length,
    musicType,
    musicPresetId,
    musicTitle,
    audioChunkCount: chunks.length,
    theme: input.theme,
    createdAt: serverTimestamp(),
  });

  if (musicType === 'upload' && audioPayload) {
    chunks.forEach((chunkData, index) => {
      const chunkRef = doc(db, 'wishes', wishId, 'audioChunks', `chunk_${index}`);
      batch.set(chunkRef, {
        index,
        mimeType: audioPayload.mimeType.slice(0, 60),
        data: chunkData,
        createdAt: serverTimestamp(),
      });
    });
  }

  try {
    onProgress?.(videoChunks.length > 0 ? 15 : 60);
    await batch.commit();

    if (videoPayload && videoChunks.length > 0) {
      const CHUNKS_PER_BATCH = 8;
      for (let start = 0; start < videoChunks.length; start += CHUNKS_PER_BATCH) {
        const videoBatch = writeBatch(db);
        const slice = videoChunks.slice(start, start + CHUNKS_PER_BATCH);
        slice.forEach((chunkData, offset) => {
          const index = start + offset;
          const chunkRef = doc(db, 'wishes', wishId, 'videoChunks', `chunk_${index}`);
          videoBatch.set(chunkRef, {
            index,
            mimeType: videoPayload.mimeType.slice(0, 60),
            data: chunkData,
            createdAt: serverTimestamp(),
          });
        });
        await videoBatch.commit();
        const done = Math.min(videoChunks.length, start + CHUNKS_PER_BATCH);
        onProgress?.(Math.round(15 + (done / videoChunks.length) * 85));
      }
    }
    onProgress?.(100);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, wishPath);
  }

  return {
    id: wishId,
    recipientName,
    senderName,
    dateOfBirth: input.dateOfBirth,
    passcode,
    message,
    photoDataUrl,
    secondaryPhotoDataUrl,
    photo3DataUrl,
    photo4DataUrl,
    photo5DataUrl,
    photos: allPhotos,
    videoTitle,
    videoChunkCount: videoChunks.length,
    musicType,
    musicPresetId,
    musicTitle,
    audioChunkCount: chunks.length,
    theme: input.theme,
    createdAtMs: Date.now(),
  };
}

export async function fetchBirthdayWishById(wishId: string): Promise<{
  wish: BirthdayWishRecord | null;
  audioObjectUrl: string | null;
  videoObjectUrl: string | null;
}> {
  const wishPath = `wishes/${wishId}`;
  try {
    const snap = await getDoc(doc(db, 'wishes', wishId));
    if (!snap.exists()) {
      return { wish: null, audioObjectUrl: null, videoObjectUrl: null };
    }

    const data = snap.data();
    const createdAtTs = data.createdAt as Timestamp | undefined;
    const dob = String(data.dateOfBirth ?? '');
    const photoDataUrl = String(data.photoDataUrl ?? '');
    const secondaryPhotoDataUrl = String(data.secondaryPhotoDataUrl ?? '');
    const photo3DataUrl = String(data.photo3DataUrl ?? '');
    const photo4DataUrl = String(data.photo4DataUrl ?? '');
    const photo5DataUrl = String(data.photo5DataUrl ?? '');
    const photos = collectWishPhotos({
      photoDataUrl,
      secondaryPhotoDataUrl,
      photo3DataUrl,
      photo4DataUrl,
      photo5DataUrl,
    });

    const wish: BirthdayWishRecord = {
      id: String(data.id ?? snap.id),
      recipientName: String(data.recipientName ?? ''),
      senderName: String(data.senderName ?? ''),
      dateOfBirth: dob,
      passcode: typeof data.passcode === 'string' && /^\d{4}$/.test(data.passcode)
        ? data.passcode
        : derivePasscodeFromDob(dob),
      message: String(data.message ?? ''),
      photoDataUrl,
      secondaryPhotoDataUrl,
      photo3DataUrl,
      photo4DataUrl,
      photo5DataUrl,
      photos,
      videoTitle: String(data.videoTitle ?? ''),
      videoChunkCount: Number(data.videoChunkCount ?? 0),
      musicType: (data.musicType as BirthdayWishRecord['musicType']) ?? 'none',
      musicPresetId: String(data.musicPresetId ?? ''),
      musicTitle: String(data.musicTitle ?? ''),
      audioChunkCount: Number(data.audioChunkCount ?? 0),
      theme: (data.theme as BirthdayWishRecord['theme']) ?? 'blush',
      createdAtMs: createdAtTs ? createdAtTs.toMillis() : Date.now(),
    };

    let audioObjectUrl: string | null = null;
    if (wish.musicType === 'upload' && wish.audioChunkCount > 0) {
      const chunkPromises = Array.from({ length: wish.audioChunkCount }, (_, index) =>
        getDoc(doc(db, 'wishes', wishId, 'audioChunks', `chunk_${index}`))
      );
      const chunkSnaps = await Promise.all(chunkPromises);
      const chunks = chunkSnaps
        .filter((item) => item.exists())
        .map((item) => {
          const c = item.data();
          return {
            index: Number(c.index ?? 0),
            mimeType: String(c.mimeType ?? 'audio/mpeg'),
            data: String(c.data ?? ''),
          };
        });
      audioObjectUrl = decodeChunksToObjectUrl(chunks, 'audio/mpeg');
    }

    let videoObjectUrl: string | null = null;
    if ((wish.videoChunkCount ?? 0) > 0) {
      const chunkCount = wish.videoChunkCount ?? 0;
      const videoPromises = Array.from({ length: chunkCount }, (_, index) =>
        getDoc(doc(db, 'wishes', wishId, 'videoChunks', `chunk_${index}`))
      );
      const videoSnaps = await Promise.all(videoPromises);
      const vChunks = videoSnaps
        .filter((item) => item.exists())
        .map((item) => {
          const c = item.data();
          return {
            index: Number(c.index ?? 0),
            mimeType: String(c.mimeType ?? 'video/mp4'),
            data: String(c.data ?? ''),
          };
        });
      videoObjectUrl = decodeChunksToObjectUrl(vChunks, 'video/mp4');
    }

    return { wish, audioObjectUrl, videoObjectUrl };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, wishPath);
  }
}

export function subscribeAdminWishes(
  onData: (wishes: BirthdayWishRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const wishesPath = 'wishes';
  const q = query(collection(db, wishesPath), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: BirthdayWishRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const createdAtTs = data.createdAt as Timestamp | undefined;
        const dob = String(data.dateOfBirth ?? '');
        return {
          id: String(data.id ?? docSnap.id),
          recipientName: String(data.recipientName ?? ''),
          senderName: String(data.senderName ?? ''),
          dateOfBirth: dob,
          passcode: typeof data.passcode === 'string' && /^\d{4}$/.test(data.passcode)
            ? data.passcode
            : derivePasscodeFromDob(dob),
          message: String(data.message ?? ''),
          photoDataUrl: String(data.photoDataUrl ?? ''),
          secondaryPhotoDataUrl: String(data.secondaryPhotoDataUrl ?? ''),
          musicType: (data.musicType as BirthdayWishRecord['musicType']) ?? 'none',
          musicPresetId: String(data.musicPresetId ?? ''),
          musicTitle: String(data.musicTitle ?? ''),
          audioChunkCount: Number(data.audioChunkCount ?? 0),
          theme: (data.theme as BirthdayWishRecord['theme']) ?? 'blush',
          createdAtMs: createdAtTs ? createdAtTs.toMillis() : Date.now(),
        };
      });
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, wishesPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function updateBirthdayWish(
  wishId: string,
  updates: {
    recipientName: string;
    senderName: string;
    dateOfBirth: string;
    passcode: string;
    message: string;
  }
): Promise<void> {
  const wishPath = `wishes/${wishId}`;
  try {
    await updateDoc(doc(db, 'wishes', wishId), {
      recipientName: updates.recipientName.trim().slice(0, MAX_NAME_LENGTH),
      senderName: updates.senderName.trim().slice(0, MAX_NAME_LENGTH),
      dateOfBirth: updates.dateOfBirth,
      passcode: updates.passcode,
      message: updates.message.trim().slice(0, MAX_MESSAGE_LENGTH),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, wishPath);
  }
}

export async function deleteBirthdayWish(
  wishId: string,
  audioChunkCount: number
): Promise<void> {
  const wishPath = `wishes/${wishId}`;
  try {
    const batch = writeBatch(db);
    for (let i = 0; i < audioChunkCount; i += 1) {
      batch.delete(doc(db, 'wishes', wishId, 'audioChunks', `chunk_${i}`));
    }
    batch.delete(doc(db, 'wishes', wishId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, wishPath);
  }
}
