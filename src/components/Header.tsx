import {siteImage} from '../utils/siteImage.ts';
import React, { useState, useEffect } from 'react';
import { OFFICIAL_LINKS } from '../data/initialData.ts';
import { useApp } from '../context/AppContext.tsx';
import { translations } from '../data/translations.ts';

export type NavTab = 
  | 'home' 
  | 'about' 
  | 'identity' 
  | 'characters' 
  | 'publications' 
  | 'social' 
  | 'admin';

interface HeaderProps {
  onOpenAdmin?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenAdmin }) => {
  const { theme, toggleTheme, lang, toggleLang, setLang, siteContent } = useApp();
  const t = translations[lang];

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('trang-chu');
  const [isScrolled, setIsScrolled] = useState(false);

  // Smooth scroll to target element
  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      const headerOffset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth',
      });
    }
  };

  // Scrollspy to detect active section
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);

      const sections = ['trang-chu', 'bai-choi', 've-du-an', 'simulator'];
      const scrollPosition = window.scrollY + 120;

      for (const sectionId of sections) {
        const el = document.getElementById(sectionId);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(sectionId);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const headerLabels = lang === 'vi'
    ? { heritage: 'Nghệ Thuật Bài Chòi', about: 'Về Dự Án', simulator: 'Chơi Bài Chòi', login: 'Đăng Nhập' }
    : t.nav;
  const navLinks = [
    { id: 'bai-choi', label: headerLabels.heritage },
    { id: 've-du-an', label: headerLabels.about },
    { id: 'simulator', label: headerLabels.simulator },
  ];

  return (
    <header
      className={`sticky top-2 sm:top-3 z-40 mx-auto w-[95%] lg:w-fit max-w-[96vw] rounded-2xl lg:rounded-full transition-all duration-300 border shadow-xl ${
        isScrolled
          ? 'bg-[#FFFDF5]/96 dark:bg-[#08150F]/96 border-[#E2CCA2] dark:border-[#1E4233] shadow-2xl py-1 sm:py-1.5'
          : 'bg-[#FFF3CE]/95 dark:bg-[#0A1812]/96 border-[#E2CCA2]/80 dark:border-[#1E4233]/80 shadow-lg py-1.5 sm:py-2'
      }`}
    >
      <div className="px-3 sm:px-4 lg:px-5">
        <div className="flex items-center justify-between gap-2 sm:gap-3 lg:gap-4 h-12 sm:h-13">
          {/* Official Brand Logo */}
          <button
            onClick={() => scrollTo('trang-chu')}
            className="flex items-center text-left group cursor-pointer focus:outline-hidden min-w-0 flex-shrink-0 py-0.5"
            title="Chòi Oi Đúng Bài - Trang Chủ"
          >
            <div className="relative h-9 sm:h-11 w-auto flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300">
              <img
                src={siteImage(siteContent.hero.logoImg || OFFICIAL_LINKS.logoUrl)} decoding="async"
                alt="Logo Chòi Oi Đúng Bài"
                referrerPolicy="no-referrer"
                className="h-full w-auto max-h-full object-contain filter drop-shadow-sm"
              />
            </div>
          </button>

          {/* Smooth Section Links */}
          <nav className="hidden lg:flex items-center gap-2 xl:gap-4 text-xs xl:text-[13px] font-bold text-[#0A3C2E] dark:text-[#FFF3CE] shrink-0">
            {navLinks.map(link => {
              const isActive = activeSection === link.id;
              return (
                <button
                  key={link.id}
                  onClick={() => scrollTo(link.id)}
                  className={`relative px-2 py-1 transition-all duration-200 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'text-[#FF7E00] font-black'
                      : 'hover:text-[#FF7E00] dark:hover:text-[#F2DE00] text-[#0A3C2E] dark:text-[#FFF3CE]'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF7E00] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Desktop Controls */}
          <div className="hidden lg:flex items-center gap-1.5 shrink-0">
            {/* Theme Toggle (Light / Dark) */}
            <button
              onClick={toggleTheme}
              className="px-2.5 py-1 xl:px-3 xl:py-1.5 text-xs font-bold rounded-xl border border-[#E2CCA2] dark:border-[#1E4233] bg-[#FFFDF5] dark:bg-[#132B21] text-[#0A3C2E] dark:text-[#FFF3CE] hover:border-[#FF7E00] transition-all cursor-pointer shadow-2xs whitespace-nowrap"
              title={t.theme.toggleTooltip}
              aria-label={t.theme.toggleTooltip}
            >
              {theme === 'dark' ? t.theme.dark : t.theme.light}
            </button>

            {/* Language Toggle (VI / EN) */}
            <div
              className="flex items-center rounded-xl border border-[#E2CCA2] dark:border-[#1E4233] bg-[#FFFDF5] dark:bg-[#132B21] p-0.5 text-xs font-bold"
              title={t.lang.toggleTooltip}
            >
              <button
                onClick={() => setLang('vi')}
                className={`px-1.5 py-0.5 xl:px-2 xl:py-1 rounded-lg transition-all cursor-pointer ${
                  lang === 'vi'
                    ? 'bg-[#FF7E00] text-white shadow-xs'
                    : 'text-[#5A7A6C] dark:text-[#8EA89A] hover:text-[#0A3C2E] dark:hover:text-white'
                }`}
              >
                VI
              </button>
              <button
                onClick={() => setLang('en')}
                className={`px-1.5 py-0.5 xl:px-2 xl:py-1 rounded-lg transition-all cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[#FF7E00] text-white shadow-xs'
                    : 'text-[#5A7A6C] dark:text-[#8EA89A] hover:text-[#0A3C2E] dark:hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            {/* Prominent Login Button */}
            <button
              onClick={onOpenAdmin}
              className="px-2.5 py-1 xl:px-3 xl:py-1.5 text-xs font-bold text-[#0D7E5E] dark:text-[#1BD4AB] bg-[#0D7E5E]/12 dark:bg-[#1BD4AB]/15 hover:bg-[#0D7E5E] dark:hover:bg-[#1BD4AB] hover:text-white dark:hover:text-[#0C1A14] rounded-xl transition-all cursor-pointer whitespace-nowrap border border-[#0D7E5E]/25 dark:border-[#1BD4AB]/30 shadow-2xs"
              title={headerLabels.login}
            >
              {headerLabels.login}
            </button>
          </div>

          {/* Mobile & Tablet Controls Bar */}
          <div className="flex lg:hidden items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={toggleTheme}
              className="px-2 h-8 sm:h-9 rounded-xl border border-[#E2CCA2] dark:border-[#1E4233] bg-[#FFFDF5] dark:bg-[#132B21] text-[11px] font-bold text-[#0A3C2E] dark:text-[#FFF3CE] cursor-pointer flex items-center justify-center shadow-2xs shrink-0 hover:border-[#FF7E00] transition-colors active:scale-95"
              title={t.theme.toggleTooltip}
              aria-label={t.theme.toggleTooltip}
            >
              {theme === 'dark' ? t.theme.dark : t.theme.light}
            </button>

            <button
              onClick={toggleLang}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border border-[#E2CCA2] dark:border-[#1E4233] bg-[#FFFDF5] dark:bg-[#132B21] text-[11px] sm:text-xs font-bold text-[#FF7E00] cursor-pointer shadow-2xs flex items-center justify-center shrink-0 hover:border-[#FF7E00] transition-colors active:scale-95"
              title={t.lang.toggleTooltip}
              aria-label={t.lang.toggleTooltip}
            >
              {lang.toUpperCase()}
            </button>

            <button
              onClick={onOpenAdmin}
              className="px-2.5 h-8 sm:h-9 rounded-xl border border-[#0D7E5E]/25 dark:border-[#1BD4AB]/30 bg-[#0D7E5E]/12 dark:bg-[#1BD4AB]/15 text-[#0D7E5E] dark:text-[#1BD4AB] hover:bg-[#0D7E5E] dark:hover:bg-[#1BD4AB] hover:text-white dark:hover:text-[#0C1A14] cursor-pointer transition-colors shadow-2xs flex items-center justify-center shrink-0 active:scale-95 text-[11px] font-bold"
              title={headerLabels.login}
              aria-label={headerLabels.login}
            >
              {headerLabels.login}
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="px-2.5 h-8 sm:h-9 rounded-xl border border-[#E2CCA2] dark:border-[#1E4233] text-[#0A3C2E] dark:text-[#FFF3CE] bg-[#FFFDF5] dark:bg-[#132B21] hover:bg-[#F5E8C7] dark:hover:bg-[#1B382B] transition-colors cursor-pointer shadow-2xs flex items-center justify-center shrink-0 active:scale-95 text-[11px] font-bold"
              aria-expanded={mobileMenuOpen} aria-label="Menu"
            >
              {mobileMenuOpen ? t.nav.close : t.nav.menu}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain mt-2 border-t border-[#E2CCA2] dark:border-[#1E4233] bg-[#FFFDF5]/98 dark:bg-[#0A1812]/98 rounded-b-2xl px-4 pt-3 pb-5 space-y-3 shadow-xl animate-in fade-in slide-in-from-top-2 duration-200">
          {navLinks.map(link => (
            <button
              key={link.id}
              onClick={() => scrollTo(link.id)}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center justify-between cursor-pointer ${
                activeSection === link.id
                  ? 'bg-[#FF7E00]/15 text-[#FF7E00] font-bold'
                  : 'text-[#0A3C2E] dark:text-[#E2EFE8] hover:bg-[#FFF3CE] dark:hover:bg-[#132B21]'
              }`}
            >
              <span>{link.label}</span>
              {activeSection === link.id && (
                <span className="text-xs font-mono font-bold text-[#FF7E00]">[{t.nav.viewing}]</span>
              )}
            </button>
          ))}

          {/* Theme & Language row in mobile menu */}
          <div className="pt-2 flex items-center justify-between gap-3 border-t border-[#E2CCA2] dark:border-[#1E4233]">
            <button
              onClick={toggleTheme}
              className="flex-1 py-2 rounded-xl text-xs font-bold border border-[#E2CCA2] dark:border-[#1E4233] bg-[#FFFDF5] dark:bg-[#132B21] text-[#0A3C2E] dark:text-[#FFF3CE] flex items-center justify-center cursor-pointer hover:border-[#FF7E00] transition-colors"
            >
              {theme === 'dark' ? 'Chế độ Tối' : 'Chế độ Sáng'}
            </button>
            <button
              onClick={toggleLang}
              className="flex-1 py-2 rounded-xl text-xs font-bold border border-[#E2CCA2] dark:border-[#1E4233] bg-[#FFFDF5] dark:bg-[#132B21] text-[#FF7E00] flex items-center justify-center cursor-pointer hover:border-[#FF7E00] transition-colors"
            >
              {lang === 'vi' ? 'Tiếng Việt (VI)' : 'English (EN)'}
            </button>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin?.();
              }}
              className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#0D7E5E] hover:bg-[#0A644A] text-white text-center cursor-pointer shadow-xs"
            >
              {headerLabels.login}
            </button>
            <a
              href={siteContent.contactInfo.fanpage || OFFICIAL_LINKS.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold bg-[#1877F2]/10 text-[#1877F2] hover:bg-[#1877F2]/20 transition-colors"
            >
              <span>Facebook Fanpage</span>
              <span>Mở liên kết</span>
            </a>
            <a
              href={siteContent.contactInfo.tiktok || OFFICIAL_LINKS.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold bg-black/5 dark:bg-white/10 text-[#111] dark:text-[#FAF3E8] hover:bg-black/10 transition-colors"
            >
              <span>TikTok @choioidungbai_</span>
              <span>Mở liên kết</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
