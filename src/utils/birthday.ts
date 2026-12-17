export type WishTheme = 'blush' | 'champagne' | 'midnight' | 'botanical';
export type MusicSourceType = 'preset' | 'upload' | 'none';

export interface BirthdayWishInput {
  recipientName: string;
  senderName: string;
  dateOfBirth: string;
  passcode: string;
  message: string;
  photoDataUrl: string;
  secondaryPhotoDataUrl: string;
  photo3DataUrl?: string;
  photo4DataUrl?: string;
  photo5DataUrl?: string;
  photos?: string[];
  videoTitle?: string;
  musicType: MusicSourceType;
  musicPresetId: string;
  musicTitle: string;
  theme: WishTheme;
}

export interface BirthdayWishRecord extends BirthdayWishInput {
  id: string;
  audioChunkCount: number;
  videoChunkCount?: number;
  createdAtMs: number;
}

export interface BirthdayStats {
  formattedDob: string;
  isBirthdayToday: boolean;
  turningAge: number;
  currentAge: number;
  daysUntilNextBirthday: number;
  zodiacSign: string;
  isBikramSambat?: boolean;
}

export const MAX_NAME_LENGTH = 80;
export const MAX_MESSAGE_LENGTH = 600;
export const MAX_PHOTOS = 5;
export const MAX_PHOTO_DATA_URL_LENGTH = 160000;
export const MAX_AUDIO_FILE_BYTES = 3 * 1024 * 1024; // 3 MB
export const MAX_VIDEO_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

export function collectWishPhotos(input: {
  photos?: string[];
  photoDataUrl?: string;
  secondaryPhotoDataUrl?: string;
  photo3DataUrl?: string;
  photo4DataUrl?: string;
  photo5DataUrl?: string;
}): string[] {
  if (Array.isArray(input.photos) && input.photos.length > 0) {
    return input.photos.filter((item) => typeof item === 'string' && item.trim().length > 0).slice(0, MAX_PHOTOS);
  }
  return [
    input.photoDataUrl,
    input.secondaryPhotoDataUrl,
    input.photo3DataUrl,
    input.photo4DataUrl,
    input.photo5DataUrl,
  ]
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .slice(0, MAX_PHOTOS);
}

export const MUSIC_PRESETS: ReadonlyArray<{
  id: string;
  title: string;
  subtitle: string;
  tempoBpm: number;
}> = [
  {
    id: 'classic-piano',
    title: 'Classic Birthday Piano',
    subtitle: 'Warm grand piano arrangement',
    tempoBpm: 96,
  },
  {
    id: 'music-box',
    title: 'Golden Music Box',
    subtitle: 'Delicate celesta keepsake chime',
    tempoBpm: 88,
  },
  {
    id: 'warm-chimes',
    title: 'Evening Starlight Chimes',
    subtitle: 'Soft ambient bell harmony',
    tempoBpm: 80,
  },
  {
    id: 'acoustic-celebration',
    title: 'Celebration Waltz',
    subtitle: 'Joyful upbeat festive melody',
    tempoBpm: 112,
  },
];

export const BIRTHDAY_MESSAGE_TEMPLATES: ReadonlyArray<{
  id: string;
  label: string;
}> = [
  { id: 'grand', label: 'Grand Happy Birthday' },
  { id: 'romantic', label: 'Romantic & Sweet' },
  { id: 'bestie', label: 'Best Friend' },
  { id: 'heartfelt', label: 'Heartfelt & Warm' },
  { id: 'cute', label: 'Cute & Cake' },
  { id: 'blessing', label: 'Blessings & Dreams' },
  { id: 'poetic', label: 'Starlight Poetic' },
  { id: 'short', label: 'Short & Iconic' },
];

export function generateWishId(): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 12; i += 1) {
    result += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return result;
}

export function isValidWishId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{8,64}$/.test(id);
}

export function isValidPasscode(code: string): boolean {
  return /^\d{4}$/.test(code);
}

