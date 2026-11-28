import { Component, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { IntroOverlay } from './components/IntroOverlay';
import { MemoriesGallery } from './components/MemoriesGallery';
import { MuseumCanvas } from './components/MuseumCanvas';
import { ProposalOverlay } from './components/ProposalOverlay';
import { GALLERY_CONFIG } from './config/galleryConfig';
import {
  MuseumPhase,
  NoButtonState,
  computeNoState,
} from './state/museumState';

const INITIAL_NO_STATE: NoButtonState = {
  noCount: 0,
  message: '',
  yesScale: 1,
  noScale: 1,
  sadCat: false,
};

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export default function App() {
  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [phase, setPhase] = useState<MuseumPhase>(autostart ? 'walk' : 'intro');
  const [heroPhotoUrl, setHeroPhotoUrl] = useState<string>(
    GALLERY_CONFIG.PHOTO_SRC
  );
  const [customPhotos, setCustomPhotos] = useState<string[]>([]);
  const [noState, setNoState] = useState<NoButtonState>(INITIAL_NO_STATE);
  const [burstKey, setBurstKey] = useState(0);
  const [showMemoriesCta, setShowMemoriesCta] = useState(false);
  const [walkResetNonce, setWalkResetNonce] = useState(0);

  // Sync deterministic phase attribute on body for inspection
  useEffect(() => {
    document.body.dataset.phase = phase;
  }, [phase]);

  // Transition from "forever starts now" card to "Noah wants to kiss you" prompt
  useEffect(() => {
    if (phase !== 'said-yes') return;
    const t = window.setTimeout(() => {
      setPhase('kiss-prompt');
    }, 1800);
    return () => window.clearTimeout(t);
  }, [phase]);

  // Reveal "See our memories" cleanly after enjoying the kiss embrace
  useEffect(() => {
    if (phase !== 'kiss') {
      setShowMemoriesCta(false);
      return;
    }
    const t = window.setTimeout(() => {
      setShowMemoriesCta(true);
    }, 2600);
    return () => window.clearTimeout(t);
  }, [phase]);

  const handleEnterGallery = useCallback(() => {
    setPhase('walk');
  }, []);

  const handlePickPhoto = useCallback((url: string) => {
    setHeroPhotoUrl(url);
    setCustomPhotos([url]);
  }, []);

  const handleSkipToQuestion = useCallback(() => {
    setPhase('kneel');
  }, []);

  const handleReachKneel = useCallback(() => {
    setPhase('kneel');
  }, []);

  const handleShowBoard = useCallback(() => {
    setPhase('board');
  }, []);

  const handleNoClick = useCallback(() => {
    setNoState((prev) => computeNoState(prev.noCount, GALLERY_CONFIG.NO_LINES));
  }, []);

  const handleYesClick = useCallback(() => {
    setBurstKey((k) => k + 1);
    setPhase('said-yes');
  }, []);

  const handleKissYes = useCallback(() => {
    setBurstKey((k) => k + 1);
    setPhase('kiss');
  }, []);

  const handleKissSkip = useCallback(() => {
    setPhase('memories');
  }, []);

  const handleSeeMemories = useCallback(() => {
    setPhase('memories');
  }, []);

  const handleReplay = useCallback(() => {
    setNoState(INITIAL_NO_STATE);
    setShowMemoriesCta(false);
    setWalkResetNonce((n) => n + 1);
    setPhase('walk');
  }, []);

  const allPhotos = useMemo(() => {
    if (customPhotos.length > 0) {
      return [...customPhotos, ...GALLERY_CONFIG.MEMORIES.slice(1)];
    }
    return GALLERY_CONFIG.MEMORIES;
  }, [customPhotos]);

  const celebrationActive =
    phase === 'said-yes' || phase === 'kiss-prompt' || phase === 'kiss';

  return (
    <main className="relative w-full h-full overflow-hidden">
      <CanvasErrorBoundary
        fallback={
          <div className="fixed inset-0 z-0 flex flex-col items-center justify-center bg-[#181618] px-6 text-center">
            <div className="bg-[#f9f7f2] p-3 border-[6px] border-[#151416] shadow-2xl max-w-xs w-full">
              <img
                src={heroPhotoUrl}
                alt={`For ${GALLERY_CONFIG.NAME}`}
                className="w-full aspect-[3/4] object-cover block"
              />
            </div>
          </div>
        }
      >
        <MuseumCanvas
          config={GALLERY_CONFIG}
          phase={phase}
          heroPhotoUrl={heroPhotoUrl}
          walkResetNonce={walkResetNonce}
          onReachKneel={handleReachKneel}
          onShowBoard={handleShowBoard}
        />
      </CanvasErrorBoundary>

      {phase === 'walk' && (
        <button
          type="button"
          data-testid="skip-btn"
          onClick={handleSkipToQuestion}
          className="fixed top-4 right-4 z-20 px-4 py-1.5 rounded-full bg-[#1d1b1d]/85 hover:bg-[#111011] text-[#f5efe6] text-xs font-medium border border-white/15 underline underline-offset-4 transition cursor-pointer"
        >
          Skip to the question
        </button>
      )}

      <IntroOverlay
        visible={phase === 'intro'}
        hisName={GALLERY_CONFIG.HIS_NAME}
        herName={GALLERY_CONFIG.NAME}
        onEnter={handleEnterGallery}
        onPickPhoto={handlePickPhoto}
      />

      <ProposalOverlay
        phase={phase}
        hisName={GALLERY_CONFIG.HIS_NAME}
        noState={noState}
        showMemoriesCta={showMemoriesCta}
        onNoClick={handleNoClick}
        onYesClick={handleYesClick}
        onKissYes={handleKissYes}
        onKissSkip={handleKissSkip}
        onSeeMemories={handleSeeMemories}
        onReplay={handleReplay}
      />

      <MemoriesGallery
        visible={phase === 'memories'}
        title={GALLERY_CONFIG.WIN_TITLE}
        message={GALLERY_CONFIG.WIN_MSG.replace(
          /\{name\}/g,
          GALLERY_CONFIG.NAME
        )}
        photos={allPhotos}
        onReplay={handleReplay}
      />

      <ConfettiCanvas active={celebrationActive} burstKey={burstKey} />
    </main>
  );
}
