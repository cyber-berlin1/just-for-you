import { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';

interface IntroOverlayProps {
  visible: boolean;
  hisName: string;
  herName: string;
  onEnter: () => void;
  onPickPhoto: (url: string) => void;
}

export function IntroOverlay({
  visible,
  hisName,
  herName,
  onEnter,
  onPickPhoto,
}: IntroOverlayProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!visible) return;
    setProgress(0);
    const start = performance.now();
    const duration = 1150;
    let raf = 0;

    const step = (now: number) => {
      const pct = Math.min(100, Math.round(((now - start) / duration) * 100));
      setProgress(pct);
      if (pct < 100) {
        raf = window.requestAnimationFrame(step);
      }
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [visible]);

  const ready = progress >= 100;

  return (
    <div
      className={`fixed inset-0 z-30 flex flex-col items-center justify-center px-6 text-center transition-opacity duration-700 ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #242225 0%, #171618 65%, #111012 100%)',
      }}
      aria-hidden={!visible}
    >
      <div className="w-full max-w-md flex flex-col items-center">
        <h1 className="font-editorial text-5xl sm:text-6xl font-medium tracking-tight text-[#f7f2ea] leading-none">
          Our Museum
        </h1>

        <div className="mt-5 flex items-center gap-3 text-sm sm:text-base text-[#b9b2a9] tracking-wide">
          <span>
            From <strong className="font-semibold text-[#f3ede5]">{hisName}</strong>
          </span>
          <span className="h-3.5 w-px bg-white/25" aria-hidden="true" />
          <span>
            To <strong className="font-semibold text-[#f3ede5]">{herName}</strong>
          </span>
        </div>

        {/* Sleek collection progress bar */}
        <div className="mt-8 sm:mt-10 w-full max-w-[18rem] sm:max-w-[20rem]">
          <div className="h-[3px] w-full rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full bg-[#f5efe6] transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-[#9c958d]">
            <span>Preparing the collection</span>
            <span className="tabular-nums">{progress}%</span>
          </div>
        </div>

        <div
          className={`mt-8 sm:mt-9 flex flex-col items-center gap-3.5 sm:gap-4 transition-opacity duration-500 ${
            ready ? 'opacity-100' : 'opacity-65'
          }`}
        >
          <button
            type="button"
            onClick={onEnter}
            data-testid="enter-gallery-btn"
            className="px-8 py-3 min-h-[44px] rounded-full bg-[#f6efe4] text-[#1f191b] font-semibold text-sm sm:text-base tracking-tight hover:bg-white active:scale-[0.98] transition cursor-pointer shadow-lg"
          >
            Enter the gallery
          </button>

          <label className="inline-flex items-center gap-1.5 text-xs text-[#b9b2a9] hover:text-[#f6efe4] underline underline-offset-4 cursor-pointer py-2 min-h-[40px]">
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Preview with your photo</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onPickPhoto(URL.createObjectURL(file));
                }
              }}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
