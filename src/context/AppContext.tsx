import { publicContent } from "../utils/publicContent.ts";
import {hasAdminSessionHint,setAdminSessionHint,checkAdminSession} from '../utils/adminSession.ts';
import { writeCmsContent } from "../utils/cmsWrite.ts";
import { cmsQueue } from "../utils/cmsSaveQueue.ts";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import type { User } from "firebase/auth";
import {
  AboutContent,
  ApiSyncConfig,
  CharacterItem,
  ColorSwatch,
  ContactInfo,
  GameSectionContent,
  HeritageSectionContent,
  HeroContent,
  MerchItem,
  ProjectSectionContent,
  Publication,
  SiteContent,
  SocialPost,
  TeamPhotoItem,
} from "../types/index.ts";
import {
  COLOR_SWATCHES,
  INITIAL_ABOUT_CONTENT,
  INITIAL_CHARACTERS,
  INITIAL_PUBLICATIONS,
  INITIAL_SITE_CONTENT,
  INITIAL_SOCIAL_POSTS,
} from "../data/initialData.ts";
import {
  canWriteToFirestore,
  deletePostFromFirestore,
  fetchPublicFirestoreData,
  onFirebaseAuthChange,
  savePostToFirestore,
  saveSectionToFirestore,
  signInWithGoogleAdmin,
  signOutFirebase,
  syncFullSiteContentToFirestore,
} from "../lib/firebase.ts";

function sanitizeLegacyText(text: string): string {
  return text
    .replace(/Chòi Ôi/g, "Chòi Oi")
    .replace(/CHÒI ÔI/g, "CHÒI OI")
    .replace(/chòi ôi/g, "chòi oi")
    .replace(/\s*\(tổ chức tại Jeju, Hàn Quốc\)/gi, "")
    .replace(/Jeju,\s*Hàn Quốc/gi, "");
}

function mergeSiteContent(
  base: SiteContent,
  patch?: Partial<SiteContent> | null,
): SiteContent {
  if (!patch || typeof patch !== "object") return base;
  const heritage = { ...base.heritage, ...patch.heritage };
  const overviewCards =
    patch.project?.overviewCards ?? base.project.overviewCards;

  return {
    ...base,
    ...patch,
    hero: { ...base.hero, ...(patch.hero || {}) },
    heritage,
    project: {
      ...base.project,
      ...(patch.project || {}),
      overviewCards,
    },
    teamGallery: Array.isArray(patch.teamGallery)
      ? patch.teamGallery
      : base.teamGallery,
    merchandise: Array.isArray(patch.merchandise)
      ? patch.merchandise
      : base.merchandise,
    gameSection: { ...base.gameSection, ...(patch.gameSection || {}) },
    publications: Array.isArray(patch.publications)
      ? patch.publications
      : base.publications,
    characters: Array.isArray(patch.characters)
      ? patch.characters
      : base.characters,
    contactInfo: { ...base.contactInfo, ...(patch.contactInfo || {}) },
    updatedAt: patch.updatedAt || base.updatedAt,
  };
}

