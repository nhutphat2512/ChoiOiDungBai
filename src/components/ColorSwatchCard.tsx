import React, { useState } from 'react';
import { ColorSwatch } from '../types/index.ts';

interface ColorSwatchCardProps {
  swatch: ColorSwatch;
}

export const ColorSwatchCard: React.FC<ColorSwatchCardProps> = ({ swatch }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(swatch.hex);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="group relative rounded-2xl border border-[#E9D9C3] bg-white overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col">
      {/* Color Surface */}
      <div
        className="h-32 sm:h-36 w-full flex items-end justify-between p-4 relative"
        style={{ backgroundColor: swatch.hex }}
      >
        <div className="absolute top-3 left-3 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-black/30 text-white backdrop-blur-xs">
          {swatch.subname}
        </div>

        <button
          onClick={handleCopy}
          className="ml-auto inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.94)',
            color: '#241C16',
          }}
          title="Sao chép mã màu HEX"
        >
          {copied ? (
            <span className="text-emerald-700 font-bold">[ Đã chép! ]</span>
          ) : (
            <span className="font-mono">[ Chép {swatch.hex} ]</span>
          )}
        </button>
      </div>

      {/* Info Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
        <div>
          <h4 className="font-folk font-bold text-lg text-[#241C16]">
            {swatch.name}
          </h4>
          <p className="text-xs text-[#7E6A58] mt-1 leading-relaxed">
            {swatch.meaning}
          </p>
        </div>

        <div className="pt-2 border-t border-[#F1E4D4]">
          <span className="text-[11px] font-semibold text-[#F57200] uppercase tracking-wider block mb-1">
            Ứng dụng:
          </span>
          <p className="text-xs text-[#5C4A3C] leading-snug">
            {swatch.application}
          </p>
        </div>
      </div>
    </div>
  );
};
