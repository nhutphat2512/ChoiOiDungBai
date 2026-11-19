import React, { useEffect, useState } from 'react';

export interface LightboxItem {
  title: string;
  image: string;
  description?: string;
  categoryLabel?: string;
  dimensions?: string;
  tags?: string[];
  socialLink?: string;
}

interface LightboxModalProps {
  item: LightboxItem | null;
  onClose: () => void;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({ item, onClose }) => {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
    >
      <div
        className="relative max-w-5xl w-full max-h-[92vh] flex flex-col bg-[#241C16] text-[#FAF3E8] rounded-2xl border border-white/15 shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Control Bar (Zero icon rule) */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#1A1410]">
          <div className="flex items-center gap-2 truncate pr-4">
            {item.categoryLabel && (
              <span className="text-xs font-semibold text-[#F57200]">
                {item.categoryLabel} ·
              </span>
            )}
            <h3 className="font-folk font-bold text-base sm:text-lg text-[#FAF3E8] truncate">
              {item.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setZoomed(!zoomed)}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#FAF3E8] text-xs font-bold transition-colors cursor-pointer"
              title={zoomed ? 'Thu nhỏ vừa màn hình' : 'Xem kích thước lớn'}
            >
              {zoomed ? 'Thu nhỏ' : 'Phóng to'}
            </button>

            {item.socialLink ? (
              <a
                href={item.socialLink}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-[#F57200] hover:bg-[#D96100] text-white text-xs font-bold transition-colors"
                title="Xem trên Fanpage / TikTok"
              >
                Xem bài gốc
              </a>
            ) : (
              <a
                href={item.image}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#FAF3E8] text-xs font-bold transition-colors"
                title="Mở file gốc tab mới"
              >
                Mở ảnh
              </a>
            )}

            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-red-600/80 hover:bg-red-600 text-white text-xs font-bold transition-colors cursor-pointer"
              aria-label="Đóng hộp thoại"
            >
              Đóng
            </button>
          </div>
        </div>

        {/* Image Presentation Box */}
        <div className="relative flex-1 overflow-auto p-4 sm:p-6 flex items-center justify-center bg-[#130E0B]">
          <img
            src={item.image}
            alt={item.title}
            referrerPolicy="no-referrer"
            className={`transition-all duration-300 object-contain rounded-lg ${
              zoomed
                ? 'w-auto max-w-none max-h-none scale-125 cursor-zoom-out'
                : 'max-w-full max-h-[65vh] cursor-zoom-in shadow-xl'
            }`}
            onClick={() => setZoomed(!zoomed)}
          />
        </div>

        {/* Bottom Details Footer */}
        {(item.description || item.dimensions || item.tags || item.socialLink) && (
          <div className="px-5 py-4 border-t border-white/10 bg-[#1A1410] space-y-2">
            {item.description && (
              <p className="text-xs sm:text-sm text-[#D6C4B0] leading-relaxed">
                {item.description}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#A89482] pt-1">
              {item.dimensions && (
                <span className="font-mono">
                  Độ phân giải: <strong className="text-white">{item.dimensions}</strong>
                </span>
              )}

              {item.tags && item.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {item.tags.map(tag => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded text-[11px] bg-white/10 text-[#E5A866] font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
