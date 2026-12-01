import {siteImage} from '../utils/siteImage.ts';
import React from 'react';
import { OFFICIAL_LINKS } from '../data/initialData.ts';
import { useApp } from '../context/AppContext.tsx';
import { translations } from '../data/translations.ts';

interface FooterProps {
  onOpenAdmin?: () => void;
}

export const Footer: React.FC<FooterProps> = () => {
  const { lang, siteContent } = useApp();
  const t = translations[lang];
  const contact = siteContent.contactInfo;

  return (
    <footer className="relative bg-[#0D2018]/98 dark:bg-[#07140E] text-[#FFF3CE] border-t border-[#0D7E5E]/40 overflow-hidden">
      {/* Decorative top wave trim */}
      <div className="folk-border-wave w-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Brand story & Official Logo */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 flex items-center justify-center shrink-0">
                <img
                  src={siteImage(siteContent.hero.logoImg || OFFICIAL_LINKS.logoUrl)} decoding="async"
                  alt="Chòi Oi Đúng Bài"
                  className="w-full h-full object-contain filter drop-shadow-md"
                />
              </div>
              <div>
                <h3 className="font-folk font-black text-2xl tracking-tight text-[#FFF3CE]">
                  CHÒI OI ĐÚNG BÀI
                </h3>
                <p className="text-xs text-[#F2DE00] font-semibold">
                  {t.footer.slogan}
                </p>
              </div>
            </div>

            <p className="text-sm text-[#D6C4B0] leading-relaxed max-w-md">
              {contact.tagline || t.footer.desc}
            </p>
          </div>

          {/* Official Project Contact Information & Quick Actions */}
          <div className="lg:col-span-6 space-y-4">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2 text-xs text-[#D6C4B0]">
              <div className="font-bold text-[#F3B200] uppercase tracking-wider text-[11px]">
                {lang === 'vi' ? 'Thông Tin Liên Hệ:' : 'Official Contact:'}
              </div>
              <p className="truncate">
                <strong>Fanpage:</strong>{' '}
                <a href={contact.fanpage || OFFICIAL_LINKS.facebook} target="_blank" rel="noopener noreferrer" className="text-white hover:underline">
                  {contact.fanpage || OFFICIAL_LINKS.facebook}
                </a>
              </p>
              <p className="truncate">
                <strong>TikTok:</strong>{' '}
                <a href={contact.tiktok || OFFICIAL_LINKS.tiktok} target="_blank" rel="noopener noreferrer" className="text-white hover:underline">
                  {contact.tiktok || OFFICIAL_LINKS.tiktok}
                </a>
              </p>
              <p>
                <strong>Email:</strong>{' '}
                <a href={`mailto:${contact.email || OFFICIAL_LINKS.email}`} className="text-[#00BFA5] font-semibold hover:underline">
                  {contact.email || OFFICIAL_LINKS.email}
                </a>
              </p>
              <p>
                <strong>Số điện thoại:</strong>{' '}
                <strong className="text-white">{contact.phone || OFFICIAL_LINKS.phone}</strong> ({contact.manager || OFFICIAL_LINKS.manager})
              </p>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 border-t border-white/10 flex items-center justify-center flex-wrap gap-x-5 gap-y-2 text-center text-xs text-[#A89482]">
          <a href="/quyen-rieng-tu" className="hover:underline">Quyền riêng tư</a>
          <p>© 2026 Chòi Oi Đúng Bài. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
