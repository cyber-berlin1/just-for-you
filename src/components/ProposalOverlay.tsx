import { MuseumPhase, NoButtonState } from '../state/museumState';

interface ProposalOverlayProps {
  phase: MuseumPhase;
  hisName: string;
  noState: NoButtonState;
  showReplayCta: boolean;
  onNoClick: () => void;
  onYesClick: () => void;
  onKissYes: () => void;
  onKissSkip: () => void;
  onReplay: () => void;
}

function CuteCatSvg({ happy, sad }: { happy: boolean; sad: boolean }) {
  return (
    <svg
      viewBox="0 0 160 160"
      className="w-20 h-20 sm:w-24 sm:h-24 mx-auto"
      aria-hidden="true"
    >
      {/* Left & Right Ears */}
      <path
        d="M36 66 L42 18 L76 42 Z M124 66 L118 18 L84 42 Z"
        fill="#ffffff"
        stroke="#3b2a2e"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path
        d="M42 60 L46 29 L69 45 Z M118 60 L114 29 L91 45 Z"
        fill="#f2c1c7"
      />
      {/* Head */}
      <ellipse
        cx="80"
        cy="84"
        rx="52"
        ry="45"
        fill="#ffffff"
        stroke="#3b2a2e"
        strokeWidth="4.5"
      />
      {/* Eyes */}
      {happy ? (
        <g
          fill="none"
          stroke="#3b2a2e"
          strokeWidth="4"
          strokeLinecap="round"
        >
          <path d="M52 80 Q61 70 70 80" />
          <path d="M90 80 Q99 70 108 80" />
        </g>
      ) : (
        <g>
          <circle cx="61" cy="78" r="5" fill="#3b2a2e" />
          <circle cx="99" cy="78" r="5" fill="#3b2a2e" />
          <circle cx="59.5" cy="76.5" r="1.8" fill="#ffffff" />
          <circle cx="97.5" cy="76.5" r="1.8" fill="#ffffff" />
        </g>
      )}
      {/* Blush */}
      <ellipse cx="48" cy="94" rx="8" ry="5.5" fill="#f7c5cb" />
      <ellipse cx="112" cy="94" rx="8" ry="5.5" fill="#f7c5cb" />
      {/* Mouth */}
      <path
        d={
          happy
            ? 'M68 92 Q80 108 92 92'
            : sad
            ? 'M72 99 Q80 91 88 99'
            : 'M72 95 Q80 102 88 95'
        }
        fill="none"
        stroke="#3b2a2e"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Heart held by paws */}
      <path
        d="M80 152 C50 132 54 110 70 113 C76 114 80 119 80 119 C80 119 84 114 90 113 C106 110 110 132 80 152 Z"
        fill="#cf4568"
        stroke="#3b2a2e"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ProposalOverlay({
  phase,
  hisName,
  noState,
  showReplayCta,
  onNoClick,
  onYesClick,
  onKissYes,
  onKissSkip,
  onReplay,
}: ProposalOverlayProps) {
  const showBoard = phase === 'board' || phase === 'said-yes';
  const saidYes = phase === 'said-yes';
  const isCompact =
    typeof window !== 'undefined' ? window.innerWidth < 640 : false;
  const effectiveYesScale = isCompact
    ? Math.min(noState.yesScale, 1.95)
    : noState.yesScale;
  const noShiftPx = isCompact
    ? Math.min(noState.noCount * 10, 32)
    : Math.min(noState.noCount * 22, 92);

  return (
    <>
      {/* Zoomed-in Interactive Museum Board Card (matches video 00:15 - 00:22) */}
      {showBoard && (
        <div className="fixed inset-0 z-20 flex items-center justify-center p-3.5 sm:p-8 bg-[#141214]/45 backdrop-blur-[3px] pointer-events-auto">
          <div
            data-testid="proposal-board"
            className="w-full max-w-[600px] bg-[#f8f5ef] border-[4px] sm:border-[6px] border-[#151416] rounded-md px-5 py-7 sm:px-10 sm:py-11 text-center shadow-2xl overflow-hidden"
          >
            <CuteCatSvg happy={saidYes} sad={!saidYes && noState.sadCat} />

            {saidYes ? (
              <div className="mt-4">
                <h2 className="font-editorial text-3xl sm:text-5xl font-medium text-[#2b2023]">
                  forever starts now ❤️
                </h2>
                <p className="mt-3 text-sm font-medium text-[#8b7b7f] tracking-wide">
                  {hisName}
                </p>
              </div>
            ) : (
              <>
                <h2 className="mt-3 font-editorial text-3xl sm:text-5xl font-medium text-[#261e20] leading-tight">
                  Will you be mine? 🥺
                </h2>

                <p
                  data-testid="no-message"
                  aria-live="polite"
                  className="mt-2 min-h-[1.5rem] text-sm sm:text-base font-medium text-[#75676b]"
                >
                  {noState.noCount > 0 ? noState.message : '\u00A0'}
                </p>

                <div className="mt-5 sm:mt-6 flex items-center justify-center gap-3 sm:gap-4 min-h-[84px] sm:min-h-[96px] relative">
                  <button
                    type="button"
                    data-testid="yes-btn"
                    onClick={onYesClick}
                    style={{
                      transform: `scale(${effectiveYesScale})`,
                    }}
                    className="px-8 sm:px-10 py-2.5 sm:py-3 min-h-[44px] rounded-full bg-[#cf4568] hover:bg-[#be385b] text-white font-semibold text-base sm:text-lg shadow-md transition-transform duration-300 ease-out cursor-pointer z-10 origin-center"
                  >
                    Yes
                  </button>

                  {noState.noCount < 6 && (
                    <button
                      type="button"
                      data-testid="no-btn"
                      onClick={onNoClick}
                      style={{
                        transform: `scale(${noState.noScale})`,
                        marginLeft: `${noShiftPx}px`,
                      }}
                      className="px-7 sm:px-8 py-2.5 sm:py-3 min-h-[44px] rounded-full bg-white border border-[#dcd6ce] text-[#2b2023] font-medium text-base hover:bg-[#f2eee7] transition-all duration-300 cursor-pointer"
                    >
                      No
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Bottom Prompt: "Berlin wants to kiss you" */}
      {phase === 'kiss-prompt' && (
        <div className="fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-3.5 pointer-events-auto">
          <div
            data-testid="kiss-prompt-bar"
            className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl bg-[#3c3839]/95 border border-white/15 shadow-2xl max-w-full"
          >
            <span className="text-sm sm:text-base font-medium text-[#f7f2ea]">
              {hisName} wants to kiss you
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="kiss-no-btn"
                onClick={onKissSkip}
                className="px-4 py-2 min-h-[40px] rounded-lg bg-[#2a2728] hover:bg-[#1f1d1e] text-[#e8e2da] text-sm font-medium transition cursor-pointer"
              >
                Not now
              </button>
              <button
                type="button"
                data-testid="kiss-yes-btn"
                onClick={onKissYes}
                className="px-5 py-2 min-h-[40px] rounded-lg bg-[#f6efe4] hover:bg-white text-[#1f191b] text-sm font-semibold transition cursor-pointer"
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post-kiss / finale replay control */}
      {((phase === 'kiss' && showReplayCta) || phase === 'finale') && (
        <div className="fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-30 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 px-4 pointer-events-auto">
          <button
            type="button"
            data-testid="replay-btn"
            onClick={onReplay}
            className="px-6 py-3 min-h-[44px] rounded-full bg-[#242123]/95 hover:bg-[#181617] text-[#f6efe4] border border-white/15 font-medium text-sm sm:text-base shadow-xl transition cursor-pointer"
          >
            Walk through the gallery again
          </button>
        </div>
      )}
    </>
  );
}
