import { useEffect, useRef, useState } from 'react';
import {
  Cake,
  Camera,
  ChevronLeft,
  ChevronRight,
  Delete,
  Download,
  Film,
  Heart,
  Lock,
  MailOpen,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Utensils,
  Volume2,
  X,
} from 'lucide-react';
import {
  collectWishPhotos,
  computeBirthdayStats,
  formatDefaultBirthdayMessage,
  MUSIC_PRESETS,
  type MusicSourceType,
  type WishTheme,
} from '../utils/birthday';
import { BirthdayMelodyPlayer } from '../utils/melodyPlayer';
import {
  CakeSliceSvg,
  EnvelopeBearSvg,
  GiftBoxSvg,
  HeartCatStickerSvg,
  MusicStaffCatSvg,
  RoseBudSvg,
  RoseCatSvg,
  StarPhotoFrame,
  VinylDiscSvg,
} from './CuteIllustrations';

export interface WishExperienceProps {
  recipientName: string;
  senderName: string;
  dateOfBirth: string;
  passcode: string;
  message: string;
  photoDataUrl: string;
  secondaryPhotoDataUrl: string;
  photos?: string[];
  videoTitle?: string;
  videoObjectUrl?: string | null;
  musicType: MusicSourceType;
  musicPresetId: string;
  musicTitle: string;
  audioObjectUrl?: string | null;
  theme: WishTheme;
  isPreview?: boolean;
  onCelebrate?: () => void;
}

type SurpriseStage =
  | 'locked'
  | 'gifts'
  | 'cake'
  | 'roses'
  | 'photos'
  | 'vinyl'
  | 'video'
  | 'letter';

