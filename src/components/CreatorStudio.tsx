import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Film,
  ImagePlus,
  KeyRound,
  Music,
  Pause,
  Play,
  Plus,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { createBirthdayWish } from '../lib/firebase';
import {
  BIRTHDAY_MESSAGE_TEMPLATES,
  buildBirthdayMessageFromTemplate,
  buildIsoDobFromParts,
  buildShareUrl,
  computeBirthdayStats,
  derivePasscodeFromDob,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PHOTOS,
  MUSIC_PRESETS,
  validateWishInput,
  type BirthdayWishInput,
  type BirthdayWishRecord,
  type MusicSourceType,
} from '../utils/birthday';
import {
  compressPhotoFile,
  encodeAudioFileToChunks,
  encodeVideoFileToChunks,
  type EncodedAudioPayload,
  type EncodedVideoPayload,
} from '../utils/media';
import { BirthdayMelodyPlayer } from '../utils/melodyPlayer';
import { HeartQrCode } from './HeartQrCode';
import { WishExperience } from './WishExperience';

interface CreatorStudioProps {
  mobileTab?: 'form' | 'preview';
  onMobileTabChange?: (tab: 'form' | 'preview') => void;
  onOpenWish: (wishId: string) => void;
}

const DEFAULT_FORM: BirthdayWishInput = {
  recipientName: '',
  senderName: '',
  dateOfBirth: '',
  passcode: '',
  message: '',
  photoDataUrl: '',
  secondaryPhotoDataUrl: '',
  photo3DataUrl: '',
  photo4DataUrl: '',
  photo5DataUrl: '',
  photos: [],
  videoTitle: '',
  musicType: 'preset',
  musicPresetId: MUSIC_PRESETS[0].id,
  musicTitle: MUSIC_PRESETS[0].title,
  theme: 'blush',
};

function applyPhotosToForm(prev: BirthdayWishInput, nextPhotos: string[]): BirthdayWishInput {
  const sliced = nextPhotos.slice(0, MAX_PHOTOS);
  return {
    ...prev,
    photos: sliced,
    photoDataUrl: sliced[0] ?? '',
    secondaryPhotoDataUrl: sliced[1] ?? '',
    photo3DataUrl: sliced[2] ?? '',
    photo4DataUrl: sliced[3] ?? '',
    photo5DataUrl: sliced[4] ?? '',
  };
}

