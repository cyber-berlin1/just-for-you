interface MemoriesGalleryProps {
  visible: boolean;
  title: string;
  message: string;
  photos: string[];
  onReplay: () => void;
}

export function MemoriesGallery({
  visible,
  title,
  message,
  photos,
  onReplay,
}: MemoriesGalleryProps) {
  if (!visible) return null;

  return (
    <div
      data-testid="memories-gallery"
      className="fixed inset-0 z-30 bg-[#f6efe4] text-[#2b2023] overflow-y-auto px-6 py-12 flex flex-col items-center pointer-events-auto"
    >
      <div className="w-full max-w-2xl text-center my-auto">
        <h1 className="font-editorial text-4xl sm:text-6xl font-medium tracking-tight text-[#2b2023]">
          {title}
        </h1>
        <p className="mt-3 font-editorial text-xl sm:text-2xl text-[#524347] leading-relaxed">
          {message}
        </p>

        <div className="mt-9 flex flex-wrap justify-center gap-5">
          {photos.map((src, idx) => (
            <div
              key={`${idx}-${src.slice(0, 24)}`}
              className={`bg-white p-2.5 pb-9 shadow-lg w-[45%] max-w-[230px] transition-transform hover:scale-[1.03] ${
                idx % 2 === 0 ? '-rotate-2' : 'rotate-2'
              }`}
            >
              <img
                src={src}
                alt={`Memory ${idx + 1}`}
                className="w-full aspect-[3/4] object-cover block"
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onReplay}
          className="mt-10 text-sm font-medium text-[#5a4a4e] hover:text-[#2b2023] underline underline-offset-4 cursor-pointer py-2"
        >
          Walk through the gallery again
        </button>
      </div>
    </div>
  );
}