export function derivePasscodeFromDob(dob: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    return '0412';
  }
  const [, month, day] = dob.split('-');
  return `${day}${month}`;
}

export function formatDobTypingInput(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [year, month, day] = trimmed.split('-');
    return `${day}/${month}/${year}`;
  }
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function parseTypedDobToIso(typed: string, referenceDate: Date = new Date()): string | null {
  const trimmed = typed.trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return isValidDateOfBirth(trimmed, referenceDate) ? trimmed : null;
  }

  const dmyDelimited = /^(\d{1,2})[/\-.\s](\d{1,2})[/\-.\s](\d{4})$/.exec(trimmed);
  if (dmyDelimited) {
    const day = dmyDelimited[1].padStart(2, '0');
    const month = dmyDelimited[2].padStart(2, '0');
    const year = dmyDelimited[3];
    const iso = `${year}-${month}-${day}`;
    return isValidDateOfBirth(iso, referenceDate) ? iso : null;
  }

  const compact = /^(\d{2})(\d{2})(\d{4})$/.exec(trimmed);
  if (compact) {
    const iso = `${compact[3]}-${compact[2]}-${compact[1]}`;
    return isValidDateOfBirth(iso, referenceDate) ? iso : null;
  }

  return null;
}

export function buildIsoDobFromParts(
  dayRaw: string,
  monthRaw: string,
  yearRaw: string,
  referenceDate: Date = new Date()
): string | null {
  const dClean = dayRaw.replace(/\D/g, '');
  const mClean = monthRaw.replace(/\D/g, '');
  const yClean = yearRaw.replace(/\D/g, '');
  if (!dClean || !mClean || yClean.length !== 4) {
    return null;
  }
  const iso = `${yClean}-${mClean.padStart(2, '0')}-${dClean.padStart(2, '0')}`;
  return isValidDateOfBirth(iso, referenceDate) ? iso : null;
}

export function isValidDateOfBirth(dob: string, referenceDate: Date = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = dob.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 32) {
    return false;
  }

  const refYear = referenceDate.getFullYear();
  const refMonth = referenceDate.getMonth() + 1;
  const refDay = referenceDate.getDate();

  // Support Nepali Bikram Sambat (B.S.) birth years (approx. AD + 57)
  if (year > refYear) {
    const maxBsYear = refYear + 57;
    if (year > maxBsYear) return false;
    return day >= 1 && day <= 32;
  }

  if (day > 31) return false;

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return false;
  }

  if (year === refYear && month > refMonth) return false;
  if (year === refYear && month === refMonth && day > refDay) return false;

  return true;
}

