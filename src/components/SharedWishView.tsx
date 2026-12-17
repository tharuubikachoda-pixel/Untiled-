import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, Plus } from 'lucide-react';
import { fetchBirthdayWishById } from '../lib/firebase';
import { buildShareUrl, type BirthdayWishRecord } from '../utils/birthday';
import { ConfettiCanvas } from './ConfettiCanvas';
import { WishExperience } from './WishExperience';

interface SharedWishViewProps {
  wishId: string;
  onCreateNew: () => void;
}

export function SharedWishView({ wishId, onCreateNew }: SharedWishViewProps) {
  const [loading, setLoading] = useState(true);
  const [wish, setWish] = useState<BirthdayWishRecord | null>(null);
  const [audioObjectUrl, setAudioObjectUrl] = useState<string | null>(null);
  const [videoObjectUrl, setVideoObjectUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    let currentAudioUrl: string | null = null;
    let currentVideoUrl: string | null = null;

    setLoading(true);
    setErrorMsg(null);
    setWish(null);

    fetchBirthdayWishById(wishId)
      .then(({ wish: fetched, audioObjectUrl: audioUrl, videoObjectUrl: videoUrl }) => {
        if (!active) {
          if (audioUrl) URL.revokeObjectURL(audioUrl);
          if (videoUrl) URL.revokeObjectURL(videoUrl);
          return;
        }
        currentAudioUrl = audioUrl;
        currentVideoUrl = videoUrl;
        setWish(fetched);
        setAudioObjectUrl(audioUrl);
        setVideoObjectUrl(videoUrl);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load this birthday wish.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (currentAudioUrl) {
        URL.revokeObjectURL(currentAudioUrl);
      }
      if (currentVideoUrl) {
        URL.revokeObjectURL(currentVideoUrl);
      }
    };
  }, [wishId]);

  const handleCopyLink = async () => {
    const url = buildShareUrl(window.location.origin, wishId);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-[920px] mx-auto px-6 py-12">
        <div className="h-[520px] bg-white/80 border border-[#FBCFE8] rounded-3xl animate-pulse" />
      </main>
    );
  }

  if (errorMsg || !wish) {
    return (
      <main className="max-w-[640px] mx-auto px-6 py-20 text-center">
        <div className="bg-white border border-[#FBCFE8] rounded-3xl p-10 space-y-4 shadow-sm">
          <h1 className="font-hand text-4xl font-bold text-[#9D174D]">
            Birthday Surprise Not Found
          </h1>
          <p className="text-sm text-[#6B3750] leading-relaxed">
            {errorMsg
              ? 'This birthday surprise could not be loaded right now.'
              : 'This link may be incomplete or the birthday surprise was removed.'}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#EC4899] text-white rounded-xl hover:bg-[#DB2777] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create a New Wish</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[980px] mx-auto px-3 sm:px-6 py-3.5 sm:py-8 space-y-3 sm:space-y-5" data-testid="shared-wish-view">
      <ConfettiCanvas triggerKey={confettiKey} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#9D174D] hover:underline transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Create your own surprise</span>
        </button>

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold bg-white border border-[#FBCFE8] text-[#9D174D] rounded-xl hover:bg-[#FCE7F3] transition-colors cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Link Copied' : 'Copy Share Link'}</span>
        </button>
      </div>

      <WishExperience
        recipientName={wish.recipientName}
        senderName={wish.senderName}
        dateOfBirth={wish.dateOfBirth}
        passcode={wish.passcode}
        message={wish.message}
        photoDataUrl={wish.photoDataUrl}
        secondaryPhotoDataUrl={wish.secondaryPhotoDataUrl}
        photos={wish.photos}
        videoTitle={wish.videoTitle}
        videoObjectUrl={videoObjectUrl}
        musicType={wish.musicType}
        musicPresetId={wish.musicPresetId}
        musicTitle={wish.musicTitle}
        audioObjectUrl={audioObjectUrl}
        theme={wish.theme}
        onCelebrate={() => setConfettiKey((k) => k + 1)}
      />
    </main>
  );
}