export function WishExperience({
  recipientName,
  senderName,
  dateOfBirth,
  passcode,
  message,
  photoDataUrl,
  secondaryPhotoDataUrl,
  photos,
  videoTitle,
  videoObjectUrl,
  musicType,
  musicPresetId,
  musicTitle,
  audioObjectUrl,
  isPreview = false,
  onCelebrate,
}: WishExperienceProps) {
  const allPhotos = collectWishPhotos({
    photos,
    photoDataUrl,
    secondaryPhotoDataUrl,
  });
  const primaryPhoto = allPhotos[0] ?? '';
  const secondPhoto = allPhotos[1] ?? primaryPhoto;

  const displayRecipient = recipientName.trim() || 'Someone Special';
  const hasValidDob = /^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth);
  const stats = hasValidDob ? computeBirthdayStats(dateOfBirth) : null;
  const displayMessage =
    message.trim() ||
    formatDefaultBirthdayMessage(
      displayRecipient,
      stats?.turningAge ?? 0,
      stats?.isBirthdayToday ?? false
    );

  const activePasscode = /^\d{4}$/.test(passcode) ? passcode : '0412';

  const [stage, setStage] = useState<SurpriseStage>(isPreview ? 'gifts' : 'locked');
  const [enteredDigits, setEnteredDigits] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [activeRoseNoteIndex, setActiveRoseNoteIndex] = useState<number | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [letterOpened, setLetterOpened] = useState(false);
  const [lyricIndex, setLyricIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoPlaybackError, setVideoPlaybackError] = useState(false);
  const [reelPlaying, setReelPlaying] = useState(true);
  const [reelIndex, setReelIndex] = useState(0);
  const [cakeCut, setCakeCut] = useState(false);
  const [cuttingAnim, setCuttingAnim] = useState(false);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const melodyRef = useRef<BirthdayMelodyPlayer | null>(null);

  useEffect(() => {
    melodyRef.current = new BirthdayMelodyPlayer();
    return () => {
      melodyRef.current?.dispose();
      melodyRef.current = null;
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
    };
  }, []);

  useEffect(() => {
    if (activePhotoIndex >= allPhotos.length && allPhotos.length > 0) {
      setActivePhotoIndex(0);
    }
  }, [allPhotos.length, activePhotoIndex]);

  useEffect(() => {
    setIsPlaying(false);
    melodyRef.current?.stop();
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
  }, [musicType, musicPresetId, audioObjectUrl]);

  useEffect(() => {
    setVideoPlaybackError(false);
  }, [videoObjectUrl]);

  useEffect(() => {
    if (stage !== 'video' || videoObjectUrl || !reelPlaying || allPhotos.length <= 1) return;
    const id = window.setInterval(() => {
      setReelIndex((prev) => (prev + 1) % allPhotos.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, [stage, videoObjectUrl, reelPlaying, allPhotos.length]);

  useEffect(() => {
    if (stage !== 'vinyl') return;
    const id = window.setInterval(() => {
      setLyricIndex((prev) => (prev + 1) % 3);
    }, 3500);
    return () => window.clearInterval(id);
  }, [stage]);

  useEffect(() => {
    if (stage !== 'locked' || isPreview) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        setPasscodeError('');
        setEnteredDigits((prev) => (prev.length < 4 ? prev + e.key : prev));
      } else if (e.key === 'Backspace') {
        setPasscodeError('');
        setEnteredDigits((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter' && enteredDigits.length === 4) {
        if (enteredDigits === activePasscode) {
          unlockExperience();
        } else {
          setPasscodeError('Wrong secret code. Try again!');
          setEnteredDigits('');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const pauseMusic = () => {
    melodyRef.current?.stop();
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    setIsPlaying(false);
  };

  const startMusic = () => {
    if (musicType === 'none') return;
    if (musicType === 'upload' && audioObjectUrl && audioElRef.current) {
      audioElRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
      return;
    }
    if (musicType === 'preset') {
      if (!melodyRef.current) {
        melodyRef.current = new BirthdayMelodyPlayer();
      }
      melodyRef.current.start(musicPresetId || 'classic-piano');
      setIsPlaying(true);
    }
  };

  const toggleMusic = () => {
    if (musicType === 'none') return;
    if (isPlaying) {
      pauseMusic();
    } else {
      startMusic();
    }
  };

  const unlockExperience = () => {
    setPasscodeError('');
    setStage('gifts');
    onCelebrate?.();
    if (!isPreview) {
      startMusic();
    }
  };

  const handleKeypadDigit = (digit: string) => {
    setPasscodeError('');
    if (enteredDigits.length >= 4) return;
    setEnteredDigits((prev) => prev + digit);
  };

  const handleKeypadConfirm = () => {
    if (enteredDigits.length < 4) {
      setPasscodeError('Enter all 4 digits first');
      return;
    }
    if (enteredDigits === activePasscode) {
      unlockExperience();
    } else {
      setPasscodeError('Incorrect secret code — check hint below');
      setEnteredDigits('');
    }
  };

  const resolvedPresetTitle =
    MUSIC_PRESETS.find((p) => p.id === musicPresetId)?.title || 'Birthday Melody';
  const resolvedMusicTitle =
    musicType === 'upload'
      ? musicTitle || 'Our Special Song'
      : musicType === 'preset'
        ? musicTitle || resolvedPresetTitle
        : 'Silent Keepsake';

  const roseNotes = [
    {
      title: 'You make my heart bloom',
      body: `Happy Birthday, ${displayRecipient}! Every day with you feels brighter and sweeter.`,
      color: '#E11D48',
    },
    {
      title: 'I choose you every day',
      body: stats
        ? stats.isBikramSambat
          ? `Born on ${stats.formattedDob} — celebrating ${stats.turningAge} wonderful years and many bright memories ahead!`
          : `Born on ${stats.formattedDob} (${stats.zodiacSign}) — ${stats.isBirthdayToday ? `celebrating ${stats.turningAge} wonderful years today!` : `turning ${stats.turningAge} in ${stats.daysUntilNextBirthday} days!`}`
        : `Celebrating you and every joyful moment you bring into the world.`,
      color: '#F43F5E',
    },
    {
      title: 'Life feels sweeter with you',
      body: 'May this year bring peaceful mornings, big dreams coming true, and endless smiles.',
      color: '#EC4899',
    },
    {
      title: 'My love keeps growing',
      body: 'Every smile, every laugh, and every memory with you is a rose worth keeping forever.',
      color: '#DB2777',
    },
    {
      title: 'A rose for your smile',
      body: `No bouquet could ever match the warmth and light you bring, ${displayRecipient}.`,
      color: '#FB7185',
    },
    {
      title: 'Always cheering for you',
      body: senderName.trim()
        ? `With all my love and best wishes — ${senderName.trim()}.`
        : 'Sending the warmest birthday hugs and happiest memories ahead.',
      color: '#F472B6',
    },
  ];

  const lyricQuotes = [
    `"Dance with me under the stars, ${displayRecipient}."`,
    stats
      ? `"Born ${stats.formattedDob} · ${stats.isBirthdayToday ? 'Happy Birthday Today!' : `Turning ${stats.turningAge} soon`}"`
      : '"My heart was beating loud like I’ve never felt before."',
    '"Every melody feels sweeter when it reminds me of you."',
  ];

  const surprisePages: Array<
    'gifts' | 'cake' | 'roses' | 'photos' | 'vinyl' | 'video' | 'letter'
  > = ['gifts', 'cake', 'roses', 'photos', 'vinyl', 'video', 'letter'];

  const handleCutCake = () => {
    if (cakeCut || cuttingAnim) return;
    setCuttingAnim(true);
    window.setTimeout(() => {
      setCuttingAnim(false);
      setCakeCut(true);
      onCelebrate?.();
    }, 450);
  };

  const goPrevStage = () => {
    const idx = surprisePages.indexOf(stage === 'locked' ? 'gifts' : stage);
    const prevIdx = (idx - 1 + surprisePages.length) % surprisePages.length;
    setStage(surprisePages[prevIdx]);
    setActiveRoseNoteIndex(null);
  };

  const goNextStage = () => {
    const idx = surprisePages.indexOf(stage === 'locked' ? 'gifts' : stage);
    const nextIdx = (idx + 1) % surprisePages.length;
    setStage(surprisePages[nextIdx]);
    setActiveRoseNoteIndex(null);
  };

  const usesGridCanvas =
    stage === 'cake' || stage === 'roses' || stage === 'photos' || stage === 'letter';

  return (
    <div
      className={`relative rounded-3xl border border-[#FBCFE8] overflow-hidden ${
        usesGridCanvas ? 'bg-grid-paper' : 'bg-gingham-pink'
      } ${
        isPreview
          ? 'p-3.5 sm:p-6'
          : 'p-3.5 sm:p-10 min-h-[480px] sm:min-h-[600px] flex flex-col justify-between'
      }`}
      data-testid="wish-experience"
    >
      {/* Subtle translucent pastel stars behind grid paper */}
      <svg
        aria-hidden="true"
        viewBox="0 0 800 500"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
        preserveAspectRatio="xMidYMid slice"
      >
        <path
          d="M170 40 L195 100 L260 105 L210 148 L225 212 L170 176 L115 212 L130 148 L80 105 L145 100 Z"
          fill="#F9A8D4"
        />
        <path
          d="M640 70 L662 124 L720 130 L676 168 L690 226 L640 194 L590 226 L604 168 L560 130 L618 124 Z"
          fill="#F9A8D4"
        />
        <path
          d="M410 270 L432 324 L490 330 L446 368 L460 426 L410 394 L360 426 L374 368 L330 330 L388 324 Z"
          fill="#FBCFE8"
        />
      </svg>

      {audioObjectUrl && (
        <audio
          ref={audioElRef}
          src={audioObjectUrl}
          loop
          onEnded={() => setIsPlaying(false)}
          className="hidden"
        />
      )}

      {/* Preview stage switcher */}
      {isPreview && (
        <div className="relative z-10 mb-3 sm:mb-4 flex flex-wrap items-center justify-between gap-2 bg-white/90 border border-[#FBCFE8] rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2">
          <span className="text-[11px] sm:text-xs font-semibold text-[#9D174D]">Stage:</span>
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'locked', label: 'Lock' },
                { id: 'gifts', label: '6 Gifts' },
                { id: 'cake', label: 'Cake' },
                { id: 'roses', label: 'Roses' },
                { id: 'photos', label: 'Photos' },
                { id: 'vinyl', label: 'Song' },
                { id: 'video', label: 'Video' },
                { id: 'letter', label: 'Letter' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStage(tab.id);
                  if (tab.id === 'letter') setLetterOpened(true);
                  if (tab.id === 'cake') setCakeCut(false);
                }}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  stage === tab.id
                    ? 'bg-[#EC4899] text-white'
                    : 'text-[#6B3750] hover:bg-[#FCE7F3]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STAGE 0: SECRET PASSCODE LOCK SCREEN */}
      {stage === 'locked' && (
        <div
          className="relative z-10 my-auto mx-auto w-full max-w-[760px] bg-white/95 border border-[#FBCFE8] rounded-3xl p-5 sm:p-10 shadow-sm"
          data-testid="lock-screen"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
            <div className="md:col-span-5 flex flex-col items-center text-center space-y-3">
              <div className="relative flex items-center justify-center">
                <StarPhotoFrame
                  src={primaryPhoto}
                  alt={`Star keepsake photo for ${displayRecipient}`}
                  className="-rotate-6 z-10"
                />
                {secondPhoto && (
                  <StarPhotoFrame
                    src={secondPhoto}
                    alt={`Memory star photo for ${displayRecipient}`}
                    className="-ml-10 mt-12 rotate-6"
                  />
                )}
              </div>

              <div className="pt-1 space-y-0.5">
                <p className="text-xs font-semibold text-[#DB2777]">
                  For {displayRecipient}
                </p>
                <p className="font-hand text-xl text-[#4A2535]">
                  A little world created just for us
                </p>
              </div>
            </div>

            <div className="md:col-span-7 flex flex-col items-center space-y-4">
              <h2 className="font-hand text-3xl text-[#4A2535]">
                Enter our secret code
              </h2>

              <div aria-label="Passcode digits entered" className="flex items-center gap-3">
                {[0, 1, 2, 3].map((slot) => {
                  const filled = slot < enteredDigits.length;
                  return (
                    <div
                      key={slot}
                      className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition-colors ${
                        filled
                          ? 'bg-[#F472B6] border-[#DB2777] text-white'
                          : 'bg-[#FFF5F8] border-[#F9A8D4] text-transparent'
                      }`}
                    >
                      <Heart className="w-4 h-4 fill-current" />
                    </div>
                  );
                })}
              </div>

              {passcodeError && (
                <p role="alert" className="text-xs font-medium text-[#DC2626]">
                  {passcodeError}
                </p>
              )}

              <div className="grid grid-cols-3 gap-2.5 w-full max-w-[240px]">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => handleKeypadDigit(digit)}
                    className="h-12 rounded-xl bg-[#FFF5F8] border border-[#FBCFE8] text-base font-semibold text-[#4A2535] hover:bg-[#FCE7F3] active:scale-95 transition-all cursor-pointer font-mono"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Delete last digit"
                  onClick={() => {
                    setPasscodeError('');
                    setEnteredDigits((prev) => prev.slice(0, -1));
                  }}
                  className="h-12 rounded-xl bg-[#FFF5F8] border border-[#FBCFE8] text-[#9D174D] flex items-center justify-center hover:bg-[#FCE7F3] cursor-pointer"
                >
                  <Delete className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleKeypadDigit('0')}
                  className="h-12 rounded-xl bg-[#FFF5F8] border border-[#FBCFE8] text-base font-semibold text-[#4A2535] hover:bg-[#FCE7F3] active:scale-95 transition-all cursor-pointer font-mono"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handleKeypadConfirm}
                  className="h-12 rounded-xl bg-[#EC4899] text-white text-sm font-bold hover:bg-[#DB2777] active:scale-95 transition-all cursor-pointer"
                >
                  OK
                </button>
              </div>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="text-xs font-medium text-[#9D174D] hover:underline cursor-pointer"
                >
                  {showHint ? `Hint: Try ${activePasscode}` : 'Need a code hint?'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 1: YOU UNLOCKED SURPRISES — 6 GIFT BOXES */}
      {stage === 'gifts' && (
        <div
          className="relative z-10 my-auto mx-auto w-full max-w-[840px] py-2 sm:py-4 text-center space-y-4 sm:space-y-6"
          data-testid="gifts-hub"
        >
          <div className="inline-block bg-white/95 border border-[#FBCFE8] rounded-2xl px-5 sm:px-8 py-3 sm:py-4 shadow-sm">
            <h2 className="text-lg sm:text-2xl font-bold tracking-wide text-[#9D174D]">
              YOU UNLOCKED 6 SURPRISES
            </h2>
            <p className="text-xs sm:text-sm text-[#6B3750] mt-0.5">
              Tap any gift box to open for {displayRecipient}
            </p>
          </div>

          <div className="grid grid-cols-3 sm:flex sm:flex-wrap sm:justify-center gap-2 sm:gap-3.5">
            <button
              type="button"
              onClick={() => {
                setCakeCut(false);
                setStage('cake');
              }}
              className="w-full sm:w-[144px] bg-white/95 hover:bg-white border border-[#FBCFE8] rounded-2xl p-2 sm:p-4 transition-all hover:-translate-y-1 shadow-sm cursor-pointer space-y-1.5"
            >
              <div className="animate-float-gentle">
                <GiftBoxSvg variant={5} />
              </div>
              <div>
                <p className="text-[11px] sm:text-xs font-bold text-[#4A2535] leading-tight">
                  Cake Cutting
                </p>
                <p className="text-[10px] text-[#9D174D] hidden sm:block">
                  {recipientName.trim() ? `${recipientName.trim()}'s cake` : 'Cut & celebrate'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStage('roses')}
              className="w-full sm:w-[144px] bg-white/95 hover:bg-white border border-[#FBCFE8] rounded-2xl p-2 sm:p-4 transition-all hover:-translate-y-1 shadow-sm cursor-pointer space-y-1.5"
            >
              <div className="animate-float-gentle">
                <GiftBoxSvg variant={0} />
              </div>
              <div>
                <p className="text-[11px] sm:text-xs font-bold text-[#4A2535] leading-tight">
                  Roses For You
                </p>
                <p className="text-[10px] text-[#9D174D] hidden sm:block">Cat &amp; love notes</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setActivePhotoIndex(0);
                setStage('photos');
              }}
              className="w-full sm:w-[144px] bg-white/95 hover:bg-white border border-[#FBCFE8] rounded-2xl p-2 sm:p-4 transition-all hover:-translate-y-1 shadow-sm cursor-pointer space-y-1.5"
            >
              <div className="animate-float-gentle">
                <GiftBoxSvg variant={3} />
              </div>
              <div>
                <p className="text-[11px] sm:text-xs font-bold text-[#4A2535] leading-tight">
                  Photo Memories
                </p>
                <p className="text-[10px] text-[#9D174D] hidden sm:block">
                  {allPhotos.length > 0 ? `${allPhotos.length} favorite photos` : '5-photo album'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStage('vinyl')}
              className="w-full sm:w-[144px] bg-white/95 hover:bg-white border border-[#FBCFE8] rounded-2xl p-2 sm:p-4 transition-all hover:-translate-y-1 shadow-sm cursor-pointer space-y-1.5"
            >
              <div className="animate-float-gentle">
                <GiftBoxSvg variant={1} />
              </div>
              <div>
                <p className="text-[11px] sm:text-xs font-bold text-[#4A2535] leading-tight">
                  Birthday Song
                </p>
                <p className="text-[10px] text-[#9D174D] hidden sm:block">Spin the vinyl</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStage('video')}
              className="w-full sm:w-[144px] bg-white/95 hover:bg-white border border-[#FBCFE8] rounded-2xl p-2 sm:p-4 transition-all hover:-translate-y-1 shadow-sm cursor-pointer space-y-1.5"
            >
              <div className="animate-float-gentle">
                <GiftBoxSvg variant={4} />
              </div>
              <div>
                <p className="text-[11px] sm:text-xs font-bold text-[#4A2535] leading-tight">
                  Birthday Video
                </p>
                <p className="text-[10px] text-[#9D174D] hidden sm:block">
                  {videoObjectUrl ? 'Play special clip' : 'Birthday reel'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setStage('letter');
                setLetterOpened(false);
              }}
              className="w-full sm:w-[144px] bg-white/95 hover:bg-white border border-[#FBCFE8] rounded-2xl p-2 sm:p-4 transition-all hover:-translate-y-1 shadow-sm cursor-pointer space-y-1.5"
            >
              <div className="animate-float-gentle">
                <GiftBoxSvg variant={2} />
              </div>
              <div>
                <p className="text-[11px] sm:text-xs font-bold text-[#4A2535] leading-tight">
                  Birthday Letter
                </p>
                <p className="text-[10px] text-[#9D174D] hidden sm:block">Personal note</p>
              </div>
            </button>
          </div>

          {!isPreview && (
            <button
              type="button"
              onClick={() => {
                setStage('locked');
                setEnteredDigits('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9D174D] hover:underline cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock screen</span>
            </button>
          )}
        </div>
      )}

      {/* STAGE 1B: PERSONALIZED BIRTHDAY CAKE CUTTING */}
      {stage === 'cake' && (
        <div
          className="relative z-10 my-auto mx-auto w-full max-w-[760px] bg-white/95 border border-[#FBCFE8] rounded-3xl p-4 sm:p-7 shadow-sm space-y-3 sm:space-y-4 text-center"
          data-testid="cake-stage"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="text-left min-w-0">
              <h2 className="font-hand text-2xl sm:text-4xl text-[#9D174D] leading-tight">
                {recipientName.trim()
                  ? `${recipientName.trim()}'s Birthday Cake`
                  : 'Birthday Cake Cutting'}
              </h2>
              <p className="text-[11px] sm:text-xs text-[#6B3750] mt-0.5">
                {cakeCut
                  ? `Happy Birthday, ${displayRecipient}! Enjoy the first sweet slice`
                  : 'Make a birthday wish and tap the cake to cut it!'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-[#FCE7F3] text-[#DB2777] flex items-center justify-center shrink-0">
              <Cake className="w-5 h-5" />
            </div>
          </div>

          <div className="relative max-w-[440px] mx-auto rounded-3xl overflow-hidden border-2 border-[#FBCFE8] shadow-sm bg-[#FFF5F8]">
            <button
              type="button"
              onClick={handleCutCake}
              disabled={cakeCut || cuttingAnim}
              aria-label={cakeCut ? 'Birthday cake has been cut' : 'Tap to cut birthday cake'}
              className="relative block w-full text-left cursor-pointer disabled:cursor-default focus:outline-none focus:ring-2 focus:ring-[#EC4899]"
            >
              <img
                src="/assets/aistudio/file_00000000195c821196bbe3825b3514df_a20b87a3.png"
                alt={
                  recipientName.trim()
                    ? `Pink birthday cake for ${recipientName.trim()}`
                    : 'Pink birthday cake with cherries and glitter topper'
                }
                className={`w-full h-auto block transition-transform duration-500 ${
                  cakeCut ? 'scale-[1.02]' : 'hover:scale-[1.01]'
                }`}
              />

              {/* Personalized frosted name plaque on the cake front when a name is written */}
              {recipientName.trim() && (
                <div
                  data-testid="cake-name-plaque"
                  className="absolute top-[56.5%] left-[31.5%] w-[46.5%] h-[24%] rounded-2xl bg-[#FFF6F9] border border-[#F9A8D4] shadow-sm flex flex-col items-center justify-center px-2 py-0.5 pointer-events-none"
                >
                  <span className="text-[9px] sm:text-[11px] font-bold tracking-wider uppercase text-[#DB2777] leading-none">
                    Happy Birthday
                  </span>
                  <span className="font-hand text-xl sm:text-3xl font-bold text-[#3B1F2B] leading-tight truncate max-w-full">
                    {recipientName.trim()} ♥
                  </span>
                </div>
              )}

              {/* Animated vertical slice line while/after cutting */}
              {(cuttingAnim || cakeCut) && (
                <div
                  aria-hidden="true"
                  className={`absolute inset-y-[32%] left-1/2 -translate-x-1/2 w-1 rounded-full transition-all duration-500 pointer-events-none ${
                    cuttingAnim
                      ? 'bg-gradient-to-b from-white via-[#FBBF24] to-[#EC4899] shadow-[0_0_16px_rgba(236,72,153,0.9)] scale-y-110'
                      : 'bg-gradient-to-b from-[#FFF1F2]/90 via-[#F472B6]/85 to-transparent'
                  }`}
                />
              )}

              {!cakeCut && !cuttingAnim && (
                <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 text-[#9D174D] text-[11px] font-bold shadow-xs border border-[#FBCFE8]">
                  <Utensils className="w-3 h-3" />
                  <span>Tap to cut</span>
                </span>
              )}
            </button>
          </div>

          {!cakeCut ? (
            <div className="pt-0.5">
              <button
                type="button"
                onClick={handleCutCake}
                disabled={cuttingAnim}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold bg-[#EC4899] text-white rounded-full hover:bg-[#DB2777] transition-colors cursor-pointer shadow-sm disabled:opacity-60"
              >
                <Utensils className="w-4 h-4" />
                <span>{cuttingAnim ? 'Cutting Cake...' : 'Cut the Cake'}</span>
              </button>
            </div>
          ) : (
            <div
              data-testid="cake-slice-served"
              className="max-w-[440px] mx-auto rounded-2xl bg-[#FFF5F8] border border-[#FBCFE8] p-3.5 sm:p-4 flex items-center gap-3 text-left"
            >
              <CakeSliceSvg />
              <div className="flex-1 min-w-0 space-y-1">
                <p className="font-hand text-xl sm:text-2xl text-[#9D174D] leading-tight">
                  First Slice for {displayRecipient}!
                </p>
                <p className="text-[11px] sm:text-xs text-[#6B3750]">
                  May your year ahead be filled with sweetness, smiles, and every wish coming true.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setCakeCut(false)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#9D174D] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Cut Again</span>
                  </button>
                  {!isPreview && onCelebrate && (
                    <button
                      type="button"
                      onClick={onCelebrate}
                      className="inline-flex items-center gap-1 px-3 py-1 text-[11px] font-semibold bg-[#FCE7F3] text-[#9D174D] border border-[#FBCFE8] rounded-full hover:bg-[#FBCFE8]/70 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Send Confetti</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STAGE 2: CAT GIVING ROSES + 6 TAPPABLE FLOATING ROSES */}
      {stage === 'roses' && (
        <div
          className="relative z-10 my-auto mx-auto w-full max-w-[820px] py-2 sm:py-4 text-center space-y-3 sm:space-y-5"
          data-testid="flowers-stage"
        >
          <div>
            <h2 className="font-hand text-3xl sm:text-5xl text-[#9D174D]">
              Your Favorite Roses
            </h2>
            <p className="text-xs sm:text-sm text-[#6B3750]">
              Tap any rose around the kitty for a sweet birthday note
            </p>
          </div>

          <div className="grid grid-cols-[56px_1fr_56px] sm:grid-cols-[108px_1fr_108px] items-center gap-1 sm:gap-4 max-w-[680px] mx-auto">
            <div className="space-y-2 sm:space-y-4">
              {[0, 1, 2].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveRoseNoteIndex(idx)}
                  aria-label={`Open rose note ${idx + 1}`}
                  className={`block mx-auto p-1 sm:p-1.5 rounded-2xl hover:bg-white/80 transition-transform hover:scale-110 cursor-pointer ${
                    idx === 1 ? 'sm:-translate-x-8' : ''
                  }`}
                >
                  <div className="animate-rose-sway">
                    <RoseBudSvg color={roseNotes[idx].color} />
                  </div>
                </button>
              ))}
            </div>

            <div className="flex flex-col items-center justify-center">
              <RoseCatSvg />
            </div>

            <div className="space-y-2 sm:space-y-4">
              {[3, 4, 5].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveRoseNoteIndex(idx)}
                  aria-label={`Open rose note ${idx + 1}`}
                  className={`block mx-auto p-1 sm:p-1.5 rounded-2xl hover:bg-white/80 transition-transform hover:scale-110 cursor-pointer ${
                    idx === 4 ? 'sm:translate-x-8' : ''
                  }`}
                >
                  <div className="animate-rose-sway">
                    <RoseBudSvg color={roseNotes[idx].color} />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {activeRoseNoteIndex !== null && (
            <div
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-40 bg-[#4A2535]/40 backdrop-blur-xs flex items-center justify-center p-6"
            >
              <div className="max-w-sm w-full bg-white border-2 border-[#FBCFE8] rounded-3xl p-7 text-center space-y-4 shadow-xl">
                <div className="flex justify-end">
                  <button
                    type="button"
                    aria-label="Close rose note"
                    onClick={() => setActiveRoseNoteIndex(null)}
                    className="p-1 text-[#9D174D] hover:bg-[#FFF5F8] rounded-full cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <RoseBudSvg color={roseNotes[activeRoseNoteIndex].color} />
                <h3 className="font-hand text-3xl text-[#9D174D]">
                  {roseNotes[activeRoseNoteIndex].title}
                </h3>
                <p className="text-sm text-[#4A2535] leading-relaxed">
                  {roseNotes[activeRoseNoteIndex].body}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveRoseNoteIndex(null)}
                  className="px-5 py-2 text-xs font-semibold bg-[#EC4899] text-white rounded-full hover:bg-[#DB2777] cursor-pointer"
                >
                  Keep smiling
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STAGE 3: 5-PHOTO MEMORIES GALLERY */}
      {stage === 'photos' && (
        <div
          className="relative z-10 my-auto mx-auto w-full max-w-[760px] bg-white/95 border border-[#FBCFE8] rounded-3xl p-4 sm:p-7 shadow-sm space-y-3 sm:space-y-4 text-center"
          data-testid="photos-stage"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-left">
              <h2 className="font-hand text-3xl sm:text-4xl text-[#9D174D] leading-none">
                Favorite Memories
              </h2>
              <p className="text-[11px] sm:text-xs text-[#6B3750] mt-1">
                {allPhotos.length > 0
                  ? `Photo ${activePhotoIndex + 1} of ${allPhotos.length} for ${displayRecipient}`
                  : `5-photo keepsake frame for ${displayRecipient}`}
              </p>
            </div>
            <HeartCatStickerSvg />
          </div>

          {allPhotos.length > 0 ? (
            <>
              <div className="relative rounded-2xl overflow-hidden bg-[#FFF5F8] border border-[#FBCFE8] aspect-[4/3] sm:aspect-[16/10] max-h-[320px] mx-auto flex items-center justify-center">
                <img
                  src={allPhotos[activePhotoIndex] ?? allPhotos[0]}
                  alt={`Memory ${activePhotoIndex + 1} for ${displayRecipient}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain bg-[#FFF5F8]"
                />
                {allPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous photo"
                      onClick={() =>
                        setActivePhotoIndex((i) => (i - 1 + allPhotos.length) % allPhotos.length)
                      }
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-[#FBCFE8] text-[#9D174D] flex items-center justify-center shadow-sm hover:bg-white cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={() => setActivePhotoIndex((i) => (i + 1) % allPhotos.length)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-[#FBCFE8] text-[#9D174D] flex items-center justify-center shadow-sm hover:bg-white cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 max-w-[500px] mx-auto">
                {Array.from({ length: 5 }, (_, idx) => {
                  const src = allPhotos[idx];
                  if (!src) {
                    return (
                      <div
                        key={idx}
                        className="aspect-square rounded-xl border border-dashed border-[#FBCFE8] bg-[#FFF5F8]/60 flex items-center justify-center text-[#F472B6]/60"
                      >
                        <Camera className="w-4 h-4" />
                      </div>
                    );
                  }
                  const active = idx === activePhotoIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePhotoIndex(idx)}
                      aria-label={`View photo ${idx + 1}`}
                      className={`aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                        active
                          ? 'border-[#EC4899] scale-105 shadow-xs'
                          : 'border-[#FBCFE8] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={src}
                        alt={`Thumbnail ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="py-6 sm:py-10 rounded-2xl bg-[#FFF5F8] border border-[#FBCFE8] flex flex-col items-center space-y-3">
              <StarPhotoFrame src="" alt={`Placeholder memory for ${displayRecipient}`} />
              <p className="text-xs sm:text-sm text-[#6B3750] max-w-xs">
                {isPreview
                  ? 'Upload up to 5 photos in Create Surprise to fill this keepsake gallery.'
                  : `Sending golden birthday memories to ${displayRecipient}!`}
              </p>
            </div>
          )}
        </div>
      )}

      {/* STAGE 4: SONGS THAT REMIND ME OF YOU + SPINNING VINYL */}
      {stage === 'vinyl' && (
        <div
          className="relative z-10 my-auto mx-auto w-full max-w-[820px] bg-white/95 border border-[#FBCFE8] rounded-3xl p-4 sm:p-8 shadow-sm space-y-3 sm:space-y-4"
          data-testid="vinyl-stage"
        >
          <div className="flex items-center justify-between gap-2">
            <MusicStaffCatSvg />
            <span className="text-[11px] sm:text-xs font-semibold text-[#9D174D] text-right">
              {isPlaying ? 'Now spinning your track' : 'Press play to spin'}
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-12 gap-3 sm:gap-6 items-center">
            <div className="col-span-1 md:col-span-4 bg-[#FFF5F8] border border-[#FBCFE8] rounded-2xl p-2.5 sm:p-4 space-y-2 sm:space-y-3">
              <div className="aspect-square rounded-xl overflow-hidden bg-[#FCE7F3] border border-[#FBCFE8]">
                {primaryPhoto ? (
                  <img
                    src={primaryPhoto}
                    alt={`Cover portrait for ${displayRecipient}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center">
                    <Music className="w-8 h-8 sm:w-10 sm:h-10 text-[#EC4899] mb-1.5" />
                    <span className="font-hand text-xl sm:text-2xl text-[#9D174D]">{displayRecipient}</span>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-1.5">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#4A2535] truncate">{resolvedMusicTitle}</p>
                  <p className="text-[11px] sm:text-xs text-[#9D174D] truncate">For {displayRecipient}</p>
                </div>
                {musicType !== 'none' && (
                  <button
                    type="button"
                    onClick={toggleMusic}
                    aria-label={isPlaying ? 'Pause song' : 'Play song'}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#EC4899] text-white flex items-center justify-center shrink-0 hover:bg-[#DB2777] cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 ml-0.5" />}
                  </button>
                )}
              </div>
            </div>

            <div className="hidden md:block md:col-span-3 text-center space-y-2">
              <h2 className="font-hand text-4xl leading-none text-[#9D174D]">
                Songs That Remind Me Of You
              </h2>
              <div className="flex justify-center pt-1">
                <HeartCatStickerSvg />
              </div>
            </div>

            <div className="col-span-1 md:col-span-5 flex flex-col items-center space-y-2.5 sm:space-y-4">
              <div className="w-full bg-[#7E3A4D] text-white rounded-2xl px-3 py-2 sm:px-4 sm:py-3 text-center shadow-sm">
                <p className="font-hand text-base sm:text-xl leading-snug">
                  {lyricQuotes[lyricIndex]}
                </p>
              </div>
              <VinylDiscSvg spinning={isPlaying} />
            </div>
          </div>

          <div className="md:hidden flex items-center justify-center gap-2 pt-1">
            <h2 className="font-hand text-2xl text-[#9D174D] text-center">
              Songs That Remind Me Of You
            </h2>
          </div>
        </div>
      )}

      {/* STAGE 5: BIRTHDAY VIDEO SURPRISE */}
      {stage === 'video' && (
        <div
          className="relative z-10 my-auto mx-auto w-full max-w-[760px] bg-white/95 border border-[#FBCFE8] rounded-3xl p-4 sm:p-7 shadow-sm space-y-3 sm:space-y-4 text-center"
          data-testid="video-stage"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="text-left min-w-0">
              <h2 className="font-hand text-3xl sm:text-4xl text-[#9D174D] leading-none">
                Special Birthday Video
              </h2>
              <p className="text-[11px] sm:text-xs text-[#6B3750] mt-1 truncate">
                {videoObjectUrl
                  ? videoTitle?.trim()
                    ? `${videoTitle.trim()} · For ${displayRecipient}`
                    : `Recorded especially for ${displayRecipient}`
                  : allPhotos.length > 0
                    ? `Birthday Photo Reel · For ${displayRecipient}`
                    : `Birthday moment for ${displayRecipient}`}
              </p>
            </div>
            <div className="shrink-0">
              <HeartCatStickerSvg />
            </div>
          </div>

          {videoObjectUrl ? (
            <div className="space-y-3">
              {!videoPlaybackError ? (
                <div className="rounded-2xl overflow-hidden border border-[#FBCFE8] bg-black">
                  <video
                    key={videoObjectUrl}
                    src={videoObjectUrl}
                    controls
                    playsInline
                    preload="metadata"
                    onPlay={() => pauseMusic()}
                    onError={() => setVideoPlaybackError(true)}
                    className="w-full max-h-[300px] sm:max-h-[380px] mx-auto"
                  />
                </div>
              ) : (
                <div className="py-6 px-4 rounded-2xl bg-[#FFF5F8] border border-[#FBCFE8] flex flex-col items-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#FCE7F3] text-[#EC4899] flex items-center justify-center">
                    <Film className="w-6 h-6" />
                  </div>
                  <p className="text-xs sm:text-sm text-[#6B3750] max-w-sm">
                    This browser couldn&apos;t play this video format directly inside the frame. Download it below to watch on your phone.
                  </p>
                  <a
                    href={videoObjectUrl}
                    download={`${(videoTitle?.trim() || 'birthday-video').replace(/[^a-zA-Z0-9_-]+/g, '-')}.mp4`}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#EC4899] text-white rounded-full hover:bg-[#DB2777]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Video</span>
                  </a>
                </div>
              )}
              {!isPreview && onCelebrate && (
                <button
                  type="button"
                  onClick={onCelebrate}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#FCE7F3] text-[#9D174D] border border-[#FBCFE8] rounded-full hover:bg-[#FBCFE8]/70 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Send Confetti</span>
                </button>
              )}
            </div>
          ) : allPhotos.length > 0 ? (
            <div className="space-y-3" data-testid="photo-reel-player">
              <div className="relative rounded-2xl overflow-hidden border border-[#FBCFE8] bg-[#FFF5F8] aspect-[4/3] max-h-[320px] mx-auto">
                <img
                  src={allPhotos[reelIndex % allPhotos.length]}
                  alt={`Birthday reel slide ${(reelIndex % allPhotos.length) + 1} for ${displayRecipient}`}
                  className="w-full h-full object-cover transition-transform duration-700 scale-[1.03]"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#3B1F2B]/80 via-[#3B1F2B]/30 to-transparent p-3 sm:p-4 flex items-end justify-between gap-2 text-left">
                  <div className="min-w-0">
                    <p className="font-hand text-xl sm:text-2xl text-white leading-tight truncate">
                      Happy Birthday, {displayRecipient}!
                    </p>
                    <p className="text-[11px] text-white/85">
                      Moment {(reelIndex % allPhotos.length) + 1} of {allPhotos.length}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReelPlaying((prev) => !prev)}
                    aria-label={reelPlaying ? 'Pause photo reel' : 'Play photo reel'}
                    className="w-9 h-9 rounded-full bg-[#EC4899] text-white flex items-center justify-center shrink-0 hover:bg-[#DB2777] cursor-pointer shadow-sm"
                  >
                    {reelPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 ml-0.5" />
                    )}
                  </button>
                </div>
              </div>

              {allPhotos.length > 1 && (
                <div className="flex items-center justify-center gap-1.5">
                  {allPhotos.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Show reel photo ${idx + 1}`}
                      onClick={() => setReelIndex(idx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === reelIndex % allPhotos.length
                          ? 'w-5 bg-[#EC4899]'
                          : 'w-2 bg-[#FBCFE8] hover:bg-[#F472B6]'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="py-8 px-4 rounded-2xl bg-[#FFF5F8] border border-[#FBCFE8] flex flex-col items-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#FCE7F3] text-[#EC4899] flex items-center justify-center">
                <Film className="w-7 h-7" />
              </div>
              <p className="font-hand text-2xl text-[#9D174D]">
                Happy Birthday, {displayRecipient}!
              </p>
              <p className="text-xs sm:text-sm text-[#6B3750] max-w-sm">
                {isPreview
                  ? 'Upload a video clip (MP4/MOV) in Create Surprise and it will play right inside this cinema frame.'
                  : 'Wishing you endless joy, laughter, and magic on your special day!'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* STAGE 6: PINK ENVELOPE & BIRTHDAY LETTER */}
      {stage === 'letter' && (
        <div
          className="relative z-10 my-auto mx-auto w-full max-w-[740px] py-2 sm:py-4 text-center space-y-4 sm:space-y-6"
          data-testid="letter-stage"
        >
          {!letterOpened ? (
            <div className="bg-white/95 border border-[#FBCFE8] rounded-3xl p-5 sm:p-8 space-y-4 sm:space-y-5 shadow-sm">
              <EnvelopeBearSvg opened={false} />
              <div className="space-y-1">
                <h2 className="font-hand text-3xl text-[#9D174D]">
                  A birthday letter for {displayRecipient}
                </h2>
                <p className="text-xs text-[#6B3750]">Tap below to break the heart seal</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLetterOpened(true);
                  onCelebrate?.();
                }}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold bg-[#EC4899] text-white rounded-full hover:bg-[#DB2777] transition-colors cursor-pointer shadow-sm"
              >
                <MailOpen className="w-4 h-4" />
                <span>Click to open letter</span>
              </button>
            </div>
          ) : (
            <div className="relative bg-white/95 border-2 border-[#FBCFE8] rounded-3xl p-5 sm:p-10 text-left shadow-sm space-y-4 sm:space-y-6">
              <div className="flex items-start justify-between gap-3 border-b border-[#FBCFE8] pb-3.5 sm:pb-4">
                <div className="min-w-0">
                  <h2 className="font-hand text-2xl sm:text-4xl text-[#9D174D] leading-snug">
                    My Dearest {displayRecipient},
                  </h2>
                  {stats && (
                    <p className="text-[11px] sm:text-xs font-mono tabular-nums text-[#9D174D]/80 mt-1">
                      Born {stats.formattedDob}
                      {stats.isBikramSambat
                        ? stats.turningAge > 0
                          ? ` · ${stats.turningAge} Years Young`
                          : ''
                        : stats.isBirthdayToday
                          ? ` · Happy ${stats.turningAge}th Birthday Today`
                          : ` · Turning ${stats.turningAge} in ${stats.daysUntilNextBirthday} days`}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setLetterOpened(false)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#9D174D] hover:underline cursor-pointer shrink-0 pt-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Replay</span>
                </button>
              </div>

              <p className="text-sm sm:text-base text-[#4A2535] leading-relaxed whitespace-pre-line">
                {displayMessage}
              </p>

              <div className="pt-2 flex flex-wrap items-end justify-between gap-4">
                <div className="flex items-center gap-3">
                  <HeartCatStickerSvg />
                  <p className="font-hand text-3xl text-[#9D174D]">
                    {senderName.trim() ? `Yours Truly, ${senderName.trim()} ♥` : 'Yours Truly ♥'}
                  </p>
                </div>
                {!isPreview && onCelebrate && (
                  <button
                    type="button"
                    onClick={onCelebrate}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#FCE7F3] text-[#9D174D] border border-[#FBCFE8] rounded-full hover:bg-[#FBCFE8]/70 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Send Confetti</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Navigation Arrows & Floating Bottom Audio Pill Bar */}
      {stage !== 'locked' && (
        <div className="relative z-10 mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous surprise"
              onClick={goPrevStage}
              className="w-9 h-9 rounded-full bg-white border border-[#FBCFE8] text-[#9D174D] flex items-center justify-center hover:bg-[#FCE7F3] cursor-pointer shadow-xs"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setStage('gifts')}
              className="px-3.5 py-1.5 text-xs font-semibold bg-white border border-[#FBCFE8] text-[#9D174D] rounded-full hover:bg-[#FCE7F3] cursor-pointer"
            >
              All Surprises
            </button>
            <button
              type="button"
              aria-label="Next surprise"
              onClick={goNextStage}
              className="w-9 h-9 rounded-full bg-white border border-[#FBCFE8] text-[#9D174D] flex items-center justify-center hover:bg-[#FCE7F3] cursor-pointer shadow-xs"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {musicType !== 'none' && (
            <div className="flex items-center gap-3 bg-[#4A2535] text-white px-4 py-2 rounded-full shadow-md max-w-full">
              <button
                type="button"
                onClick={toggleMusic}
                aria-pressed={isPlaying}
                aria-label={isPlaying ? 'Pause birthday music' : 'Play birthday music'}
                className="w-7 h-7 rounded-full bg-[#EC4899] flex items-center justify-center shrink-0 hover:bg-[#DB2777] cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
              </button>
              <span className="text-xs font-medium truncate max-w-[180px]">
                {resolvedMusicTitle}
              </span>
              <Volume2 className="w-3.5 h-3.5 text-[#F9A8D4] shrink-0" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