export function validateWishInput(
  input: BirthdayWishInput,
  referenceDate: Date = new Date()
): { valid: boolean; errors: Partial<Record<keyof BirthdayWishInput | 'form', string>> } {
  const errors: Partial<Record<keyof BirthdayWishInput | 'form', string>> = {};

  const trimmedRecipient = input.recipientName.trim();
  if (!trimmedRecipient) {
    errors.recipientName = 'Please enter the birthday person’s name.';
  } else if (trimmedRecipient.length > MAX_NAME_LENGTH) {
    errors.recipientName = `Name must be ${MAX_NAME_LENGTH} characters or fewer.`;
  }

  if (input.senderName.trim().length > MAX_NAME_LENGTH) {
    errors.senderName = `Sender name must be ${MAX_NAME_LENGTH} characters or fewer.`;
  }

  if (!input.dateOfBirth) {
    errors.dateOfBirth = 'Please select a date of birth.';
  } else if (!isValidDateOfBirth(input.dateOfBirth, referenceDate)) {
    errors.dateOfBirth = 'Please enter a valid date of birth (not in the future).';
  }

  if (!isValidPasscode(input.passcode)) {
    errors.passcode = 'Secret code must be exactly 4 digits (e.g. 1405).';
  }

  if (input.message.trim().length > MAX_MESSAGE_LENGTH) {
    errors.message = `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`;
  }

  const photoList = collectWishPhotos(input);
  if (photoList.some((p) => p.length > MAX_PHOTO_DATA_URL_LENGTH)) {
    errors.photoDataUrl = 'One of the photos is too large after compression. Please pick a smaller image.';
  }

  if (input.musicType === 'preset' && !input.musicPresetId) {
    errors.musicPresetId = 'Please pick a birthday melody.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function getZodiacSign(month: number, day: number): string {
  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return 'Aries';
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return 'Taurus';
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return 'Gemini';
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return 'Cancer';
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return 'Leo';
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return 'Virgo';
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return 'Libra';
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return 'Scorpio';
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return 'Sagittarius';
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return 'Capricorn';
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return 'Aquarius';
  return 'Pisces';
}

export function computeBirthdayStats(
  dob: string,
  referenceDate: Date = new Date()
): BirthdayStats {
  const [yearStr, monthStr, dayStr] = dob.split('-');
  const birthYear = Number(yearStr);
  const birthMonth = Number(monthStr);
  const birthDay = Number(dayStr);

  const todayYear = referenceDate.getFullYear();
  const todayMonth = referenceDate.getMonth() + 1;
  const todayDay = referenceDate.getDate();

  // Bikram Sambat (B.S.) birth year
  if (birthYear > todayYear) {
    const bsMonths = [
      'Baisakh', 'Jestha', 'Asar', 'Shrawan', 'Bhadra', 'Ashwin',
      'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra',
    ];
    const currentBsYear = todayYear + (todayMonth >= 4 ? 57 : 56);
    const currentAge = Math.max(0, currentBsYear - birthYear);
    return {
      formattedDob: `${bsMonths[birthMonth - 1] ?? `Month ${birthMonth}`} ${birthDay}, ${birthYear} B.S.`,
      isBirthdayToday: false,
      turningAge: currentAge,
      currentAge,
      daysUntilNextBirthday: 0,
      zodiacSign: getZodiacSign(birthMonth, Math.min(28, birthDay)),
      isBikramSambat: true,
    };
  }

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const formattedDob = `${monthNames[birthMonth - 1] ?? ''} ${birthDay}, ${birthYear}`;

  const isBirthdayToday = birthMonth === todayMonth && birthDay === todayDay;

  let currentAge = todayYear - birthYear;
  if (todayMonth < birthMonth || (todayMonth === birthMonth && todayDay < birthDay)) {
    currentAge -= 1;
  }
  if (currentAge < 0) currentAge = 0;

  const todayStart = Date.UTC(todayYear, todayMonth - 1, todayDay);
  let nextBirthdayYear = todayYear;
  if (todayMonth > birthMonth || (todayMonth === birthMonth && todayDay > birthDay)) {
    nextBirthdayYear += 1;
  }

  let nextBirthdayDay = birthDay;
  if (birthMonth === 2 && birthDay === 29) {
    const isLeap = (nextBirthdayYear % 4 === 0 && nextBirthdayYear % 100 !== 0) || nextBirthdayYear % 400 === 0;
    if (!isLeap) {
      nextBirthdayDay = 28;
    }
  }
  const nextBirthdayStart = Date.UTC(nextBirthdayYear, birthMonth - 1, nextBirthdayDay);
  const daysUntilNextBirthday = isBirthdayToday
    ? 0
    : Math.max(0, Math.round((nextBirthdayStart - todayStart) / 86400000));

  const turningAge = isBirthdayToday ? currentAge : currentAge + 1;

  return {
    formattedDob,
    isBirthdayToday,
    turningAge,
    currentAge,
    daysUntilNextBirthday,
    zodiacSign: getZodiacSign(birthMonth, birthDay),
    isBikramSambat: false,
  };
}

export function resolveShareOrigin(origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  if (cleanOrigin.includes('://ais-dev-')) {
    return cleanOrigin.replace('://ais-dev-', '://ais-pre-');
  }
  return cleanOrigin;
}

export function buildShareUrl(origin: string, wishId: string): string {
  const shareOrigin = resolveShareOrigin(origin);
  return `${shareOrigin}/?wish=${encodeURIComponent(wishId)}`;
}

export function parseRouteFromSearch(search: string, pathname: string): {
  view: 'create' | 'wish';
  wishId: string | null;
} {
  const params = new URLSearchParams(search);
  const wishParam = params.get('wish');
  if (wishParam && isValidWishId(wishParam)) {
    return { view: 'wish', wishId: wishParam };
  }
  const pathMatch = pathname.match(/^\/wish\/([a-zA-Z0-9_-]{8,64})\/?$/);
  if (pathMatch) {
    return { view: 'wish', wishId: pathMatch[1] };
  }
  return { view: 'create', wishId: null };
}

export function buildBirthdayMessageFromTemplate(
  templateId: string,
  recipientName: string,
  dateOfBirth: string = '',
  senderName: string = ''
): string {
  const name = recipientName.trim() || 'Dear';
  const from = senderName.trim();
  const stats = isValidDateOfBirth(dateOfBirth) ? computeBirthdayStats(dateOfBirth) : null;
  const agePhrase = stats && stats.turningAge > 0 ? `${stats.turningAge}th ` : '';
  const signOff = from ? ` Always cheering for you, ${from}.` : '';

  let body = '';
  switch (templateId) {
    case 'romantic':
      body = `Happy ${agePhrase}Birthday, ${name}! Every laugh, late talk, and little moment with you feels like my favorite chapter. Thank you for making life so soft, bright, and full of love — today and always, you mean the world to me.${signOff}`;
      break;
    case 'bestie':
      body = `Happy ${agePhrase}Birthday to my absolute favorite human, ${name}! Life is ten times funnier, louder, and brighter with you around. May this year bring you wild adventures, zero stress, and all the happiness you give everyone else!${signOff}`;
      break;
    case 'heartfelt':
      body = `Happy ${agePhrase}Birthday, ${name}! On your special day, I hope you feel deeply loved and celebrated for the wonderful person you are. Wishing you peaceful mornings, brave new beginnings, and a year overflowing with genuine joy.${signOff}`;
      break;
    case 'cute':
      body = `Happy ${agePhrase}Birthday, ${name}! Sending you giant smiles, sweet cake, warm hugs, and a sky full of confetti today. Keep shining just the way you do — the world is so much prettier with you in it!${signOff}`;
      break;
    case 'blessing':
      body = `Wishing a truly blessed and unforgettable ${agePhrase}Birthday to ${name}! May every dream you quietly carry bloom effortlessly this year, and may health, success, and laughter follow wherever you go.${signOff}`;
      break;
    case 'poetic':
      body = `To ${name} on your birthday — like gentle starlight in an evening sky, you bring calm and wonder to every ordinary day. May your new year unfold like your favorite song, full of grace and golden memories.${signOff}`;
      break;
    case 'short':
      body = `Happy ${agePhrase}Birthday, ${name}! Stay golden, stay smiling, and enjoy every single second of your special day!${signOff}`;
      break;
    case 'grand':
    default:
      body = `Happy ${agePhrase}Birthday, ${name}! Today is all about celebrating your smile, your kindness, and every unforgettable memory ahead. May this brand-new chapter bring you bigger wins, sweeter surprises, and endless reasons to celebrate!${signOff}`;
      break;
  }

  return body.slice(0, MAX_MESSAGE_LENGTH);
}

export function formatDefaultBirthdayMessage(recipientName: string, turningAge: number, isBirthdayToday: boolean): string {
  const cleanName = recipientName.trim() || 'Dearest';
  if (isBirthdayToday) {
    return `You make every day brighter and more meaningful, and I am so lucky to celebrate you today. Happy ${turningAge > 0 ? `${turningAge}th ` : ''}Birthday, ${cleanName}! Thank you for filling every moment with warmth, laughter, and joy.`;
  }
  return `You make life feel sweeter and brighter just by being in it. Wishing you the happiest birthday ahead, ${cleanName}, filled with love, music, and unforgettable memories.`;
}