export function CreatorStudio({
  mobileTab = 'form',
  onMobileTabChange,
  onOpenWish,
}: CreatorStudioProps) {
  const [form, setForm] = useState<BirthdayWishInput>(DEFAULT_FORM);
  const [dobDay, setDobDay] = useState('');
  const [dobMonth, setDobMonth] = useState('');
  const [dobYear, setDobYear] = useState('');
  const [passcodeManuallyEdited, setPasscodeManuallyEdited] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
    BIRTHDAY_MESSAGE_TEMPLATES[0].id
  );
  const [templateExplicitlySelected, setTemplateExplicitlySelected] = useState(false);
  const [messageManuallyEdited, setMessageManuallyEdited] = useState(false);
  const [audioPayload, setAudioPayload] = useState<EncodedAudioPayload | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [videoPayload, setVideoPayload] = useState<EncodedVideoPayload | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoSizeMb, setVideoSizeMb] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [photoBusy, setPhotoBusy] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const [audioBusy, setAudioBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdWish, setCreatedWish] = useState<BirthdayWishRecord | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [previewPlayingId, setPreviewPlayingId] = useState<string | null>(null);

  const previewSectionRef = useRef<HTMLDivElement | null>(null);
  const dobDayRef = useRef<HTMLInputElement | null>(null);
  const dobMonthRef = useRef<HTMLInputElement | null>(null);
  const dobYearRef = useRef<HTMLInputElement | null>(null);
  const melodyPreviewRef = useRef<BirthdayMelodyPlayer | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    melodyPreviewRef.current = new BirthdayMelodyPlayer();
    return () => {
      melodyPreviewRef.current?.dispose();
      melodyPreviewRef.current = null;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioPreviewUrl) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
    };
  }, [audioPreviewUrl]);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
    };
  }, [videoPreviewUrl]);

  const photos = form.photos ?? [];

  const stopPresetPreview = () => {
    melodyPreviewRef.current?.stop();
    setPreviewPlayingId(null);
  };

  const handleTogglePresetPreview = (presetId: string) => {
    if (!melodyPreviewRef.current) {
      melodyPreviewRef.current = new BirthdayMelodyPlayer();
    }
    if (previewPlayingId === presetId) {
      stopPresetPreview();
    } else {
      melodyPreviewRef.current.start(presetId);
      setPreviewPlayingId(presetId);
    }
  };

  const syncDobState = (nextDay: string, nextMonth: string, nextYear: string) => {
    const parsedIso = buildIsoDobFromParts(nextDay, nextMonth, nextYear);
    const hasDayAndMonth =
      nextDay.length >= 1 &&
      nextMonth.length >= 1 &&
      Number(nextDay) >= 1 &&
      Number(nextMonth) >= 1;
    const derivedFromDayMonth = hasDayAndMonth
      ? `${nextDay.padStart(2, '0')}${nextMonth.padStart(2, '0')}`
      : '';

    setForm((prev) => {
      const nextDob = parsedIso ?? '';
      const nextPasscode = passcodeManuallyEdited
        ? prev.passcode
        : nextDob
          ? derivePasscodeFromDob(nextDob)
          : derivedFromDayMonth;
      const canAutoWrite =
        Boolean(selectedTemplateId) &&
        !messageManuallyEdited &&
        (prev.recipientName.trim().length > 0 || templateExplicitlySelected);
      const nextMessage =
        canAutoWrite && selectedTemplateId
          ? buildBirthdayMessageFromTemplate(
              selectedTemplateId,
              prev.recipientName,
              nextDob,
              prev.senderName
            )
          : prev.message;

      return {
        ...prev,
        dateOfBirth: nextDob,
        passcode: nextPasscode,
        message: nextMessage,
      };
    });

    if (errors.dateOfBirth) setErrors((prev) => ({ ...prev, dateOfBirth: '' }));
    if ((parsedIso || derivedFromDayMonth.length === 4) && errors.passcode) {
      setErrors((prev) => ({ ...prev, passcode: '' }));
    }
  };

  const handleDobDayChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    if (digits === '00') return;
    if (digits.length === 2 && Number(digits) > 32) return;
    setDobDay(digits);
    syncDobState(digits, dobMonth, dobYear);
    if (digits.length === 2) {
      dobMonthRef.current?.focus();
    }
  };

  const handleDobMonthChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    if (digits === '00') return;
    if (digits.length === 2 && Number(digits) > 12) return;
    setDobMonth(digits);
    syncDobState(dobDay, digits, dobYear);
    if (digits.length === 2) {
      dobYearRef.current?.focus();
    }
  };

  const handleDobYearChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    setDobYear(digits);
    syncDobState(dobDay, dobMonth, digits);
  };

  const handleRecipientNameChange = (nextName: string) => {
    const activeTemplateId = selectedTemplateId ?? BIRTHDAY_MESSAGE_TEMPLATES[0].id;
    setForm((prev) => {
      let nextMessage = prev.message;
      if (!messageManuallyEdited) {
        if (nextName.trim().length > 0 || templateExplicitlySelected) {
          nextMessage = buildBirthdayMessageFromTemplate(
            activeTemplateId,
            nextName,
            prev.dateOfBirth,
            prev.senderName
          );
        } else {
          nextMessage = '';
        }
      }
      return {
        ...prev,
        recipientName: nextName,
        message: nextMessage,
      };
    });
    if (errors.recipientName) setErrors((prev) => ({ ...prev, recipientName: '' }));
  };

  const handleSenderNameChange = (nextSender: string) => {
    setForm((prev) => {
      const canAutoWrite =
        Boolean(selectedTemplateId) &&
        !messageManuallyEdited &&
        (prev.recipientName.trim().length > 0 || templateExplicitlySelected);
      return {
        ...prev,
        senderName: nextSender,
        message:
          canAutoWrite && selectedTemplateId
            ? buildBirthdayMessageFromTemplate(
                selectedTemplateId,
                prev.recipientName,
                prev.dateOfBirth,
                nextSender
              )
            : prev.message,
      };
    });
  };

  const handleApplyMessageTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    setTemplateExplicitlySelected(true);
    setMessageManuallyEdited(false);
    setForm((prev) => ({
      ...prev,
      message: buildBirthdayMessageFromTemplate(
        templateId,
        prev.recipientName,
        prev.dateOfBirth,
        prev.senderName
      ),
    }));
  };

  const handleRandomMessageTemplate = () => {
    const currentIndex = BIRTHDAY_MESSAGE_TEMPLATES.findIndex(
      (t) => t.id === selectedTemplateId
    );
    const nextIndex =
      currentIndex >= 0
        ? (currentIndex + 1) % BIRTHDAY_MESSAGE_TEMPLATES.length
        : 0;
    handleApplyMessageTemplate(BIRTHDAY_MESSAGE_TEMPLATES[nextIndex].id);
  };

  const handlePhotosUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const remainingSlots = MAX_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      setErrors((prev) => ({
        ...prev,
        photoDataUrl: `Maximum ${MAX_PHOTOS} photos allowed.`,
      }));
      return;
    }

    const files = Array.from(fileList).slice(0, remainingSlots);
    setPhotoBusy(true);
    setErrors((prev) => ({ ...prev, photoDataUrl: '' }));
    try {
      const compressedList: string[] = [];
      for (const file of files) {
        const compressed = await compressPhotoFile(file);
        compressedList.push(compressed);
      }
      setForm((prev) => applyPhotosToForm(prev, [...(prev.photos ?? []), ...compressedList]));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        photoDataUrl: err instanceof Error ? err.message : 'Unable to upload photo.',
      }));
    } finally {
      setPhotoBusy(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleRemovePhotoAt = (indexToRemove: number) => {
    setForm((prev) => {
      const updated = (prev.photos ?? []).filter((_, idx) => idx !== indexToRemove);
      return applyPhotosToForm(prev, updated);
    });
    if (errors.photoDataUrl) setErrors((prev) => ({ ...prev, photoDataUrl: '' }));
  };

  const handleVideoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setVideoBusy(true);
    setErrors((prev) => ({ ...prev, videoTitle: '' }));
    try {
      const encoded = await encodeVideoFileToChunks(file);
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
      const nextUrl = URL.createObjectURL(file);
      setVideoPayload(encoded);
      setVideoPreviewUrl(nextUrl);
      setVideoSizeMb((file.size / (1024 * 1024)).toFixed(1));
      setForm((prev) => ({
        ...prev,
        videoTitle: file.name.replace(/\.[^/.]+$/, '').slice(0, 120) || 'Birthday Video',
      }));
    } catch (err) {
      setVideoPayload(null);
      setVideoSizeMb(null);
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
        setVideoPreviewUrl(null);
      }
      setForm((prev) => ({ ...prev, videoTitle: '' }));
      setErrors((prev) => ({
        ...prev,
        videoTitle: err instanceof Error ? err.message : 'Unable to upload video file.',
      }));
    } finally {
      setVideoBusy(false);
      if (videoInputRef.current) videoInputRef.current.value = '';
    }
  };

  const handleRemoveVideo = () => {
    setVideoPayload(null);
    setVideoSizeMb(null);
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
      setVideoPreviewUrl(null);
    }
    setForm((prev) => ({ ...prev, videoTitle: '' }));
    if (errors.videoTitle) setErrors((prev) => ({ ...prev, videoTitle: '' }));
  };

  const handleAudioChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    stopPresetPreview();
    setAudioBusy(true);
    setErrors((prev) => ({ ...prev, musicTitle: '' }));
    try {
      const encoded = await encodeAudioFileToChunks(file);
      if (audioPreviewUrl) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
      const nextUrl = URL.createObjectURL(file);
      setAudioPayload(encoded);
      setAudioPreviewUrl(nextUrl);
      setForm((prev) => ({
        ...prev,
        musicType: 'upload',
        musicPresetId: '',
        musicTitle: file.name.replace(/\.[^/.]+$/, '').slice(0, 120) || 'Custom Birthday Song',
      }));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        musicTitle: err instanceof Error ? err.message : 'Unable to upload audio file.',
      }));
    } finally {
      setAudioBusy(false);
      if (audioInputRef.current) audioInputRef.current.value = '';
    }
  };

  const handleMusicModeChange = (mode: MusicSourceType) => {
    stopPresetPreview();
    if (mode === 'preset') {
      const chosen = MUSIC_PRESETS.find((p) => p.id === form.musicPresetId) ?? MUSIC_PRESETS[0];
      setForm((prev) => ({
        ...prev,
        musicType: 'preset',
        musicPresetId: chosen.id,
        musicTitle: chosen.title,
      }));
    } else if (mode === 'upload') {
      setForm((prev) => ({
        ...prev,
        musicType: 'upload',
        musicPresetId: '',
        musicTitle: audioPayload?.fileName.replace(/\.[^/.]+$/, '') || '',
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        musicType: 'none',
        musicPresetId: '',
        musicTitle: '',
      }));
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    stopPresetPreview();
    setSubmitError(null);

    if (form.musicType === 'upload' && !audioPayload) {
      setErrors((prev) => ({
        ...prev,
        musicTitle: 'Please upload an audio file or choose a built-in melody.',
      }));
      return;
    }

    const parsedDob = form.dateOfBirth || buildIsoDobFromParts(dobDay, dobMonth, dobYear) || '';
    const effectiveForm: BirthdayWishInput = {
      ...form,
      dateOfBirth: parsedDob,
      passcode:
        form.passcode || (parsedDob ? derivePasscodeFromDob(parsedDob) : ''),
    };

    const validation = validateWishInput(effectiveForm);
    if (!validation.valid) {
      if ((dobDay || dobMonth || dobYear) && !parsedDob) {
        validation.errors.dateOfBirth =
          'Enter Day (1–32), Month (1–12), and 4-digit Year (e.g. 14 / 05 / 2002 or 2060).';
      }
      setErrors(validation.errors as Record<string, string>);
      return;
    }

    setForm(effectiveForm);
    setErrors({});
    setSubmitting(true);
    setUploadProgress(videoPayload ? 5 : null);
    try {
      const saved = await createBirthdayWish(
        effectiveForm,
        effectiveForm.musicType === 'upload' ? audioPayload : null,
        videoPayload,
        (pct) => setUploadProgress(pct)
      );
      setCreatedWish(saved);
      setCopiedLink(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      let msg = 'Could not create your birthday wish. Please try again.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          if (parsed.error) msg = parsed.error;
        } catch {
          msg = err.message;
        }
      }
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  const shareUrl = createdWish ? buildShareUrl(window.location.origin, createdWish.id) : '';
  const isDevPreviewOrigin =
    typeof window !== 'undefined' && window.location.origin.includes('://ais-dev-');

  const handleCopyShareLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl || !createdWish || typeof navigator.share !== 'function') return;
    try {
      await navigator.share({
        title: `Happy Birthday, ${createdWish.recipientName}!`,
        text: `Open when alone — secret code: ${createdWish.passcode}`,
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleResetCreator = () => {
    setCreatedWish(null);
    setForm(DEFAULT_FORM);
    setDobDay('');
    setDobMonth('');
    setDobYear('');
    setPasscodeManuallyEdited(false);
    setSelectedTemplateId(BIRTHDAY_MESSAGE_TEMPLATES[0].id);
    setTemplateExplicitlySelected(false);
    setMessageManuallyEdited(false);
    setAudioPayload(null);
    if (audioPreviewUrl) {
      URL.revokeObjectURL(audioPreviewUrl);
      setAudioPreviewUrl(null);
    }
    setVideoPayload(null);
    setVideoSizeMb(null);
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
      setVideoPreviewUrl(null);
    }
    setUploadProgress(null);
    setErrors({});
    setSubmitError(null);
  };

  return (
    <main className="max-w-[1200px] mx-auto px-3.5 sm:px-6 py-4 sm:py-7 space-y-4 sm:space-y-6">
      {/* Generated Share Link + Pink Heart QR Code Panel */}
      {createdWish && (
        <section
          aria-live="polite"
          className="bg-white border-2 border-[#F472B6]/60 rounded-3xl p-5 sm:p-8 shadow-sm"
          data-testid="share-link-panel"
        >
          <div className="flex flex-col lg:flex-row items-center justify-between gap-6 sm:gap-8">
            <div className="flex-1 space-y-3.5 w-full">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#DB2777]">
                  Birthday surprise ready · Open when alone
                </p>
                <h2 className="font-hand text-3xl sm:text-4xl font-bold text-[#9D174D]">
                  Shareable link for {createdWish.recipientName}
                </h2>
                <p className="text-sm text-[#6B3750]">
                  Send the link or pink heart QR code with secret code{' '}
                  <span className="font-mono font-bold text-[#9D174D] bg-[#FCE7F3] px-2 py-0.5 rounded">
                    {createdWish.passcode}
                  </span>
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  readOnly
                  aria-label="Shareable birthday wish link"
                  value={shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 px-3.5 py-2 text-sm font-mono bg-[#FFF5F8] border border-[#FBCFE8] rounded-xl text-[#3B1F2B] focus:outline-none focus:ring-2 focus:ring-[#EC4899]"
                />
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold bg-[#3B1F2B] text-white rounded-xl hover:bg-[#4A2535] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                </button>
              </div>

              {isDevPreviewOrigin && (
                <p
                  data-testid="share-publish-notice"
                  className="text-xs leading-relaxed text-[#7C2D12] bg-[#FFFBEB] border border-[#FCD34D] rounded-xl px-3 py-2"
                >
                  To open this link outside AI Studio (WhatsApp or friends&apos; phones without a 403/404 error), tap{' '}
                  <strong className="font-bold">Share / Publish</strong> at the top of AI Studio once so the public link goes live.
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenWish(createdWish.id)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#EC4899] text-white rounded-xl hover:bg-[#DB2777] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Surprise</span>
                </button>

                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#FFF5F8] text-[#9D174D] border border-[#FBCFE8] rounded-xl hover:bg-[#FCE7F3] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Share</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleResetCreator}
                  className="px-3 py-2 text-sm font-semibold text-[#6B3750] hover:text-[#9D174D] transition-colors cursor-pointer"
                >
                  Create another wish
                </button>
              </div>
            </div>

            <div className="shrink-0">
              <HeartQrCode url={shareUrl} recipientName={createdWish.recipientName} />
            </div>
          </div>
        </section>
      )}

      {/* Compact Editorial Intro */}
      <section className="text-center max-w-2xl mx-auto space-y-1">
        <h1 className="font-hand text-3xl sm:text-5xl font-bold text-[#9D174D] leading-tight text-balance">
          Create a little birthday world just for them
        </h1>
        <p className="text-xs sm:text-sm text-[#6B3750]">
          Add their name, birthday, 5 photos, video clip, custom cake &amp; favorite song for a shareable surprise link.
        </p>
      </section>

      {/* Mobile Compact Switcher (eliminates long bottom scrolling) */}
      <div
        role="tablist"
        aria-label="Create or preview view"
        className="lg:hidden grid grid-cols-2 p-1 bg-white/95 border border-[#FBCFE8] rounded-2xl shadow-xs max-w-md mx-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'form'}
          onClick={() => onMobileTabChange?.('form')}
          className={`py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
            mobileTab === 'form'
              ? 'bg-[#EC4899] text-white'
              : 'text-[#6B3750] hover:text-[#9D174D]'
          }`}
        >
          Create Surprise
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'preview'}
          onClick={() => onMobileTabChange?.('preview')}
          className={`py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
            mobileTab === 'preview'
              ? 'bg-[#EC4899] text-white'
              : 'text-[#6B3750] hover:text-[#9D174D]'
          }`}
        >
          Live Preview
        </button>
      </div>

      {/* Main Split: Creator Form + Interactive Video-Style Live Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className={`${
            mobileTab === 'form' ? 'block' : 'hidden lg:block'
          } lg:col-span-5 bg-white border border-[#FBCFE8] rounded-3xl p-4 sm:p-6 space-y-3.5 sm:space-y-4 shadow-xs`}
          data-testid="wish-creator-form"
        >
          <div className="border-b border-[#FCE7F3] pb-2.5 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#3B1F2B]">
                Create Birthday Surprise
              </h2>
              <p className="text-[11px] sm:text-xs text-[#6B3750]">
                Fill Name &amp; Birthday — the rest auto-fills for you.
              </p>
            </div>
          </div>

          {submitError && (
            <div
              role="alert"
              className="p-3 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] text-xs font-medium text-[#991B1B]"
            >
              {submitError}
            </div>
          )}

          {/* Name & DOB */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="recipientName"
                className="block text-xs font-semibold text-[#3B1F2B] mb-1"
              >
                Birthday Person Name <span className="text-[#EC4899]">*</span>
              </label>
              <input
                id="recipientName"
                name="recipientName"
                type="text"
                maxLength={MAX_NAME_LENGTH}
                required
                placeholder="e.g. Priya Tharu"
                value={form.recipientName}
                onChange={(e) => handleRecipientNameChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FFF5F8] border border-[#FBCFE8] rounded-xl text-[#3B1F2B] placeholder:text-[#B5899A] focus:outline-none focus:ring-2 focus:ring-[#EC4899]"
              />
              {errors.recipientName && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.recipientName}</p>
              )}
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#3B1F2B] mb-1">
                Date of Birth <span className="text-[#EC4899]">*</span>
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label htmlFor="dobDay" className="sr-only">
                    Birth Day
                  </label>
                  <input
                    ref={dobDayRef}
                    id="dobDay"
                    name="dobDay"
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    placeholder="DD"
                    value={dobDay}
                    onChange={(e) => handleDobDayChange(e.target.value)}
                    onBlur={(e) => {
                      const val = e.currentTarget.value.replace(/\D/g, '');
                      if (val.length === 1 && Number(val) >= 1) {
                        const padded = val.padStart(2, '0');
                        setDobDay(padded);
                        syncDobState(padded, dobMonth, dobYear);
                      }
                    }}
                    className="w-full px-2 py-2 text-sm text-center font-mono tabular-nums bg-[#FFF5F8] border border-[#FBCFE8] rounded-xl text-[#3B1F2B] placeholder:text-[#B5899A] focus:outline-none focus:ring-2 focus:ring-[#EC4899]"
                  />
                </div>
                <div>
                  <label htmlFor="dobMonth" className="sr-only">
                    Birth Month
                  </label>
                  <input
                    ref={dobMonthRef}
                    id="dobMonth"
                    name="dobMonth"
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    placeholder="MM"
                    value={dobMonth}
                    onChange={(e) => handleDobMonthChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' && !dobMonth) {
                        dobDayRef.current?.focus();
                      }
                    }}
                    onBlur={(e) => {
                      const val = e.currentTarget.value.replace(/\D/g, '');
                      if (val.length === 1 && Number(val) >= 1) {
                        const padded = val.padStart(2, '0');
                        setDobMonth(padded);
                        syncDobState(dobDay, padded, dobYear);
                      }
                    }}
                    className="w-full px-2 py-2 text-sm text-center font-mono tabular-nums bg-[#FFF5F8] border border-[#FBCFE8] rounded-xl text-[#3B1F2B] placeholder:text-[#B5899A] focus:outline-none focus:ring-2 focus:ring-[#EC4899]"
                  />
                </div>
                <div>
                  <label htmlFor="dobYear" className="sr-only">
                    Birth Year
                  </label>
                  <input
                    ref={dobYearRef}
                    id="dobYear"
                    name="dobYear"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="YYYY"
                    value={dobYear}
                    onChange={(e) => handleDobYearChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' && !dobYear) {
                        dobMonthRef.current?.focus();
                      }
                    }}
                    className="w-full px-2 py-2 text-sm text-center font-mono tabular-nums bg-[#FFF5F8] border border-[#FBCFE8] rounded-xl text-[#3B1F2B] placeholder:text-[#B5899A] focus:outline-none focus:ring-2 focus:ring-[#EC4899]"
                  />
                </div>
              </div>
              {errors.dateOfBirth ? (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.dateOfBirth}</p>
              ) : form.dateOfBirth ? (
                <p className="mt-1 text-[11px] font-medium text-[#9D174D]">
                  {computeBirthdayStats(form.dateOfBirth).formattedDob}
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-[#6B3750]">
                  Day / Month / Year (AD or BS)
                </p>
              )}
            </div>
          </div>

          {/* 4-Digit Secret Code & Sender Name (side-by-side even on mobile for compactness) */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="passcode"
                  className="block text-xs font-semibold text-[#3B1F2B]"
                >
                  Secret Code <span className="text-[#EC4899]">*</span>
                </label>
                {passcodeManuallyEdited && form.dateOfBirth && (
                  <button
                    type="button"
                    onClick={() => {
                      setPasscodeManuallyEdited(false);
                      setForm((prev) => ({
                        ...prev,
                        passcode: derivePasscodeFromDob(form.dateOfBirth),
                      }));
                    }}
                    className="text-[10px] font-semibold text-[#DB2777] hover:underline cursor-pointer"
                  >
                    Use DOB
                  </button>
                )}
              </div>
              <div className="relative">
                <KeyRound className="w-3.5 h-3.5 text-[#EC4899] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="passcode"
                  name="passcode"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="DDMM"
                  value={form.passcode}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setPasscodeManuallyEdited(digits.length > 0);
                    setForm((prev) => ({
                      ...prev,
                      passcode:
                        digits.length === 0 && prev.dateOfBirth
                          ? derivePasscodeFromDob(prev.dateOfBirth)
                          : digits,
                    }));
                    if (errors.passcode) setErrors((prev) => ({ ...prev, passcode: '' }));
                  }}
                  className="w-full pl-8 pr-2.5 py-2 text-sm font-mono tracking-widest bg-[#FFF5F8] border border-[#FBCFE8] rounded-xl text-[#3B1F2B] placeholder:text-[#B5899A] placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-[#EC4899]"
                />
              </div>
              {errors.passcode && (
                <p className="mt-1 text-[11px] text-[#DC2626]">{errors.passcode}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="senderName"
                className="block text-xs font-semibold text-[#3B1F2B] mb-1"
              >
                From (Your Name)
              </label>
              <input
                id="senderName"
                name="senderName"
                type="text"
                maxLength={MAX_NAME_LENGTH}
                placeholder="e.g. Bikash"
                value={form.senderName}
                onChange={(e) => handleSenderNameChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FFF5F8] border border-[#FBCFE8] rounded-xl text-[#3B1F2B] placeholder:text-[#B5899A] focus:outline-none focus:ring-2 focus:ring-[#EC4899]"
              />
            </div>
          </div>

          {/* Birthday Letter Message + Compact Horizontal Style Strip */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="wishMessage"
                className="block text-xs font-semibold text-[#3B1F2B]"
              >
                Birthday Letter Message
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRandomMessageTemplate}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DB2777] hover:text-[#9D174D] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Auto-Write Wish</span>
                </button>
                <span className="text-[11px] font-mono tabular-nums text-[#6B3750]">
                  {form.message.length}/{MAX_MESSAGE_LENGTH}
                </span>
              </div>
            </div>

            <div
              role="group"
              aria-label="Birthday wish templates"
              className="flex items-center gap-1.5 overflow-x-auto pb-1"
            >
              {BIRTHDAY_MESSAGE_TEMPLATES.map((tpl) => {
                const isSelected = selectedTemplateId === tpl.id && !messageManuallyEdited;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleApplyMessageTemplate(tpl.id)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EC4899] text-white border-[#EC4899]'
                        : 'bg-[#FFF5F8] text-[#9D174D] border-[#FBCFE8] hover:bg-[#FCE7F3]'
                    }`}
                  >
                    {tpl.label}
                  </button>
                );
              })}
            </div>

            <textarea
              id="wishMessage"
              name="message"
              rows={3}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder="Type their name above to auto-write, or write your own heartfelt birthday letter..."
              value={form.message}
              onChange={(e) => {
                setMessageManuallyEdited(true);
                setForm((prev) => ({ ...prev, message: e.target.value }));
              }}
              className="w-full px-3 py-2 text-sm bg-[#FFF5F8] border border-[#FBCFE8] rounded-xl text-[#3B1F2B] placeholder:text-[#B5899A] focus:outline-none focus:ring-2 focus:ring-[#EC4899]"
            />
          </div>

          {/* 5-Photo Upload Strip */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#3B1F2B]">
                Birthday Photos ({photos.length}/{MAX_PHOTOS})
              </span>
              <input
                ref={photoInputRef}
                id="photoUploadInput"
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotosUpload}
                className="sr-only"
              />
              <button
                type="button"
                disabled={photoBusy || photos.length >= MAX_PHOTOS}
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold bg-[#FFF5F8] text-[#9D174D] border border-[#FBCFE8] rounded-lg hover:bg-[#FCE7F3] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>
                  {photoBusy
                    ? 'Adding...'
                    : photos.length >= MAX_PHOTOS
                      ? '5/5 Added'
                      : 'Add Photos (up to 5)'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2" data-testid="photo-slots-grid">
              {Array.from({ length: MAX_PHOTOS }, (_, idx) => {
                const src = photos[idx];
                if (src) {
                  return (
                    <div key={idx} className="relative aspect-square">
                      <img
                        src={src}
                        alt={`Birthday photo ${idx + 1}`}
                        className="w-full h-full rounded-xl object-cover border border-[#F472B6]"
                      />
                      <button
                        type="button"
                        aria-label={`Remove photo ${idx + 1}`}
                        onClick={() => handleRemovePhotoAt(idx)}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white border border-[#FBCFE8] text-[#DC2626] flex items-center justify-center shadow-xs cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={photoBusy}
                    aria-label={`Add photo slot ${idx + 1}`}
                    onClick={() => photoInputRef.current?.click()}
                    className="aspect-square rounded-xl border border-dashed border-[#F9A8D4] bg-[#FFF5F8] hover:bg-[#FCE7F3] text-[#9D174D] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="text-[10px] font-semibold">{idx + 1}</span>
                  </button>
                );
              })}
            </div>

            {errors.photoDataUrl && <p className="text-xs text-[#DC2626]">{errors.photoDataUrl}</p>}
          </div>

          {/* Birthday Video Upload (Optional) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#3B1F2B]">
                Birthday Video (Optional)
              </span>
              <span className="text-[11px] text-[#6B3750]">MP4, MOV, WebM · max 15 MB</span>
            </div>

            <input
              ref={videoInputRef}
              id="videoUploadInput"
              type="file"
              accept="video/*,.mp4,.mov,.m4v,.webm,.3gp,.mkv"
              onChange={handleVideoChange}
              className="sr-only"
            />

            {videoPayload && videoPreviewUrl ? (
              <div className="space-y-2 p-2.5 rounded-xl bg-[#FFF5F8] border border-[#F472B6]">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <video
                      src={videoPreviewUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className="w-12 h-12 rounded-lg object-cover bg-black shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#3B1F2B] truncate">
                        {form.videoTitle || videoPayload.fileName}
                      </p>
                      <p className="text-[11px] text-[#9D174D]">
                        Video ready{videoSizeMb ? ` (${videoSizeMb} MB)` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={videoBusy}
                      onClick={() => videoInputRef.current?.click()}
                      className="text-xs font-semibold text-[#9D174D] hover:underline cursor-pointer"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      aria-label="Remove video"
                      onClick={handleRemoveVideo}
                      className="w-7 h-7 rounded-lg bg-white border border-[#FBCFE8] text-[#DC2626] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={videoBusy}
                onClick={() => videoInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold bg-[#FFF5F8] text-[#9D174D] border border-dashed border-[#F9A8D4] rounded-xl hover:bg-[#FCE7F3] transition-colors cursor-pointer disabled:opacity-50"
              >
                <Film className="w-4 h-4" />
                <span>{videoBusy ? 'Preparing video...' : 'Upload Birthday Video Clip'}</span>
              </button>
            )}

            {errors.videoTitle && (
              <div
                role="alert"
                className="p-2.5 rounded-xl bg-[#FEF2F2] border border-[#DC2626]/30 text-xs font-medium text-[#991B1B]"
              >
                {errors.videoTitle}
              </div>
            )}
          </div>

          {/* Music Selector & Upload */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#3B1F2B]">
                Birthday Music
              </span>

              <div
                role="group"
                aria-label="Music source selection"
                className="inline-flex p-0.5 bg-[#FFF5F8] border border-[#FBCFE8] rounded-xl gap-0.5"
              >
                {(
                  [
                    { id: 'preset', label: 'Melodies' },
                    { id: 'upload', label: 'Upload' },
                    { id: 'none', label: 'None' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleMusicModeChange(tab.id)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      form.musicType === tab.id
                        ? 'bg-[#EC4899] text-white'
                        : 'text-[#6B3750] hover:text-[#9D174D]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {form.musicType === 'preset' && (
              <div className="grid grid-cols-2 gap-2">
                {MUSIC_PRESETS.map((preset) => {
                  const selected = form.musicPresetId === preset.id;
                  const playingThis = previewPlayingId === preset.id;
                  return (
                    <div
                      key={preset.id}
                      className={`flex items-center justify-between gap-1.5 p-2 rounded-xl border transition-colors ${
                        selected
                          ? 'bg-[#FFF5F8] border-[#EC4899]'
                          : 'bg-white border-[#FBCFE8] hover:border-[#F472B6]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            musicType: 'preset',
                            musicPresetId: preset.id,
                            musicTitle: preset.title,
                          }))
                        }
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <p className="text-[11px] sm:text-xs font-bold text-[#3B1F2B] truncate">
                          {preset.title}
                        </p>
                      </button>

                      <button
                        type="button"
                        aria-label={playingThis ? `Stop ${preset.title}` : `Preview ${preset.title}`}
                        onClick={() => handleTogglePresetPreview(preset.id)}
                        className="w-6 h-6 rounded-lg flex items-center justify-center bg-[#FCE7F3] text-[#9D174D] hover:bg-[#FBCFE8] shrink-0 cursor-pointer"
                      >
                        {playingThis ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {form.musicType === 'upload' && (
              <div className="space-y-2 p-3 rounded-xl bg-[#FFF5F8] border border-[#FBCFE8]">
                <input
                  ref={audioInputRef}
                  id="audioUploadInput"
                  type="file"
                  accept="audio/*"
                  onChange={handleAudioChange}
                  className="sr-only"
                />
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={audioBusy}
                    onClick={() => audioInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white text-[#9D174D] border border-[#FBCFE8] rounded-xl hover:bg-[#FCE7F3] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{audioBusy ? 'Preparing...' : audioPayload ? 'Replace Song' : 'Choose Audio File'}</span>
                  </button>
                  <span className="text-[11px] text-[#6B3750]">MP3, WAV, M4A (max 3 MB)</span>
                </div>

                {audioPayload && (
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Music className="w-3.5 h-3.5 text-[#EC4899] shrink-0" />
                      <span className="text-xs font-medium text-[#3B1F2B] truncate">{audioPayload.fileName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAudioPayload(null);
                        if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
                        setAudioPreviewUrl(null);
                        setForm((prev) => ({ ...prev, musicTitle: '' }));
                      }}
                      className="text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                )}

                {errors.musicTitle && (
                  <p className="text-xs text-[#DC2626]">{errors.musicTitle}</p>
                )}
              </div>
            )}
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={submitting || photoBusy || videoBusy || audioBusy}
              className="w-full py-3 px-6 text-sm font-bold bg-[#EC4899] text-white rounded-xl hover:bg-[#DB2777] transition-colors disabled:opacity-60 cursor-pointer shadow-xs"
            >
              {submitting
                ? uploadProgress !== null && videoPayload
                  ? `Uploading video (${uploadProgress}%)...`
                  : 'Creating Surprise Link...'
                : 'Create Birthday Wish'}
            </button>
          </div>
        </form>

        {/* Interactive Preview Column */}
        <div
          ref={previewSectionRef}
          className={`${
            mobileTab === 'preview' ? 'block' : 'hidden lg:block'
          } lg:col-span-7 lg:sticky lg:top-20 space-y-2.5`}
        >
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-bold text-[#9D174D]">
              Interactive Surprise Preview
            </h2>
            <span className="text-xs text-[#6B3750]">
              Tap any gift to preview
            </span>
          </div>

          <WishExperience
            recipientName={form.recipientName}
            senderName={form.senderName}
            dateOfBirth={form.dateOfBirth}
            passcode={form.passcode}
            message={form.message}
            photoDataUrl={form.photoDataUrl}
            secondaryPhotoDataUrl={form.secondaryPhotoDataUrl}
            photos={form.photos}
            videoTitle={form.videoTitle}
            videoObjectUrl={videoPreviewUrl}
            musicType={form.musicType}
            musicPresetId={form.musicPresetId}
            musicTitle={form.musicTitle}
            audioObjectUrl={audioPreviewUrl}
            theme={form.theme}
            isPreview
          />
        </div>
      </section>
    </main>
  );
}