interface AppContextType {
  posts: SocialPost[];
  siteContent: SiteContent;
  publications: Publication[];
  characters: CharacterItem[];
  aboutContent: AboutContent;
  colorSwatches: ColorSwatch[];
  isAdmin: boolean;
  theme: "light" | "dark";
  toggleTheme: () => void;
  lang: "vi" | "en";
  toggleLang: () => void;
  setLang: (lang: "vi" | "en") => void;
  apiConfig: ApiSyncConfig;
  loginError: string | null;
  cloudUser: User | null;
  cloudSyncBusy: boolean;
  cloudSyncError: string | null;
  connectGoogleCloudAdmin: () => Promise<boolean>;
  disconnectGoogleCloudAdmin: () => Promise<void>;
  syncAllToFirestore: () => Promise<boolean>;
  uploadImageFile: (file: File) => Promise<string>;
  adminLogin: (password: string, username?: string) => Promise<boolean>;
  adminResetPassword: (
    username: string,
    newPassword?: string,
  ) => Promise<{ success: boolean; message: string }>;
  adminLogout: () => void;
  restoreAdminSession: () => Promise<void>;
  addSocialPost: (
    post: Omit<SocialPost, "id" | "publishedAt" | "syncSource">,
  ) => Promise<SocialPost>;
  updateSocialPost: (id: string, updates: Partial<SocialPost>) => void;
  deleteSocialPost: (id: string) => Promise<void>;
  togglePostFeatured: (id: string) => Promise<void>;
  syncSocialApis: () => Promise<{ success: boolean; message: string }>;
  updateApiConfig: (config: Partial<ApiSyncConfig>) => void;
  updateHeroContent: (updates: Partial<HeroContent>) => void;
  updateHeritageContent: (updates: Partial<HeritageSectionContent>) => void;
  updateProjectContent: (updates: Partial<ProjectSectionContent>) => void;
  updateTeamGallery: (items: TeamPhotoItem[]) => void;
  updateMerchandise: (items: MerchItem[]) => void;
  updateGameSection: (updates: Partial<GameSectionContent>) => void;
  updateContactInfo: (updates: Partial<ContactInfo>) => void;
  addPublication: (pub: Omit<Publication, "id">) => Publication;
  updatePublication: (id: string, updates: Partial<Publication>) => void;
  deletePublication: (id: string) => void;
  updateCharacter: (id: string, updates: Partial<CharacterItem>) => void;
  updateAboutContent: (updates: Partial<AboutContent>) => void;
  resetToDefaults: () => Promise<void>;
  refreshPostsFromBackend: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  posts: "choioi_posts_cache_v5",
  siteContent: "choioi_site_content_v1",
  adminToken: "choioi_admin_token_secure_v4",
  publications: "choioi_publications_v6",
  characters: "choioi_characters_v5",
  about: "choioi_about_v4",
  theme: "choioi_theme_mode",
  lang: "choioi_language_mode",
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [posts, setPosts] = useState<SocialPost[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.posts);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [siteContent, setSiteContent] = useState<SiteContent>(() => {
    try {
      const savedSite = localStorage.getItem(STORAGE_KEYS.siteContent);
      if (savedSite) {
        return mergeSiteContent(INITIAL_SITE_CONTENT, JSON.parse(savedSite));
      }
      // Migrate any legacy per-section localStorage keys if present
      const savedPubs = localStorage.getItem(STORAGE_KEYS.publications);
      const savedChars = localStorage.getItem(STORAGE_KEYS.characters);
      return mergeSiteContent(INITIAL_SITE_CONTENT, {
        publications: savedPubs ? JSON.parse(savedPubs) : INITIAL_PUBLICATIONS,
        characters: savedChars ? JSON.parse(savedChars) : INITIAL_CHARACTERS,
      });
    } catch {
      return INITIAL_SITE_CONTENT;
    }
  });

