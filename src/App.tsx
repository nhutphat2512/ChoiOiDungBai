import {PrivacyChoice} from './experience/PrivacyChoice.tsx';
import './experience/experience.css';
import { useDialogFocus } from "./utils/useDialogFocus.ts";
import { allowCmsNavigation } from "./utils/cmsNavigation.ts";
import "./components/views/admin-cms.css";
import { SiteOperations } from "./components/SiteOperations.tsx";
import { GameErrorBoundary } from "./components/simulator/GameErrorBoundary.tsx";
import { translateContent } from "./utils/contentEnglish";
import { siteImage } from "./utils/siteImage.ts";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Header } from "./components/Header.tsx";
import { Footer } from "./components/Footer.tsx";
import { AnimatedSection, FadeInItem } from "./components/AnimatedSection.tsx";
import { AdminView } from "./components/views/AdminView.tsx";
import { AppProvider, useApp } from "./context/AppContext.tsx";
import { translations } from "./data/translations.ts";
const BaiChoiSimulator = React.lazy(() =>
  import("./components/simulator/BaiChoiSimulator.tsx").then((module) => ({
    default: module.BaiChoiSimulator,
  })),
);
import { formatDateVietnamese } from "./utils/social.ts";

export function MainApp() {
  const { lang, isAdmin, posts, siteContent, refreshPostsFromBackend } =
    useApp();
  const t = translations[lang];

  const [loadGame, setLoadGame] = useState(false);
  const gameMount = React.useRef<HTMLDivElement>(null);
  useEffect(() => {
    if(/^\/room\/[A-Za-z0-9_-]{12}/.test(window.location.pathname)){setLoadGame(true);gameMount.current?.scrollIntoView({block:"center"});return;}
    if (typeof IntersectionObserver === "undefined") {
      setLoadGame(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setLoadGame(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    if (gameMount.current) observer.observe(gameMount.current);
    return () => observer.disconnect();
  }, []);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const adminDialogRef = React.useRef<HTMLDivElement>(null);
  const closeAdmin = async () => {
    if (await allowCmsNavigation()) {
      setShowAdminModal(false);
      refreshPostsFromBackend();
    }
  };
  useDialogFocus(showAdminModal, adminDialogRef, () => void closeAdmin());
  useEffect(() => {
    const open = () => setShowAdminModal(true);
    window.addEventListener("cms-open-admin", open);
    return () => window.removeEventListener("cms-open-admin", open);
  }, []);

  const hero =
    lang === "en" ? { ...siteContent.hero, ...t.hero } : siteContent.hero;
  const heritage =
    lang === "en"
      ? {
          ...siteContent.heritage,
          ...t.heritage,
          unescoTitle:
            "Inscribed on the Representative List of the Intangible Cultural Heritage of Humanity",
          unescoSummary:
            "UNESCO inscribed the art of Bài Chòi in Central Viet Nam in 2017.",
          rulesBadge: "Getting started",
          rulesTitle: "PLAY IN FOUR STEPS",
          rulesIntro:
            "An introductory experience. Follow local guidance when visiting a live festival.",
          rulesSteps: [
            {
              step: "1",
              title: "Take your seat",
              desc: "Start the game to receive your cards automatically.",
            },
            {
              step: "2",
              title: "Listen to the caller",
              desc: "Listen until the chant ends and the called card appears.",
            },
            {
              step: "3",
              title: "Signal a match",
              desc: "Signal when the called card matches your hand.",
            },
            {
              step: "4",
              title: "Collect three marks",
              desc: "Three different matches complete your hand. They may occur on separate turns.",
            },
          ],
        }
      : siteContent.heritage;
  const project =
    lang === "en"
      ? {
          ...siteContent.project,
          ...t.about,
          merchSectionTitle: "Project merchandise",
          merchSectionSubtitle: "Explore the project collection.",
          overviewCards: siteContent.project.overviewCards.map((card, i) => ({
            ...card,
            title:
              [
                t.about.card1Title,
                t.about.card2Title,
                t.about.card3Title,
                t.about.card4Title,
              ][i] || card.title,
            text:
              [
                t.about.card1Text,
                t.about.card2Text,
                t.about.card3Text,
                t.about.card4Text,
              ][i] || card.text,
          })),
        }
      : siteContent.project;
  const merchandise = siteContent.merchandise.map((item) =>
    lang === "en"
      ? {
          ...item,
          ...Object.fromEntries(
            [
              "name",
              "category",
              "price",
              "material",
              "description",
              "badge",
            ].map((key) => [
              key,
              item.en?.[key as keyof NonNullable<typeof item.en>] ||
                translateContent((item as any)[key] || ""),
            ]),
          ),
        }
      : item,
  );
  const gameSection =
    lang === "en"
      ? {
          badge: "Interactive 3D experience",
          title: "PLAY BÀI CHÒI",
          titleHighlight: "HỘI AN & BÌNH ĐỊNH",
          desc: "Explore the festival, take a seat, listen to the chants and signal matching cards.",
        }
      : siteContent.gameSection;
  const contactInfo = siteContent.contactInfo;

  // Monitor scroll for back-to-top button (auto-hide while 3D simulator is in viewport so HUD stays unobstructed)
  useEffect(() => {
    const handleScroll = () => {
      const simEl = document.getElementById("simulator");
      const simRect = simEl?.getBoundingClientRect();
      const isSimInView = simRect
        ? simRect.top < window.innerHeight - 80 && simRect.bottom > 80
        : false;
      setShowScrollTop(window.scrollY > 400 && !isSimInView);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollTo = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const headerOffset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition =
        elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF3CE] dark:bg-[#0A1812] text-[#0A3C2E] dark:text-[#FFF3CE] selection:bg-[#FF7E00]/30 selection:text-white transition-colors duration-300 overflow-x-hidden relative">
      {/* Seamless Background */}
      <div className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden">
        <img
          src="/assets/aistudio/1_e5ff9299.webp"
          decoding="async"
          alt="Hình nền Chòi Oi Đúng Bài"
          className="w-full h-full object-cover object-center filter brightness-[0.94] dark:brightness-[0.68] contrast-[1.05] transition-all duration-500"
        />
        <div className="absolute inset-0 bg-[#FFF3CE]/90 dark:bg-[#0A1812]/92 transition-colors duration-300" />
      </div>

      <Header onOpenAdmin={() => setShowAdminModal(true)} />

      <main className="site-content flex-1 min-w-0 w-full relative z-10">
        {/* ========================================================= */}
        {/* HERO SHOWCASE (#trang-chu)                                */}
        {/* ========================================================= */}
        <section
          id="trang-chu"
          className="relative min-h-[86vh] lg:min-h-[90vh] flex items-center justify-center py-12 sm:py-16 border-b border-[#E2CCA2]/80 dark:border-[#1E4233]/80 overflow-hidden bg-transparent"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              {/* Left Character: Anh Hiệu */}
              <motion.div
                initial={false}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.8, ease: [0.21, 0.47, 0.32, 0.98] }}
                className="hidden lg:flex lg:col-span-3 flex-col items-center justify-center text-center select-none"
              >
                <div className="relative h-80 xl:h-96 2xl:h-[420px] w-full flex items-center justify-center filter drop-shadow-[0_16px_36px_rgba(255,126,0,0.22)] dark:drop-shadow-[0_16px_36px_rgba(255,126,0,0.3)] hover:scale-105 transition-transform duration-300">
                  <img
                    src={siteImage(hero.leftCharacterImg)}
                    decoding="async"
                    alt="Anh Hiệu - {lang === 'en' ? 'Lead performer' : 'Nhân vật điều hành'} Bài Chòi"
                    className="h-full w-auto max-w-full object-contain origin-center"
                  />
                </div>
              </motion.div>

              {/* Center Content */}
              <motion.div
                initial={false}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.8, ease: [0.21, 0.47, 0.32, 0.98] }}
                className="lg:col-span-6 space-y-5 text-center flex flex-col items-center select-none"
              >
                <div className="flex flex-col items-center">
                  <img
                    src={siteImage(hero.logoImg)}
                    decoding="async"
                    alt="Logo Chòi Oi Đúng Bài"
                    className="h-32 sm:h-40 md:h-44 w-auto object-contain filter drop-shadow-md transition-transform duration-300 hover:scale-102"
                  />
                </div>

                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFFDF5]/95 dark:bg-[#10241B]/95 border border-[#E2CCA2] dark:border-[#1E4233] shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-[#FF7E00]" />
                  <span className="text-xs font-bold text-[#0D7E5E] dark:text-[#1BD4AB] tracking-wider uppercase">
                    {hero.badge}
                  </span>
                </div>

                <h1 className="font-folk font-bold text-3xl sm:text-4xl lg:text-5xl text-[#0A3C2E] dark:text-[#FFF3CE] leading-[1.3] tracking-normal break-words drop-shadow-xs">
                  {hero.titleLine1} <br className="hidden sm:inline" />
                  <span className="text-[#FF7E00] inline-block border-b-4 border-[#F2DE00] pb-0.5">
                    {hero.titleLine2}
                  </span>
                </h1>

                <p className="font-folk text-base sm:text-lg lg:text-xl text-[#0D7E5E] dark:text-[#1BD4AB] font-semibold leading-[1.4]">
                  {hero.slogan}
                </p>

                <p className="text-xs sm:text-sm text-[#284436] dark:text-[#C2D6CC] leading-relaxed max-w-xl mx-auto font-medium">
                  {hero.desc}
                </p>

                {/* Quick Jump Anchor Buttons for 3 Parts */}
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    onClick={() => scrollTo("bai-choi")}
                    className="px-4 py-2 rounded-xl bg-[#0D7E5E] hover:bg-[#096047] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                  >
                    {t.nav.heritage}
                  </button>
                  <button
                    onClick={() => scrollTo("ve-du-an")}
                    className="px-4 py-2 rounded-xl bg-[#FFFDF5] dark:bg-[#10241B] hover:border-[#FF7E00] text-[#0A3C2E] dark:text-[#FFF3CE] border border-[#E2CCA2] dark:border-[#1E4233] text-xs font-bold transition-all shadow-xs cursor-pointer"
                  >
                    {t.nav.about}
                  </button>
                  <button
                    onClick={() => scrollTo("simulator")}
                    className="px-4 py-2 rounded-xl bg-[#FF7E00] hover:bg-[#E06E00] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                  >
                    {t.nav.simulator}
                  </button>
                </div>

                {/* Mobile / Tablet Characters Row (Equal Height) */}
                <div className="flex lg:hidden items-center justify-center gap-6 sm:gap-10 pt-4">
                  <div className="flex flex-col items-center h-40 sm:h-48 w-32 sm:w-40 justify-center">
                    <img
                      src={siteImage(hero.leftCharacterImg)}
                      decoding="async"
                      alt="Anh Hiệu"
                      className="h-full w-full object-contain filter drop-shadow-lg"
                    />
                  </div>
                  <div className="flex flex-col items-center h-40 sm:h-48 w-32 sm:w-40 justify-center">
                    <img
                      src={siteImage(hero.rightCharacterImg)}
                      decoding="async"
                      alt="Chị Hiệu"
                      className="h-full w-full object-contain filter drop-shadow-lg"
                    />
                  </div>
                </div>
              </motion.div>

              {/* Right Character: Chị Hiệu (Equal Height to Anh Hiệu) */}
              <motion.div
                initial={false}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.8, ease: [0.21, 0.47, 0.32, 0.98] }}
                className="hidden lg:flex lg:col-span-3 flex-col items-center justify-center text-center select-none"
              >
                <div className="relative h-80 xl:h-96 2xl:h-[420px] w-full flex items-center justify-center filter drop-shadow-[0_16px_36px_rgba(255,126,0,0.22)] dark:drop-shadow-[0_16px_36px_rgba(255,126,0,0.3)] hover:scale-105 transition-transform duration-300">
                  <img
                    src={siteImage(hero.rightCharacterImg)}
                    decoding="async"
                    alt="Chị Hiệu - {lang === 'en' ? 'Co-performer' : 'Người đồng diễn xướng'} Bài Chòi"
                    className="h-full w-auto max-w-full object-contain origin-center"
                  />
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* PART 1: NGHỆ THUẬT BÀI CHÒI TRUNG BỘ & UNESCO (#bai-choi) */}
        {/* ========================================================= */}
        <AnimatedSection
          id="bai-choi"
          className="py-20 lg:py-28 bg-[#FFFDF5]/75 dark:bg-[#0A1812]/75 border-b border-[#E2CCA2]/80 dark:border-[#1E4233]/80"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
            {/* Header */}
            <div className="text-center max-w-4xl mx-auto">
              <div className="inline-flex justify-center mb-5">
                <span className="inline-flex items-center px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[#0D7E5E]/12 dark:bg-[#1BD4AB]/15 text-[#0D7E5E] dark:text-[#1BD4AB] border border-[#0D7E5E]/30 dark:border-[#1BD4AB]/30 shadow-2xs">
                  {heritage.badge}
                </span>
              </div>
              <h2 className="font-folk font-bold text-3xl sm:text-4xl lg:text-5xl text-[#0A3C2E] dark:text-[#FFF3CE] leading-[1.35] tracking-normal mb-4">
                {heritage.title}
              </h2>
              <p className="text-sm sm:text-base text-[#284436] dark:text-[#D1E6DC] leading-relaxed max-w-2xl mx-auto font-medium">
                {heritage.subtitle}
              </p>
            </div>

            {/* UNESCO Official Recognition Callout Card */}
            <FadeInItem delay={0.05}>
              <div className="p-6 sm:p-8 rounded-3xl bg-[#FFFDF5]/95 dark:bg-[#10241B]/95 border-2 border-[#0D7E5E]/30 dark:border-[#1BD4AB]/30 shadow-sm max-w-5xl mx-auto flex flex-col md:flex-row items-start md:items-center gap-6">
                <div className="px-5 py-4 rounded-2xl bg-[#0D7E5E] text-white text-center shrink-0 min-w-[155px] shadow-xs">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#F2DE00]">
                    {lang === "vi" ? "UNESCO ghi danh" : "UNESCO inscription"}
                  </div>
                  <div className="font-folk font-bold text-2xl sm:text-3xl mt-1">
                    {heritage.unescoYear}
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="font-folk font-bold text-xl sm:text-2xl text-[#0A3C2E] dark:text-[#FFF3CE] leading-snug">
                    {heritage.unescoTitle}
                  </h3>
                  <p className="text-sm text-[#284436] dark:text-[#D1E6DC] leading-relaxed font-medium">
                    {heritage.unescoSummary}
                  </p>
                  <a
                    className="underline"
                    href="https://ich.unesco.org/en/RL/the-art-of-bi-chi-in-central-viet-nam-01222"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {lang === "vi"
                      ? "Hồ sơ di sản UNESCO"
                      : "UNESCO heritage record"}
                  </a>
                </div>
              </div>
            </FadeInItem>

            {/* 4 Pillars of Bài Chòi */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {heritage.pillars.map((item, idx) => {
                const colors = ["#FF7E00", "#0D7E5E", "#D9A700", "#1BD4AB"];
                return (
                  <FadeInItem
                    key={item.step}
                    delay={idx * 0.08}
                    className="h-full"
                  >
                    <div className="h-full p-6 rounded-3xl bg-[#FFFDF5]/95 dark:bg-[#10241B]/95 border border-[#E2CCA2] dark:border-[#1E4233] hover:border-[#FF7E00] dark:hover:border-[#F2DE00] transition-all shadow-sm flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center font-folk font-bold text-sm text-white shadow-xs"
                          style={{
                            backgroundColor: colors[idx % colors.length],
                          }}
                        >
                          {item.step}
                        </div>
                        <h3 className="font-folk font-bold text-lg text-[#0A3C2E] dark:text-[#FFF3CE] leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#284436] dark:text-[#D1E6DC] leading-relaxed font-medium">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  </FadeInItem>
                );
              })}
            </div>

            {/* 4-Step Game Rules */}
            <div className="p-6 sm:p-10 rounded-3xl bg-[#FFFDF5]/95 dark:bg-[#10241B]/95 border border-[#E2CCA2] dark:border-[#1E4233] shadow-sm space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2CCA2]/70 dark:border-[#1E4233] pb-6">
                <div className="space-y-2 max-w-2xl">
                  <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#FF7E00]/12 text-[#FF7E00] border border-[#FF7E00]/30">
                    {heritage.rulesBadge}
                  </span>
                  <h3 className="font-folk font-bold text-2xl sm:text-3xl text-[#0A3C2E] dark:text-[#FFF3CE]">
                    {heritage.rulesTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#284436] dark:text-[#D1E6DC] font-medium">
                    {heritage.rulesIntro}
                  </p>
                </div>
                <button
                  onClick={() => scrollTo("simulator")}
                  className="px-5 py-2.5 rounded-xl bg-[#FF7E00] hover:bg-[#E06E00] text-white text-xs font-bold transition-all shadow-xs cursor-pointer shrink-0"
                >
                  Thực hành ngay trong Game 3D
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {heritage.rulesSteps.map((rule, idx) => (
                  <div
                    key={rule.step}
                    className="p-5 rounded-2xl bg-[#FFF3CE]/50 dark:bg-[#0A1812]/70 border border-[#E2CCA2] dark:border-[#1E4233] space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-lg bg-[#0D7E5E] text-white text-[11px] font-bold">
                        {rule.step}
                      </span>
                      <span className="font-mono text-xs font-bold text-[#7E6A58] dark:text-[#8EA89A]">
                        0{idx + 1}
                      </span>
                    </div>
                    <h4 className="font-folk font-bold text-base text-[#0A3C2E] dark:text-[#FFF3CE]">
                      {rule.title}
                    </h4>
                    <p className="text-xs text-[#284436] dark:text-[#D1E6DC] leading-relaxed font-medium">
                      {rule.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Anh Hiệu & Chị Hiệu Cards + Hô Thai Spotlight */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto select-none">
              <FadeInItem delay={0.08}>
                <div className="p-6 sm:p-7 rounded-3xl bg-[#FFFDF5]/95 dark:bg-[#10241B]/95 border border-[#E2CCA2] dark:border-[#1E4233] shadow-sm flex flex-col sm:flex-row items-center gap-6 h-full">
                  <div className="w-36 sm:w-44 h-56 shrink-0 flex items-center justify-center">
                    <img
                      src={siteImage(hero.leftCharacterImg)}
                      decoding="async"
                      alt="Anh Hiệu"
                      className="max-h-full max-w-full object-contain filter drop-shadow-lg hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="space-y-2 text-center sm:text-left">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF7E00]">
                      {lang === "en" ? "Lead performer" : "Nhân vật điều hành"}
                    </span>
                    <h3 className="font-folk font-bold text-2xl text-[#0A3C2E] dark:text-[#FFF3CE]">
                      {siteContent.characters[0]?.name || "Anh Hiệu"}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#284436] dark:text-[#D1E6DC] leading-relaxed font-medium">
                      {lang === "en"
                        ? siteContent.characters[0]?.storyEn ||
                          translateContent(
                            siteContent.characters[0]?.story || "",
                          )
                        : siteContent.characters[0]?.story ||
                          "Đứng tại chòi trung tâm với ống thẻ tre trên tay, Anh Hiệu thực hiện nghi thức xóc ống thẻ, rút quân bài và hô câu thai gợi ý."}
                    </p>
                  </div>
                </div>
              </FadeInItem>

              <FadeInItem delay={0.14}>
                <div className="p-6 sm:p-7 rounded-3xl bg-[#FFFDF5]/95 dark:bg-[#10241B]/95 border border-[#E2CCA2] dark:border-[#1E4233] shadow-sm flex flex-col sm:flex-row items-center gap-6 h-full">
                  <div className="w-36 sm:w-44 h-56 shrink-0 flex items-center justify-center">
                    <img
                      src={siteImage(hero.rightCharacterImg)}
                      decoding="async"
                      alt="Chị Hiệu"
                      className="max-h-full max-w-full object-contain filter drop-shadow-lg hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="space-y-2 text-center sm:text-left">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D7E5E] dark:text-[#1BD4AB]">
                      {lang === "en" ? "Co-performer" : "Người đồng diễn xướng"}
                    </span>
                    <h3 className="font-folk font-bold text-2xl text-[#0A3C2E] dark:text-[#FFF3CE]">
                      {siteContent.characters[1]?.name || "Chị Hiệu"}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#284436] dark:text-[#D1E6DC] leading-relaxed font-medium">
                      {lang === "en"
                        ? siteContent.characters[1]?.storyEn ||
                          translateContent(
                            siteContent.characters[1]?.story || "",
                          )
                        : siteContent.characters[1]?.story ||
                          "Đồng hành cùng Anh Hiệu trong trang phục truyền thống, Chị Hiệu tham gia đối đáp câu thai, giao lưu với các chòi chơi và trao cờ hiệu."}
                    </p>
                  </div>
                </div>
              </FadeInItem>
            </div>

            <div className="p-8 sm:p-10 rounded-3xl bg-[#FFFDF5]/95 dark:bg-[#10241B]/95 border border-[#E2CCA2] dark:border-[#1E4233] shadow-sm text-center space-y-4 max-w-4xl mx-auto">
              <h3 className="font-folk font-bold text-2xl sm:text-3xl text-[#0A3C2E] dark:text-[#FFF3CE] leading-snug">
                {heritage.chantTitle}
              </h3>
              <p className="text-sm sm:text-base text-[#284436] dark:text-[#D1E6DC] leading-relaxed max-w-2xl mx-auto font-medium">
                {heritage.chantDesc}
              </p>
            </div>
          </div>
        </AnimatedSection>

        {/* ========================================================= */}
        {/* PART 2: VỀ DỰ ÁN, HÌNH ẢNH NHÓM & MERCHANDISE (#ve-du-an) */}
        {/* ========================================================= */}
        <AnimatedSection
          id="ve-du-an"
          className="py-20 lg:py-28 bg-[#FFFDF5]/70 dark:bg-[#0A1812]/70 border-b border-[#E2CCA2]/80 dark:border-[#1E4233]/80"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
            {/* Project Header */}
            <div className="text-center max-w-4xl mx-auto">
              <div className="inline-flex justify-center mb-5">
                <span className="inline-flex items-center px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[#FF7E00]/12 text-[#FF7E00] border border-[#FF7E00]/30 shadow-2xs">
                  {project.badge}
                </span>
              </div>
              <h2 className="font-folk font-bold text-2xl sm:text-4xl lg:text-5xl text-[#0A3C2E] dark:text-[#FFF3CE] leading-[1.3] tracking-normal mb-4">
                <span className="block">{project.title}</span>
                <span className="text-[#FF7E00] block mt-2 text-2xl sm:text-4xl lg:text-5xl">
                  {project.titleHighlight}
                </span>
              </h2>
              <p className="font-folk text-base sm:text-lg text-[#0D7E5E] dark:text-[#1BD4AB] font-semibold leading-relaxed max-w-2xl mx-auto">
                {project.subtitle}
              </p>
            </div>

            {/* 4 Objective Project Overview Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {project.overviewCards.map((card, idx) => (
                <FadeInItem key={card.id || idx} delay={idx * 0.06}>
                  <div className="h-full p-6 sm:p-7 rounded-3xl bg-[#FFFDF5]/95 dark:bg-[#10241B]/95 border border-[#E2CCA2] dark:border-[#1E4233] space-y-3 shadow-sm">
                    <h3 className="font-folk font-bold text-xl text-[#0A3C2E] dark:text-[#FFF3CE] leading-snug">
                      {card.title}
                    </h3>
                    <p className="text-sm sm:text-base text-[#284436] dark:text-[#D1E6DC] leading-relaxed font-medium">
                      {card.text}
                    </p>
                  </div>
                </FadeInItem>
              ))}
            </div>

            {/* Merchandise Collection */}
            <div className="space-y-8 pt-4">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2CCA2]/70 dark:border-[#1E4233] pb-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0D7E5E] dark:text-[#1BD4AB]">
                    Bộ Vật Phẩm Lưu Niệm
                  </span>
                  <h3 className="font-folk font-bold text-2xl sm:text-3xl text-[#0A3C2E] dark:text-[#FFF3CE]">
                    {project.merchSectionTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#284436] dark:text-[#D1E6DC] max-w-2xl font-medium">
                    {project.merchSectionSubtitle}
                  </p>
                </div>
                {isAdmin && (
                  <button
                    onClick={() => setShowAdminModal(true)}
                    className="px-4 py-2 rounded-xl bg-[#0D7E5E] text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    Chỉnh sửa Merchandise trong CMS
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {merchandise.map((item, idx) => (
                  <FadeInItem key={item.id} delay={idx * 0.06}>
                    <article className="h-full rounded-3xl overflow-hidden bg-[#FFFDF5]/95 dark:bg-[#10241B]/95 border border-[#E2CCA2] dark:border-[#1E4233] shadow-sm flex flex-col justify-between">
                      <div>
                        <div className="aspect-[4/3] w-full bg-[#FFF3CE]/60 dark:bg-[#0A1812] p-3 flex items-center justify-center border-b border-[#E2CCA2]/60 dark:border-[#1E4233] relative">
                          <img
                            loading="lazy"
                            src={siteImage(item.image)}
                            decoding="async"
                            alt={item.name}
                            className="max-w-full max-h-full object-contain"
                          />
                          {item.badge && (
                            <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-md bg-[#FF7E00] text-white text-[10px] font-bold">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <div className="p-5 space-y-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#0D7E5E] dark:text-[#1BD4AB]">
                            {item.category}
                          </span>
                          <h4 className="font-folk font-bold text-base text-[#0A3C2E] dark:text-[#FFF3CE] leading-snug">
                            {item.name}
                          </h4>
                          <p className="text-xs text-[#284436] dark:text-[#D1E6DC] leading-relaxed font-medium">
                            {item.description}
                          </p>
                        </div>
                      </div>
                      <div className="px-5 pb-5 pt-2 border-t border-[#E2CCA2]/40 dark:border-[#1E4233]/60 text-[11px] space-y-1">
                        <div className="font-semibold text-[#5A7A6C] dark:text-[#8EA89A]">
                          {lang === "en" ? "Material" : "Chất liệu"}:{" "}
                          {item.material}
                        </div>
                        <div className="font-bold text-[#FF7E00]">
                          {item.price}
                        </div>
                      </div>
                    </article>
                  </FadeInItem>
                ))}
              </div>
            </div>

            {/* Unified Official Channels & Synced Posts inside Về Dự Án (#ket-noi) */}
            <div
              id="ket-noi"
              className="pt-10 border-t border-[#E2CCA2]/80 dark:border-[#1E4233]/80 space-y-10"
            >
              <div className="text-center max-w-3xl mx-auto">
                <div className="inline-flex justify-center mb-4">
                  <span className="inline-flex items-center px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[#FF7E00]/12 text-[#FF7E00] border border-[#FF7E00]/30 shadow-2xs">
                    {t.channels.badge}
                  </span>
                </div>
                <h3 className="font-folk font-bold text-2xl sm:text-3xl text-[#0A3C2E] dark:text-[#FFF3CE] leading-[1.4] tracking-normal mb-3">
                  {t.channels.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#284436] dark:text-[#D1E6DC] max-w-xl mx-auto font-medium">
                  {t.channels.desc}
                </p>
              </div>

              {/* Channel Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-4xl mx-auto">
                <FadeInItem delay={0.08}>
                  <div className="p-6 rounded-2xl bg-[#FFFDF5]/95 dark:bg-[#10241B]/95 border border-[#E2CCA2] dark:border-[#1E4233] hover:border-[#1877F2]/60 transition-all shadow-sm flex flex-col justify-between space-y-4 h-full">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-[#1877F2] text-white flex items-center justify-center shadow-xs shrink-0">
                            <svg
                              className="w-5 h-5 fill-current"
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                            >
                              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                            </svg>
                          </div>
                          <div>
                            <h4 className="font-folk font-bold text-base text-[#0A3C2E] dark:text-[#FFF3CE] leading-snug">
                              Facebook Fanpage
                            </h4>
                            <span className="text-xs text-[#5A7A6C] dark:text-[#8EA89A] font-medium">
                              @ChoiOiDungBai
                            </span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#1877F2]/10 text-[#1877F2]">
                          {t.channels.officialBadge}
                        </span>
                      </div>

                      <p className="text-xs text-[#284436] dark:text-[#D1E6DC] leading-relaxed font-medium">
                        {t.channels.fbDesc}
                      </p>
                    </div>

                    <a
                      href={contactInfo.fanpage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#1567d3] text-white text-xs font-bold text-center transition-all cursor-pointer block shadow-xs"
                    >
                      Facebook Fanpage
                    </a>
                  </div>
                </FadeInItem>

                <FadeInItem delay={0.14}>
                  <div className="p-6 rounded-2xl bg-[#FFFDF5]/95 dark:bg-[#10241B]/95 border border-[#E2CCA2] dark:border-[#1E4233] hover:border-[#FF7E00] dark:hover:border-[#F2DE00] transition-all shadow-sm flex flex-col justify-between space-y-4 h-full">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-black text-white flex items-center justify-center shadow-xs shrink-0">
                            <svg
                              className="w-5 h-5 fill-current"
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                            >
                              <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.47 6.27 6.27 0 0 0 1.96-4.52V8.92a8.28 8.28 0 0 0 4.84 1.56V7.03a4.84 4.84 0 0 1-1.03-.34z" />
                            </svg>
                          </div>
                          <div>
                            <h4 className="font-folk font-bold text-base text-[#0A3C2E] dark:text-[#FFF3CE] leading-snug">
                              Kênh TikTok
                            </h4>
                            <span className="text-xs text-[#5A7A6C] dark:text-[#8EA89A] font-medium">
                              @choioidungbai_
                            </span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-black/10 dark:bg-white/10 text-stone-800 dark:text-stone-200">
                          {t.channels.officialBadge}
                        </span>
                      </div>

                      <p className="text-xs text-[#284436] dark:text-[#D1E6DC] leading-relaxed font-medium">
                        {t.channels.ttDesc}
                      </p>
                    </div>

                    <a
                      href={contactInfo.tiktok}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 rounded-xl bg-black hover:bg-stone-800 text-white text-xs font-bold text-center transition-all cursor-pointer block shadow-xs"
                    >
                      TikTok @choioidungbai_
                    </a>
                  </div>
                </FadeInItem>
              </div>

              {/* Persisted Synced Social Posts with Full Uncropped Thumbnails */}
              {posts.length > 0 && (
                <div className="pt-2 space-y-5">
                  <div className="flex items-center justify-between border-b border-[#E2CCA2] dark:border-[#1E4233] pb-2">
                    <h4 className="font-folk font-bold text-base sm:text-lg text-[#0A3C2E] dark:text-[#FFF3CE]">
                      {t.channels.recentPostsTitle} ({posts.length})
                    </h4>
                    <span className="text-[11px] font-mono text-[#0D7E5E] dark:text-[#1BD4AB] font-bold">
                      {lang === "en"
                        ? "Published by the project team"
                        : "Nội dung do dự án công bố"}
                    </span>
                  </div>

                  <div className="social-feed grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {[...posts]
                      .sort(
                        (a, b) =>
                          Number(b.isFeatured) - Number(a.isFeatured) ||
                          Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
                      )
                      .map((post) => {
                        const isTikTok = post.platform === "tiktok";
                        return (
                          <a
                            key={post.id}
                            href={post.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-2xl overflow-hidden bg-[#FFFDF5]/95 dark:bg-[#10241B]/95 border border-[#E2CCA2] dark:border-[#1E4233] hover:border-[#FF7E00] dark:hover:border-[#F2DE00] shadow-sm transition-all flex flex-col justify-between group"
                          >
                            <div>
                              <div
                                className={`relative w-full ${
                                  post.frameRatio === "9:16"
                                    ? "aspect-[9/16]"
                                    : post.frameRatio === "1:1"
                                      ? "aspect-square"
                                      : "aspect-video"
                                } bg-stone-950 flex items-center justify-center overflow-hidden border-b border-[#E2CCA2]/50 dark:border-[#1E4233]`}
                              >
                                <img
                                  loading="lazy"
                                  src={siteImage(post.thumbnailUrl)}
                                  decoding="async"
                                  alt=""
                                  aria-hidden="true"
                                  referrerPolicy="no-referrer"
                                  className="absolute inset-0 w-full h-full object-cover blur-md opacity-35 scale-110"
                                />
                                <img
                                  loading="lazy"
                                  src={siteImage(post.thumbnailUrl)}
                                  decoding="async"
                                  alt={post.title}
                                  referrerPolicy="no-referrer"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    if (
                                      !target.src.includes(
                                        "/api/proxy-image",
                                      ) &&
                                      (post.thumbnailUrl.startsWith(
                                        "http://",
                                      ) ||
                                        post.thumbnailUrl.startsWith(
                                          "https://",
                                        ))
                                    ) {
                                      target.src = `/api/proxy-image?url=${encodeURIComponent(
                                        post.thumbnailUrl,
                                      )}`;
                                    }
                                  }}
                                  className="relative z-1 max-w-full max-h-full object-contain"
                                />
                                <span
                                  className={`absolute top-2.5 left-2.5 z-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase text-white ${
                                    isTikTok ? "bg-black/90" : "bg-[#1877F2]"
                                  }`}
                                >
                                  {post.platform}
                                </span>
                                {post.isFeatured && (
                                  <span className="absolute top-2.5 right-2.5 z-2 px-2 py-0.5 rounded text-[10px] font-bold bg-[#FF7E00] text-white">
                                    Nổi bật
                                  </span>
                                )}
                              </div>

                              <div className="p-4 space-y-2">
                                <p className="text-xs sm:text-sm font-semibold text-[#0A3C2E] dark:text-[#FFF3CE] group-hover:text-[#FF7E00] line-clamp-3 leading-snug">
                                  {post.description || post.title}
                                </p>
                              </div>
                            </div>

                            <div className="px-4 pb-4 pt-2 border-t border-[#E2CCA2]/40 dark:border-[#1E4233]/60 flex items-center justify-between text-[11px]">
                              <span className="text-[#5A7A6C] dark:text-[#8EA89A] truncate max-w-[60%]">
                                {post.author} ·{" "}
                                {formatDateVietnamese(post.publishedAt)}
                              </span>
                              <span className="text-[#FF7E00] font-bold shrink-0">
                                Xem chi tiết
                              </span>
                            </div>
                          </a>
                        );
                      })}
                  </div>
                </div>
              )}

              <div className="pt-2 text-center">
                <button
                  onClick={() => setShowAdminModal(true)}
                  className="text-xs text-[#5A7A6C] dark:text-[#8EA89A] hover:text-[#0D7E5E] dark:hover:text-[#1BD4AB] transition-colors cursor-pointer font-medium"
                >
                  {t.channels.adminPortalLink}
                </button>
              </div>
            </div>
          </div>
        </AnimatedSection>

        {/* ========================================================= */}
        {/* PART 3: GAME 3D HOI AN OPEN WORLD (#simulator)            */}
        {/* ========================================================= */}
        <section
          id="simulator"
          className="py-16 sm:py-24 bg-[#0A1812] dark:bg-[#06100B] text-white border-b border-[#0D7E5E]/40 relative"
          style={{ transform: "none" }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 relative z-10">
            <div className="text-center max-w-4xl mx-auto space-y-4">
              <div className="inline-flex justify-center">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[#FF7E00]/20 text-[#FF7E00] border border-[#FF7E00]/40 shadow-xs">
                  {gameSection.badge}
                </span>
              </div>
              <h2 className="font-folk font-bold text-3xl sm:text-4xl lg:text-5xl text-white leading-[1.3] tracking-normal">
                {gameSection.title} <br />
                <span className="text-[#F2DE00]">
                  {gameSection.titleHighlight}
                </span>
              </h2>
              <p className="text-sm sm:text-base text-stone-300 leading-relaxed max-w-3xl mx-auto font-normal">
                {gameSection.desc}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 text-xs text-stone-300">
                <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10">
                  {lang === "en"
                    ? "Move with WASD / Arrow keys"
                    : "Di chuyển WASD / Phím mũi tên"}
                </span>
                <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10">
                  {lang === "en" ? "Hold Shift to run" : "Giữ Shift chạy nhanh"}
                </span>
                <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10">
                  {lang === "en"
                    ? "[E] Interact & play"
                    : "[E] Tương tác & Chơi Bài Chòi"}
                </span>
                <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10">
                  {lang === "en" ? "[F] Sit / stand" : "[F] Ngồi / đứng dậy"}
                </span>
                <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10">
                  {lang === "en" ? "[Q] Wave" : "[Q] Vẫy tay chào"}
                </span>
                <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10">
                  {lang === "en"
                    ? "[C] Switch first/third person"
                    : "[C] Đổi góc nhìn 1st/3rd"}
                </span>
              </div>
            </div>

            <div className="w-full relative">
              <div ref={gameMount} className="min-h-[400px]">
                {loadGame && (
                  <GameErrorBoundary lang={lang}>
                    <React.Suspense
                      fallback={
                        <div className="p-8 text-center">
                          {lang === "en"
                            ? "Loading the 3D festival…"
                            : "Đang tải không gian 3D…"}
                        </div>
                      }
                    >
                      <BaiChoiSimulator />
                    </React.Suspense>
                  </GameErrorBoundary>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Back to Top */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={scrollToTop}
            className="fixed bottom-6 right-6 z-40 px-4 py-2.5 rounded-full bg-[#0D7E5E] hover:bg-[#096047] text-white text-xs font-bold shadow-lg transition-all cursor-pointer flex items-center border border-white/20"
            aria-label={t.footer.scrollTop}
          >
            <span>{t.footer.scrollTop}</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Admin CMS Modal */}
      {showAdminModal && (
        <div
          ref={adminDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Quản trị nội dung"
          className="cms-modal-overlay fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 sm:p-4 overflow-hidden"
        >
          <div
            className={`relative w-full ${
              isAdmin ? "cms-modal-dialog" : "max-w-md max-h-[92dvh]"
            } bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] rounded-3xl overflow-hidden shadow-2xl flex flex-col transition-all duration-300`}
          >
            <div className="px-5 py-3 bg-[#0A1812] text-white flex items-center justify-between border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
                <span className="font-folk font-bold text-xs sm:text-sm truncate">
                  {isAdmin
                    ? "Hệ Thống Quản Trị CMS · CHÒI OI ĐÚNG BÀI"
                    : t.admin.modalHeader}
                </span>
              </div>
              <button
                onClick={() => {
                  void closeAdmin();
                }}
                className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer transition-colors shrink-0"
              >
                {t.admin.closeBtn}
              </button>
            </div>
            <div
              className={`cms-modal-content flex-1 ${
                isAdmin
                  ? "overflow-hidden flex flex-col"
                  : "overflow-y-auto p-4 sm:p-6"
              } bg-[#FFFDF5]/50 dark:bg-[#0A1812]/60`}
            >
              <AdminView onCloseModal={() => void closeAdmin()} />
            </div>
          </div>
        </div>
      )}

      <PrivacyChoice/>
      <Footer onOpenAdmin={() => setShowAdminModal(true)} />
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <SiteOperations adminAccess={<AdminView />}>
        <MainApp />
      </SiteOperations>
    </AppProvider>
  );
}

export default App;
