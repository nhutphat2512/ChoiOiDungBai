/**
 * PhotoModeModal.tsx
 * Allows players to capture realistic snapshots in Hoi An 3D Open World,
 * complete with photo preview, heritage watermark, and download button.
 */

import React from 'react';

interface PhotoModeModalProps {
  mode:'hoi_an'|'binh_dinh';
  isOpen: boolean;
  photoUrl: string | null;
  onClose: () => void;
  onRetake: () => void;
}

export const PhotoModeModal: React.FC<PhotoModeModalProps> = ({
  mode,
  isOpen,
  photoUrl,
  onClose,
  onRetake,
}) => {
  if (!isOpen || !photoUrl) return null;

  const handleDownload = () => {
    const link = document.createElement('a');
    link.download = `BaiChoi_${mode}_${new Date().toISOString().slice(0, 10)}.png`;
    link.href = photoUrl;
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85">
      <div className="relative w-full max-w-2xl bg-[#0c1813] border border-[#1b3829] rounded-2xl shadow-2xl overflow-hidden flex flex-col text-[#e2f0e8] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-[#183424] bg-[#0e1d16]">
          <h2 className="text-lg font-bold text-white tracking-wide">
            Ảnh kỷ niệm · {mode==='hoi_an'?'Hội An':'Bình Định'}
          </h2>
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-[#13271d] hover:bg-[#1a3528] text-neutral-300 hover:text-white flex items-center justify-center border border-[#234533] text-xs font-bold cursor-pointer"
          >
            Đóng
          </button>
        </div>

        {/* Photo Canvas Preview with Vintage Frame */}
        <div className="p-6 flex flex-col items-center bg-[#070e0b]">
          <div className="relative p-3 bg-white/95 rounded-lg shadow-2xl max-w-full flex flex-col items-center border border-neutral-300">
            <img
              src={photoUrl}
              alt="Hội An Snapshot"
              className="max-h-[42dvh] max-w-full w-auto object-contain rounded border border-neutral-200 shadow-inner"
            />
            <div className="w-full flex justify-between items-center pt-2 px-1 text-[11px] text-neutral-700 font-serif">
              <span className="font-bold tracking-wider text-amber-900">
                HỘI BÀI CHÒI · {mode==='hoi_an'?'HỘI AN':'BÌNH ĐỊNH'}
              </span>
              <span className="text-neutral-500 font-mono">
                {new Date().toLocaleDateString('vi-VN')}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-3 sm:px-6 py-3 gap-2 flex-wrap border-t border-[#183424] bg-[#0e1d16] flex items-center justify-between">
          <button
            onClick={onRetake}
            className="px-4 py-2 bg-[#142d20] hover:bg-[#1b3d2b] text-[#22c55e] border border-[#235036] rounded-xl font-medium text-xs transition cursor-pointer"
          >
            Chụp lại
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-[#1a3327] hover:bg-[#204031] text-gray-300 font-medium rounded-xl text-xs transition cursor-pointer"
            >
              Đóng
            </button>
            <button
              onClick={handleDownload}
              className="px-5 py-2 bg-[#22c55e] hover:bg-[#1ea850] text-[#071d11] font-bold rounded-xl text-xs transition shadow-lg shadow-green-950/40 cursor-pointer"
            >
              Tải ảnh về máy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