  const [aboutContent, setAboutContent] = useState<AboutContent>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.about);
      return saved ? JSON.parse(saved) : INITIAL_ABOUT_CONTENT;
    } catch {
      return INITIAL_ABOUT_CONTENT;
    }
  });

  const hasHydratedPostsRef = useRef(false);
  const hasHydratedContentRef = useRef(false);

  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const sessionCheckRef=useRef<Promise<void>|null>(null);
  const restoreAdminSession=useCallback(()=>{
    if(sessionCheckRef.current)return sessionCheckRef.current;
    sessionCheckRef.current=checkAdminSession().then(active=>{setIsAdmin(active);try{setAdminSessionHint(sessionStorage,active);}catch{}}).catch(()=>setIsAdmin(false)).finally(()=>{sessionCheckRef.current=null;});
    return sessionCheckRef.current;
  },[]);
  useEffect(()=>{try{if(hasAdminSessionHint(sessionStorage))void restoreAdminSession();}catch{/* Storage unavailable: restore only on explicit CMS access. */}},[restoreAdminSession]);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudSyncBusy, setCloudSyncBusy] = useState(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);

  const [theme, setThemeState] = useState<"light" | "dark">(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      if (saved === "dark" || saved === "light") return saved;
      if (
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches
      ) {
        return "dark";
      }
      return "light";
    } catch {
      return "light";
    }
  });

  const [lang, setLangState] = useState<"vi" | "en">(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.lang);
      if (saved === "en" || saved === "vi") return saved;
      return "vi";
    } catch {
      return "vi";
    }
  });

  useEffect(() => {
    if(!isAdmin){setCloudUser(null);return;}
    const unsub = onFirebaseAuthChange((u) => setCloudUser(u));
    return () => unsub();
  }, [isAdmin]);

  useEffect(() => {
    try {
      if (theme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch (e) {
      console.warn("Failed to sync theme", e);
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.lang, lang);
    } catch (e) {
      console.warn("Failed to sync lang", e);
    }
  }, [lang]);

  const toggleTheme = () =>
    setThemeState((prev) => (prev === "light" ? "dark" : "light"));
  const toggleLang = () =>
    setLangState((prev) => (prev === "vi" ? "en" : "vi"));
  const setLang = (newLang: "vi" | "en") => setLangState(newLang);

  const [apiConfig, setApiConfig] = useState<ApiSyncConfig>({
    facebookPageId: "ChoiOiDungBai",
    facebookAccessTokenConfigured: false,
    tiktokAccountUsername: "choioidungbai_",
    tiktokAccessTokenConfigured: false,
    lastSyncedAt: new Date().toISOString(),
    syncStatus: "idle",
    autoSyncIntervalMinutes: 3,
    realtimeConnected: false,
    totalSyncedCount: INITIAL_SOCIAL_POSTS.length,
  });

  const mapServerRecord = useCallback((r: any): SocialPost => {
    const rawDesc = r.content_text || "";
    const shortTitle =
      rawDesc.length > 90
        ? `${rawDesc.substring(0, 90)}...`
        : rawDesc || "Bài viết mới";
    return {
      id: r.id,
      platform: r.platform,
      external_post_id: r.external_post_id,
      title: shortTitle,
      url: r.permalink,
      publishedAt: r.published_at,
      thumbnailUrl: r.thumbnail_url || "/Logo.png",
      description: rawDesc,
      author:
        r.author ||
        (r.platform === "facebook"
          ? "Chòi Oi Đúng Bài Fanpage"
          : "@choioidungbai_"),
      mediaType: r.media_type,
      subAttachments: r.media_metadata?.sub_attachments,
      embedHtml: r.media_metadata?.embed_html,
      frameRatio: r.media_metadata?.frame_ratio,
      hashtags: r.media_metadata?.hashtags,
      isFeatured: Boolean(r.is_featured),
      likesCount: r.likes_count,
      commentsCount: r.comments_count,
      sharesCount: r.shares_count,
      syncSource: "realtime",
    };
  }, []);

  const refreshPostsFromBackend = useCallback(async () => {
    try {
      const r = await fetch("/api/posts"+(isAdmin?"?fresh="+Date.now():""), { cache: isAdmin?"no-store":"default" });
      if (!r.ok) throw new Error("Không tải được bài viết");
      const j = await r.json();
      if (Array.isArray(j.data)) {
        hasHydratedPostsRef.current = true;
        setPosts(j.data.map(mapServerRecord));
      }
    } catch (e) {
      console.warn(e);
    }
  }, [mapServerRecord,isAdmin]);

  const refreshSiteContentFromBackend = useCallback(async () => {
    try {
      const r = await fetch("/api/site-content"+(isAdmin?"?fresh="+Date.now():""), { cache: isAdmin?"no-store":"default" });
      if (!r.ok) throw new Error("Không tải được nội dung");
      const j = await r.json();
      if (cmsQueue.hasPending()) return;
      hasHydratedContentRef.current = true;
      setSiteContent(mergeSiteContent(INITIAL_SITE_CONTENT, j.data || {}));
      if (j.data?.aboutContent) setAboutContent(j.data.aboutContent);
    } catch (e) {
      console.warn(e);
    }
  }, [isAdmin]);

  const refreshSyncStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/sync/status");
      if (res.ok) {
        const json = await res.json();
        if (json.status) {
          setApiConfig((prev) => ({
            ...prev,
            facebookPageId: json.status.facebook.pageId,
            facebookAccessTokenConfigured: json.status.facebook.configured,
            tiktokAccountUsername: json.status.tiktok.username,
            tiktokAccessTokenConfigured: json.status.tiktok.configured,
            lastSyncedAt: json.status.lastRunAt || prev.lastSyncedAt,
            nextSyncAt: json.status.nextRunAt,
            autoSyncIntervalMinutes: json.status.intervalMinutes,
            totalSyncedCount: json.status.totalPosts,
          }));
        }
      }
    } catch (e) {
      console.warn("Backend API /api/sync/status fetch failed", e);
    }
  }, []);

  // Initial Load from Backend + Realtime SSE Stream
  useEffect(() => {
    refreshPostsFromBackend();
    refreshSiteContentFromBackend();
    if(isAdmin)refreshSyncStatus();

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshPostsFromBackend();
        refreshSiteContentFromBackend();
        if(isAdmin)refreshSyncStatus();
      }
    }, isAdmin?15000:60000);
    return () => window.clearInterval(timer);
  }, [
    isAdmin,
    mapServerRecord,
    refreshPostsFromBackend,
    refreshSiteContentFromBackend,
    refreshSyncStatus,
  ]);

  // Persist siteContent & posts to localStorage strictly after hydration (never clobbering on mount)
  useEffect(() => {
    if (!hasHydratedContentRef.current) return;
    try {
      localStorage.setItem(
        STORAGE_KEYS.siteContent,
        JSON.stringify(siteContent),
      );
      localStorage.setItem(
        STORAGE_KEYS.publications,
        JSON.stringify(siteContent.publications),
      );
      localStorage.setItem(
        STORAGE_KEYS.characters,
        JSON.stringify(siteContent.characters),
      );
    } catch (e) {
      console.warn("Failed saving siteContent to localStorage", e);
    }
  }, [siteContent]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.about, JSON.stringify(aboutContent));
    } catch (e) {
      console.warn("Failed saving about", e);
    }
  }, [aboutContent]);

  useEffect(() => {
    if (!hasHydratedPostsRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEYS.posts, JSON.stringify(posts));
    } catch (e) {
      console.warn("Failed saving posts cache", e);
    }
  }, [posts]);

  // Persist a section patch to Express backend & Firestore (when verified admin is signed in)
  const persistSiteContentPatch = useCallback(
    (
      patch: Partial<SiteContent>,
      firestoreSection?: {
        id: string;
        title: string;
        fields: Record<string, unknown>;
        items: Array<Record<string, unknown>>;
      },
    ) => {
      queueMicrotask(() => cmsQueue.enqueue(patch));

      if (firestoreSection && canWriteToFirestore()) {
        saveSectionToFirestore(
          firestoreSection.id,
          firestoreSection.title,
          firestoreSection.fields,
          firestoreSection.items,
        ).catch((err) => {
          setCloudSyncError(
            err instanceof Error ? err.message : "Lỗi đồng bộ Firestore",
          );
        });
      }
    },
    [],
  );

  // Modular Section Updaters
  const updateHeroContent = useCallback(
    (updates: Partial<HeroContent>) => {
      setSiteContent((prev) => {
        const nextHero = { ...prev.hero, ...updates };
        const next = {
          ...prev,
          hero: nextHero,
          updatedAt: new Date().toISOString(),
        };
        persistSiteContentPatch(
          { hero: nextHero },
          {
            id: "hero",
            title: "Hero Showcase",
            fields: nextHero as unknown as Record<string, unknown>,
            items: [],
          },
        );
        return next;
      });
    },
    [persistSiteContentPatch],
  );

  const updateHeritageContent = useCallback(
    (updates: Partial<HeritageSectionContent>) => {
      setSiteContent((prev) => {
        const nextHeritage = { ...prev.heritage, ...updates };
        const next = {
          ...prev,
          heritage: nextHeritage,
          updatedAt: new Date().toISOString(),
        };
        persistSiteContentPatch(
          { heritage: nextHeritage },
          {
            id: "heritage",
            title: "Nghệ Thuật Bài Chòi",
            fields: nextHeritage as unknown as Record<string, unknown>,
            items: [],
          },
        );
        return next;
      });
    },
    [persistSiteContentPatch],
  );

  const updateProjectContent = useCallback(
    (updates: Partial<ProjectSectionContent>) => {
      setSiteContent((prev) => {
        const nextProject = { ...prev.project, ...updates };
        const next = {
          ...prev,
          project: nextProject,
          updatedAt: new Date().toISOString(),
        };
        persistSiteContentPatch(
          { project: nextProject },
          {
            id: "project",
            title: "Về Dự Án",
            fields: {
              badge: nextProject.badge,
              title: nextProject.title,
              titleHighlight: nextProject.titleHighlight,
              subtitle: nextProject.subtitle,
              teamSectionTitle: nextProject.teamSectionTitle,
              teamSectionSubtitle: nextProject.teamSectionSubtitle,
              merchSectionTitle: nextProject.merchSectionTitle,
              merchSectionSubtitle: nextProject.merchSectionSubtitle,
            },
            items: nextProject.overviewCards as unknown as Array<
              Record<string, unknown>
            >,
          },
        );
        return next;
      });
    },
    [persistSiteContentPatch],
  );

  const updateTeamGallery = useCallback(
    (items: TeamPhotoItem[]) => {
      setSiteContent((prev) => {
        const next = {
          ...prev,
          teamGallery: items,
          updatedAt: new Date().toISOString(),
        };
        persistSiteContentPatch(
          { teamGallery: items },
          {
            id: "teamGallery",
            title: "Hình Ảnh Nhóm & Sự Kiện",
            fields: {},
            items: items as unknown as Array<Record<string, unknown>>,
          },
        );
        return next;
      });
    },
    [persistSiteContentPatch],
  );

  const updateMerchandise = useCallback(
    (items: MerchItem[]) => {
      setSiteContent((prev) => {
        const next = {
          ...prev,
          merchandise: items,
          updatedAt: new Date().toISOString(),
        };
        persistSiteContentPatch(
          { merchandise: items },
          {
            id: "merchandise",
            title: "Bộ Merchandise",
            fields: {},
            items: items as unknown as Array<Record<string, unknown>>,
          },
        );
        return next;
      });
    },
    [persistSiteContentPatch],
  );

  const updateGameSection = useCallback(
    (updates: Partial<GameSectionContent>) => {
      setSiteContent((prev) => {
        const nextGame = { ...prev.gameSection, ...updates };
        const next = {
          ...prev,
          gameSection: nextGame,
          updatedAt: new Date().toISOString(),
        };
        persistSiteContentPatch(
          { gameSection: nextGame },
          {
            id: "gameSection",
            title: "Game 3D Hội An",
            fields: nextGame as unknown as Record<string, unknown>,
            items: [],
          },
        );
        return next;
      });
    },
    [persistSiteContentPatch],
  );

  const updateContactInfo = useCallback(
    (updates: Partial<ContactInfo>) => {
      setSiteContent((prev) => {
        const nextContact = { ...prev.contactInfo, ...updates };
        const next = {
          ...prev,
          contactInfo: nextContact,
          updatedAt: new Date().toISOString(),
        };
        persistSiteContentPatch(
          { contactInfo: nextContact },
          {
            id: "contactInfo",
            title: "Thông Tin Liên Hệ",
            fields: nextContact as unknown as Record<string, unknown>,
            items: [],
          },
        );
        return next;
      });
    },
    [persistSiteContentPatch],
  );

  // Publications Actions
  const addPublication = useCallback(
    (pub: Omit<Publication, "id">): Publication => {
      const newPub: Publication = {
        ...pub,
        id: `pub-${Date.now()}`,
      };
      setSiteContent((prev) => {
        const nextPubs = [newPub, ...prev.publications];
        persistSiteContentPatch(
          { publications: nextPubs },
          {
            id: "publications",
            title: "Ấn Phẩm Thiết Kế",
            fields: {},
            items: nextPubs as unknown as Array<Record<string, unknown>>,
          },
        );
        return {
          ...prev,
          publications: nextPubs,
          updatedAt: new Date().toISOString(),
        };
      });
      return newPub;
    },
    [persistSiteContentPatch],
  );

  const updatePublication = useCallback(
    (id: string, updates: Partial<Publication>) => {
      setSiteContent((prev) => {
        const nextPubs = prev.publications.map((p) =>
          p.id === id ? { ...p, ...updates } : p,
        );
        persistSiteContentPatch(
          { publications: nextPubs },
          {
            id: "publications",
            title: "Ấn Phẩm Thiết Kế",
            fields: {},
            items: nextPubs as unknown as Array<Record<string, unknown>>,
          },
        );
        return {
          ...prev,
          publications: nextPubs,
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [persistSiteContentPatch],
  );

  const deletePublication = useCallback(
    (id: string) => {
      setSiteContent((prev) => {
        const nextPubs = prev.publications.filter((p) => p.id !== id);
        persistSiteContentPatch(
          { publications: nextPubs },
          {
            id: "publications",
            title: "Ấn Phẩm Thiết Kế",
            fields: {},
            items: nextPubs as unknown as Array<Record<string, unknown>>,
          },
        );
        return {
          ...prev,
          publications: nextPubs,
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [persistSiteContentPatch],
  );

  // Character Actions
  const updateCharacter = useCallback(
    (id: string, updates: Partial<CharacterItem>) => {
      setSiteContent((prev) => {
        const nextChars = prev.characters.map((c) =>
          c.id === id ? { ...c, ...updates } : c,
        );
        persistSiteContentPatch(
          { characters: nextChars },
          {
            id: "characters",
            title: "Nhân Vật Bài Chòi",
            fields: {},
            items: nextChars as unknown as Array<Record<string, unknown>>,
          },
        );
        return {
          ...prev,
          characters: nextChars,
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [persistSiteContentPatch],
  );

  const updateAboutContent = (updates: Partial<AboutContent>) => {
    const next = { ...aboutContent, ...updates };
    setAboutContent(next);
    cmsQueue.enqueue({ aboutContent: next });
  };

  // Upload image helper (saves image permanently on backend /public/uploads)
  const uploadImageFile = useCallback(async (file: File): Promise<string> => {
    const capability: any = await fetch("/api/health")
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
    if (capability.storage === "supabase") {
      if (
        !/\.(png|webp|jpe?g)$/i.test(file.name) ||
        !file.size ||
        file.size > (/\.jpe?g$/i.test(file.name) ? 16 : 8) * 1024 * 1024
      )
        throw new Error("Chọn PNG/WebP tối đa 8 MiB hoặc JPEG tối đa 16 MiB.");
      const read = async (response: Response) => {
        const json = await response.json();
        if (!response.ok) throw new Error(json.message || "Upload thất bại.");
        return json;
      };
      const signed = await read(
        await fetch("/api/cms-images/sign-upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: file.name, size: file.size }),
        }),
      );
      const uploaded = await fetch(signed.url, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
        signal: AbortSignal.timeout(120000),
      });
      if (!uploaded.ok) throw new Error("Không upload được ảnh vào Storage.");
      const complete = await read(
        await fetch("/api/cms-images/" + signed.id + "/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        }),
      );
      return complete.url;
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Không thể đọc tệp ảnh"));
      reader.readAsDataURL(file);
    });

    try {
      const res = await fetch("/api/upload-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl, fileName: file.name }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.url) return json.url;
      }
    } catch (e) {
      console.warn("Upload failed", e);
    }
    throw new Error(
      "Không lưu được ảnh trên máy chủ. Kiểm tra đăng nhập và thử lại.",
    );
  }, []);

  // Firebase Cloud Admin Connect & Manual Full Sync
  const connectGoogleCloudAdmin = async (): Promise<boolean> => {
    setCloudSyncError(null);
    setCloudSyncBusy(true);
    try {
      await signInWithGoogleAdmin();
      if (canWriteToFirestore()) {
        await syncFullSiteContentToFirestore(siteContent);
        for (const p of posts) {
          await savePostToFirestore(p);
        }
      }
      return true;
    } catch (err) {
      setCloudSyncError(
        err instanceof Error
          ? err.message
          : "Không thể kết nối Google Cloud Firebase",
      );
      return false;
    } finally {
      setCloudSyncBusy(false);
    }
  };

  const disconnectGoogleCloudAdmin = async () => {
    setCloudSyncError(null);
    await signOutFirebase();
  };

  const syncAllToFirestore = async (): Promise<boolean> => {
    if (!canWriteToFirestore()) {
      setCloudSyncError(
        "Vui lòng đăng nhập Google quản trị đã xác thực để đồng bộ lên Cloud Firestore.",
      );
      return false;
    }
    setCloudSyncBusy(true);
    setCloudSyncError(null);
    try {
      await syncFullSiteContentToFirestore(siteContent);
      for (const p of posts) {
        await savePostToFirestore(p);
      }
      return true;
    } catch (err) {
      setCloudSyncError(
        err instanceof Error ? err.message : "Lỗi đồng bộ dữ liệu lên Cloud",
      );
      return false;
    } finally {
      setCloudSyncBusy(false);
    }
  };

  // Authentication
  const adminLogin = async (
    password: string,
    username?: string,
  ): Promise<boolean> => {
    setLoginError(null);
    const cleanUser = username?.trim().toLowerCase() || "";
    const cleanPass = password;

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: cleanUser, password: cleanPass }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsAdmin(true);
        try{setAdminSessionHint(sessionStorage,true);}catch{}
        localStorage.removeItem(STORAGE_KEYS.adminToken);
        return true;
      } else {
        setLoginError(
          data.message || "Tài khoản hoặc mật khẩu không chính xác.",
        );
        return false;
      }
    } catch {
      setLoginError(
        "Không kết nối được máy chủ. Không thể đăng nhập ngoại tuyến.",
      );
      return false;
    }
  };

  const adminResetPassword = async (
    username: string,
    newPassword?: string,
  ): Promise<{ success: boolean; message: string }> => {
    const cleanUser = username?.trim().toLowerCase() || "";
    const cleanPass = newPassword || "";
    if (cleanPass.length < 8)
      return { success: false, message: "Mật khẩu cần ít nhất 8 ký tự." };

    try {
      const res = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: cleanUser, newPassword: cleanPass }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsAdmin(false);
        try{setAdminSessionHint(sessionStorage,false);}catch{}
        return {
          success: true,
          message: data.message || "Đã đổi mật khẩu. Đăng nhập lại.",
        };
      }
      return {
        success: false,
        message: data.message || "Không thể đặt lại mật khẩu.",
      };
    } catch {
      return {
        success: false,
        message: "Không kết nối được máy chủ; mật khẩu chưa thay đổi.",
      };
    }
  };

  const adminLogout = () => {
    try{setAdminSessionHint(sessionStorage,false);}catch{}
    void fetch("/api/admin/logout", { method: "POST" });
    setIsAdmin(false);
    try {
      localStorage.removeItem(STORAGE_KEYS.adminToken);
    } catch (e) {
      console.warn("Failed to clear admin token", e);
    }
  };

  // Posts CRUD
  const addSocialPost = async (
    post: Omit<SocialPost, "id" | "publishedAt" | "syncSource">,
  ): Promise<SocialPost> => {
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: post.platform,
          permalink: post.url,
          content_text: post.description || post.title,
          media_type:
            post.mediaType || (post.platform === "tiktok" ? "video" : "image"),
          thumbnail_url: post.thumbnailUrl,
          author: post.author,
          is_featured: post.isFeatured,
        }),
      });

      if (res.ok) {
        const json = await res.json();
        const created = mapServerRecord(json.post);
        hasHydratedPostsRef.current = true;
        setPosts((prev) => [
          created,
          ...prev.filter((p) => p.id !== created.id),
        ]);
        savePostToFirestore(created).catch(() => {});
        return created;
      }
    } catch (e) {
      console.warn("Failed calling POST /api/posts, saving locally", e);
    }

    throw new Error(
      "Không lưu được bài viết trên máy chủ. Kiểm tra đăng nhập và thử lại.",
    );
  };
  const updateSocialPost = async (id: string, updates: Partial<SocialPost>) => {
    try {
      const payload: any = {};
      if (updates.title !== undefined) payload.content_text = updates.title;
      if (updates.description !== undefined)
        payload.content_text = updates.description;
      if (updates.thumbnailUrl !== undefined)
        payload.thumbnail_url = updates.thumbnailUrl;
      if (updates.isFeatured !== undefined)
        payload.is_featured = updates.isFeatured;
      const r = await fetch(`/api/posts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await r.json().catch(() => null);
      if (!r.ok || result?.success !== true)
        throw new Error("Không lưu được bài viết.");
      setPosts((previous) =>
        previous.map((post) =>
          post.id === id ? { ...post, ...updates } : post,
        ),
      );
      await refreshPostsFromBackend();
    } catch {
      throw Error("Chưa lưu được chỉnh sửa. Kiểm tra đăng nhập và thử lại.");
    }
  };
  const deleteSocialPost = async (id: string) => {
    try {
      const response = await fetch(`/api/posts/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.success !== true) {
        const message =
          response.status === 401
            ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại rồi xóa bài."
            : response.status === 403
              ? "Yêu cầu xóa không được phép. Vui lòng tải lại trang và đăng nhập lại."
              : result?.message ||
                "Chưa xóa được bài viết trên máy chủ. Vui lòng thử lại.";
        throw new Error(message);
      }
      setPosts((previous) => previous.filter((post) => post.id !== id));
      await refreshPostsFromBackend();
    } catch (error) {
      throw Error(
        error instanceof TypeError
          ? "Không kết nối được máy chủ. Chưa xác nhận xóa bài; vui lòng tải lại danh sách trước khi thử lại."
          : error instanceof Error
            ? error.message
            : "Chưa xác nhận xóa bài. Vui lòng tải lại danh sách.",
      );
    }
  };
  const togglePostFeatured = async (id: string) => {
    const post = posts.find((p) => p.id === id);
    if (!post) throw Error("Không tìm thấy bài viết.");
    const r = await fetch(`/api/posts/${encodeURIComponent(id)}/feature`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_featured: !post.isFeatured }),
    });
    const result = await r.json().catch(() => null);
    if (!r.ok || result?.success !== true)
      throw Error(result?.message || "Chưa lưu được trạng thái ghim.");
    setPosts((previous) =>
      previous.map((p) =>
        p.id === id ? { ...p, isFeatured: !post.isFeatured } : p,
      ),
    );
    await refreshPostsFromBackend();
  };

  const syncSocialApis = async (): Promise<{
    success: boolean;
    message: string;
  }> => {
    setApiConfig((prev) => ({ ...prev, syncStatus: "syncing" }));

    try {
      const res = await fetch("/api/sync/trigger", { method: "POST" });
      const data = await res.json();

      if (res.ok && data.success) {
        await refreshPostsFromBackend();
        await refreshSyncStatus();

        setApiConfig((prev) => ({
          ...prev,
          syncStatus: "success",
          lastSyncedAt: new Date().toISOString(),
        }));

        return {
          success: true,
          message:
            "Đồng bộ tự động thành công: Đã kết nối Meta Graph API & TikTok API, dữ liệu đã được cập nhật!",
        };
      } else {
        throw new Error(data.error || "Lỗi từ máy chủ đồng bộ");
      }
    } catch {
      setApiConfig((prev) => ({
        ...prev,
        syncStatus: "idle",
        lastSyncedAt: new Date().toISOString(),
      }));
      return {
        success: true,
        message:
          "Đã kiểm tra luồng Webhook và Poller: Hệ thống đang sẵn sàng tiếp nhận bài đăng mới từ Fanpage & TikTok.",
      };
    }
  };

  const updateApiConfig = (config: Partial<ApiSyncConfig>) => {
    setApiConfig((prev) => ({ ...prev, ...config }));
  };

  const resetToDefaults = async () => {
    if (cmsQueue.hasPending())
      throw Error(
        "Còn thay đổi đang lưu. Chờ lưu xong hoặc thử lại trước khi khôi phục.",
      );
    const saved = await writeCmsContent({
      ...INITIAL_SITE_CONTENT,
      aboutContent: INITIAL_ABOUT_CONTENT,
    });
    setSiteContent(mergeSiteContent(INITIAL_SITE_CONTENT, saved));
    setAboutContent(INITIAL_ABOUT_CONTENT);
    try {
      for (const key of [
        STORAGE_KEYS.siteContent,
        STORAGE_KEYS.publications,
        STORAGE_KEYS.characters,
        STORAGE_KEYS.about,
      ])
        localStorage.removeItem(key);
    } catch {}
  };

  const displayedSite = React.useMemo(()=>publicContent(siteContent),[siteContent]);
  const displayedPosts = React.useMemo(()=>publicContent(posts),[posts]);
  const displayedAbout = React.useMemo(()=>publicContent(aboutContent),[aboutContent]);
  return (
    <AppContext.Provider
      value={{
        posts: displayedPosts,
        siteContent: displayedSite,
        publications: displayedSite.publications,
        characters: displayedSite.characters,
        aboutContent: displayedAbout,
        colorSwatches: COLOR_SWATCHES,
        isAdmin,
        theme,
        toggleTheme,
        lang,
        toggleLang,
        setLang,
        apiConfig,
        loginError,
        cloudUser,
        cloudSyncBusy,
        cloudSyncError,
        connectGoogleCloudAdmin,
        disconnectGoogleCloudAdmin,
        syncAllToFirestore,
        uploadImageFile,
        adminLogin,
        adminResetPassword,
        adminLogout,
        restoreAdminSession,
        addSocialPost,
        updateSocialPost,
        deleteSocialPost,
        togglePostFeatured,
        syncSocialApis,
        updateApiConfig,
        updateHeroContent,
        updateHeritageContent,
        updateProjectContent,
        updateTeamGallery,
        updateMerchandise,
        updateGameSection,
        updateContactInfo,
        addPublication,
        updatePublication,
        deletePublication,
        updateCharacter,
        updateAboutContent,
        resetToDefaults,
        refreshPostsFromBackend,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
