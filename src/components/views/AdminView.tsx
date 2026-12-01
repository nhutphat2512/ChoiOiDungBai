import {MultiplayerAccessPanel} from "./MultiplayerAccessPanel.tsx";
import {WebsiteUpdatesPanel} from './WebsiteUpdatesPanel.tsx';
import { SubtitlesPanel } from "./SubtitlesPanel.tsx";
import { ExperienceAnalytics } from "./ExperienceAnalytics.tsx";
import { AccessManagement } from "./AccessManagement.tsx";
import { useAdminAccess } from "../../utils/useAdminAccess.ts";
import type { AdminModule } from "../../utils/permissions.ts";
import { AdminShell } from "./AdminShell.tsx";
import { useConfirmation } from "./ConfirmDialog.tsx";
import { SiteOperations } from "../SiteOperations.tsx";
import { translateContent } from "../../utils/contentEnglish";
import { CmsSaveStatus } from "./CmsSaveStatus.tsx";
import React, { useState, useEffect, useRef } from "react";
import { useApp } from "../../context/AppContext.tsx";
import { OFFICIAL_LINKS } from "../../data/initialData.ts";
import { translations } from "../../data/translations.ts";
import { formatDateVietnamese } from "../../utils/social.ts";
import { MerchItem, TeamPhotoItem } from "../../types/index.ts";

import { GameResourcesPanel } from "./GameResourcesPanel.tsx";

interface AdminViewProps {
  onCloseModal?: () => void;
}

type AdminTab =
  | "mp-access"
  | "updates"
  | "subtitles"
  | "analytics"
  | "users"
  | "audit"
  | "overview"
  | "hero-cms"
  | "heritage-cms"
  | "project-cms"
  | "gallery-cms"
  | "merch-cms"
  | "game-resources"
  | "game-cms"
  | "pubs"
  | "characters"
  | "quick-add"
  | "posts"
  | "profile"
  | "security"
  | "operations"
  | "system";

export const AdminView: React.FC<AdminViewProps> = () => {
  const {
    isAdmin,
    lang,
    loginError,
    adminLogin,
    adminResetPassword,
    adminLogout,
    restoreAdminSession,
    posts,
    deleteSocialPost,
    updateSocialPost,
    togglePostFeatured,
    siteContent,
    updateHeroContent,
    updateHeritageContent,
    updateProjectContent,
    updateTeamGallery,
    updateMerchandise,
    updateGameSection,
    updateContactInfo,
    publications,
    addPublication,
    deletePublication,
    characters,
    updateCharacter,
    uploadImageFile,
    cloudUser,
    cloudSyncBusy,
    cloudSyncError,
    connectGoogleCloudAdmin,
    disconnectGoogleCloudAdmin,
    syncAllToFirestore,
    resetToDefaults,
    refreshPostsFromBackend,
  } = useApp();

  const access = useAdminAccess(isAdmin);
  const tabModule: Record<string, AdminModule> = {
    subtitles: "resources",
    "mp-access":"operations",
    analytics: "backup",
    users: "users",
    audit: "audit",
    security: "security",
    system: "backup",
    operations: "operations",
    "game-resources": "resources",
    posts: "social",
    "quick-add": "social",
    "gallery-cms": "media",
    "merch-cms": "media",
    pubs: "media",
    characters: "media",
  };
  const visibleTab = (id: string) =>
    id === "mp-access" ? !!access.identity && ["admin","super_admin"].includes(access.identity.role) && access.can("operations","edit") : id === "quick-add"
      ? access.can("social", "create")
      : id === "overview" ||
        access.can(
          tabModule[id] || "content",
          id === "users" ? "manage" : "view",
        );
  const t = translations[lang];

  useEffect(() => {
    void restoreAdminSession();
  }, [restoreAdminSession]);
  const { confirm, dialog } = useConfirmation();
  const [apiLabel, setApiLabel] = useState("Đang kiểm tra kênh API…");
  useEffect(() => {
    const c = new AbortController();
    fetch("/api/health", { signal: c.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const d = await r.json();
        setApiLabel(
          d.storage === "supabase"
            ? "API phản hồi · cấu hình Supabase"
            : "API phản hồi · máy chủ hiện tại",
        );
      })
      .catch(() => {
        if (!c.signal.aborted) setApiLabel("Chưa xác nhận được kết nối API");
      });
    return () => c.abort();
  }, []);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  // Login State
  const [usernameInput, setUsernameInput] = useState("");
  const [passcodeInput, setPasscodeInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Forgot Password State
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotAccountInput, setForgotAccountInput] = useState("");
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [isResettingPass, setIsResettingPass] = useState(false);

  // Quick Link Extractor State
  const [inputUrl, setInputUrl] = useState("");
  const [isAnalyzingLink, setIsAnalyzingLink] = useState(false);
  const [linkFeedback, setLinkFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [extractedPreview, setExtractedPreview] = useState<{
    platform: "facebook" | "tiktok";
    permalink: string;
    title: string;
    author: string;
    thumbnailUrl: string;
    mediaType: "image" | "video" | "album" | "reel";
    extractionQuality?: "complete" | "partial" | "fallback";
    extractionMethod?: string;
    caption?: string;
    frameRatio?: "9:16" | "1:1" | "16:9";
    hashtags?: string[];
  } | null>(null);
  const [isFetchingPreview, setIsFetchingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [editedTitle, setEditedTitle] = useState("");
  const [editedThumbnail, setEditedThumbnail] = useState("");
  const [editedRatio, setEditedRatio] = useState("1:1");
  const [uploadingQuickThumb, setUploadingQuickThumb] = useState(false);

  // Posts Filters & Inline Editing
  const [postFilter, setPostFilter] = useState<"all" | "facebook" | "tiktok">(
    "all",
  );
  const [postSearchQuery, setPostSearchQuery] = useState("");
  const [editingThumbnailPostId, setEditingThumbnailPostId] = useState<
    string | null
  >(null);
  const [inlineThumbnailValue, setInlineThumbnailValue] = useState("");
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);
  const [deletingPubId, setDeletingPubId] = useState<string | null>(null);

  // Publications Form State
  const [newPubTitle, setNewPubTitle] = useState("");
  const [newPubCategory, setNewPubCategory] = useState<
    "identity" | "keyvisual" | "character" | "cover" | "elements" | "social"
  >("keyvisual");
  const [newPubImage, setNewPubImage] = useState(
    "/assets/aistudio/1_e5ff9299.png",
  );
  const [newPubDesc, setNewPubDesc] = useState("");
  const [pubStatus, setPubStatus] = useState<string | null>(null);

  // Team Gallery New Item State
  const [newPhotoTitle, setNewPhotoTitle] = useState("");
  const [newPhotoEvent, setNewPhotoEvent] = useState("");
  const [newPhotoDate, setNewPhotoDate] = useState("2026");
  const [newPhotoImage, setNewPhotoImage] = useState(
    "/assets/aistudio/Ba_n_sao_cu_a_1I8A0574_7fa74aad.JPG",
  );
  const [newPhotoCaption, setNewPhotoCaption] = useState("");

  // Merchandise New Item State
  const [newMerchName, setNewMerchName] = useState("");
  const [newMerchCategory, setNewMerchCategory] = useState("Vật phẩm lưu niệm");
  const [newMerchPrice, setNewMerchPrice] = useState("Bộ nhận diện nhóm");
  const [newMerchMaterial, setNewMerchMaterial] = useState("");
  const [newMerchImage, setNewMerchImage] = useState(
    "/assets/aistudio/The__ba_i_41bf6241.png",
  );
  const [newMerchDesc, setNewMerchDesc] = useState("");
  const [newMerchBadge, setNewMerchBadge] = useState("Merchandise");

  // Local Section Draft States synced from siteContent
  const [heroDraft, setHeroDraft] = useState(siteContent.hero);
  const [heritageDraft, setHeritageDraft] = useState(siteContent.heritage);
  const [projectDraft, setProjectDraft] = useState(siteContent.project);
  const [gameDraft, setGameDraft] = useState(siteContent.gameSection);
  const [contactDraft, setContactDraft] = useState(siteContent.contactInfo);

  useEffect(() => setHeroDraft(siteContent.hero), [siteContent.hero]);
  useEffect(
    () => setHeritageDraft(siteContent.heritage),
    [siteContent.heritage],
  );
  useEffect(() => setProjectDraft(siteContent.project), [siteContent.project]);
  useEffect(
    () => setGameDraft(siteContent.gameSection),
    [siteContent.gameSection],
  );
  useEffect(
    () => setContactDraft(siteContent.contactInfo),
    [siteContent.contactInfo],
  );

  // Security Module State
  const [newPassChange, setNewPassChange] = useState("");
  const [confirmPassChange, setConfirmPassChange] = useState("");
  const [passChangeFeedback, setPassChangeFeedback] = useState<{
    success: boolean;
    msg: string;
  } | null>(null);
  const [sessionTimeoutMinutes, setSessionTimeoutMinutes] = useState("30");
  const [copyCodeStatus, setCopyCodeStatus] = useState(false);

  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [noticeFailure, setNoticeFailure] = useState(false);
  const notify = (msg: string, failure = false) => {
    setNoticeFailure(failure);
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 3500);
  };

  // Automatic real-time link metadata extraction
  useEffect(() => {
    const trimmed = inputUrl.trim();
    if (
      !trimmed ||
      (!trimmed.includes("tiktok.com") &&
        !trimmed.includes("facebook.com") &&
        !trimmed.includes("fb.watch") &&
        !trimmed.includes("fb.com"))
    ) {
      setExtractedPreview(null);
      setPreviewError(null);
      setIsFetchingPreview(false);
      setEditedTitle("");
      setEditedThumbnail("");
      return;
    }

    const controller = new AbortController();
    setExtractedPreview(null);
    setEditedTitle("");
    setEditedThumbnail("");
    const timer = setTimeout(async () => {
      setIsFetchingPreview(true);
      setPreviewError(null);
      try {
        const res = await fetch("/api/posts/preview-metadata", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: trimmed }),
          signal: controller.signal,
        });
        const data = await res.json();
        if (controller.signal.aborted) return;
        if (res.ok && data.success && data.metadata) {
          setExtractedPreview(data.metadata);
          setPreviewError(data.metadata.message || null);
          setEditedTitle(data.metadata.caption || data.metadata.title);
          setEditedRatio(data.metadata.frameRatio || "1:1");
          setEditedThumbnail(data.metadata.thumbnailUrl);
        } else {
          setPreviewError(
            data.message || "Không thể trích xuất ảnh thumbnail từ link này.",
          );
        }
      } catch {
        if (!controller.signal.aborted)
          setPreviewError("Lỗi kết nối khi quét xem trước bài viết.");
      } finally {
        if (!controller.signal.aborted) setIsFetchingPreview(false);
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [inputUrl]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcodeInput.trim()) return;
    setIsLoggingIn(true);
    try {
      const success = await adminLogin(passcodeInput, usernameInput);
      setPasscodeInput("");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleAnalyzeAndSaveLink = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputUrl.trim()) return;

    setIsAnalyzingLink(true);
    setLinkFeedback(null);
    try {
      const res = await fetch("/api/posts/analyze-and-save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: inputUrl.trim(),
          content_text: editedTitle.trim() || undefined,
          thumbnail_url: editedThumbnail.trim() || undefined,
          frame_ratio: editedRatio,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLinkFeedback({
          success: true,
          message: data.isNew
            ? "Đã nhận diện thông tin và lưu bài viết trên máy chủ."
            : "Đã cập nhật nội dung và ảnh thumbnail bài viết.",
        });
        setInputUrl("");
        setExtractedPreview(null);
        await refreshPostsFromBackend();
        setTimeout(() => setLinkFeedback(null), 4000);
      } else {
        setLinkFeedback({
          success: false,
          message: data.message || "Không thể lấy thông tin từ đường dẫn này.",
        });
      }
    } catch {
      setLinkFeedback({
        success: false,
        message: "Lỗi mạng khi kết nối máy chủ phân tích link.",
      });
    } finally {
      setIsAnalyzingLink(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassChange.trim()) {
      setPassChangeFeedback({
        success: false,
        msg: "Vui lòng nhập mật khẩu mới.",
      });
      return;
    }
    if (newPassChange !== confirmPassChange) {
      setPassChangeFeedback({
        success: false,
        msg: "Mật khẩu xác nhận không khớp.",
      });
      return;
    }

    try {
      const res = await adminResetPassword(usernameInput, newPassChange);
      if (res.success) {
        setPassChangeFeedback({
          success: true,
          msg: "Đổi mật khẩu thành công! Mật khẩu mới có hiệu lực ngay.",
        });
        setNewPassChange("");
        setConfirmPassChange("");
      } else {
        setPassChangeFeedback({ success: false, msg: res.message });
      }
    } catch {
      setPassChangeFeedback({
        success: false,
        msg: "Lỗi máy chủ khi đổi mật khẩu.",
      });
    }
  };

  const handleSaveProjectContact = (e: React.FormEvent) => {
    e.preventDefault();
    updateContactInfo(contactDraft);
    notify("Đã lưu thông tin liên hệ chính thức lên toàn bộ website!");
  };

  const handleExportBackup = async () => {
    try {
      const r = await fetch("/api/admin/export", { cache: "no-store" });
      const data = await r.json();
      if (!r.ok) throw Error(data.message || "Không xuất được dữ liệu.");
      const blob = new Blob(
        [JSON.stringify({ ...data, siteContent: data.content }, null, 2)],
        { type: "application/json" },
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `backup_choioidungbai_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify("Đã xuất dữ liệu được máy chủ xác nhận.");
    } catch (e) {
      notify((e as Error).message, true);
    }
  };

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.posts && Array.isArray(parsed.posts)) {
          const restoredPosts = await fetch("/api/posts/sync-all", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ posts: parsed.posts }),
          });
          if (!restoredPosts.ok)
            throw Error("Không khôi phục được bài viết trên máy chủ.");
          await refreshPostsFromBackend();
        }
        if (parsed.siteContent) {
          const restoredContent = await fetch("/api/site-content", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: parsed.siteContent }),
          });
          if (!restoredContent.ok)
            throw Error("Không khôi phục được nội dung trên máy chủ.");
        }
        notify("Khôi phục dữ liệu từ file sao lưu thành công!");
      } catch {
        notify("File sao lưu không hợp lệ.");
      }
    };
    reader.readAsText(file);
  };

  const handleAddPub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPubTitle.trim()) return;

    addPublication({
      title: newPubTitle.trim(),
      category: newPubCategory,
      categoryLabel:
        newPubCategory === "keyvisual"
          ? "Key Visual"
          : newPubCategory === "identity"
            ? "Bộ nhận diện"
            : newPubCategory === "character"
              ? "Thiết kế nhân vật"
              : newPubCategory === "cover"
                ? "Avatar & Cover"
                : "Họa tiết",
      image: newPubImage,
      description:
        newPubDesc.trim() || "Ấn phẩm thiết kế dự án Chòi Oi Đúng Bài.",
      dimensions: "1920 x 1080 px",
      year: "2024–2026 - Dự án Chòi Oi Đúng Bài",
      isFeatured: false,
      tags: ["Bài Chòi", "Di Sản"],
      socialLink: contactDraft.fanpage || OFFICIAL_LINKS.facebook,
    });

    setPubStatus("Đã thêm ấn phẩm mới thành công!");
    setNewPubTitle("");
    setNewPubDesc("");
    setTimeout(() => setPubStatus(null), 3000);
  };

  const handleAddTeamPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhotoTitle.trim() || !newPhotoImage.trim()) return;
    const item: TeamPhotoItem = {
      id: `team-${Date.now()}`,
      title: newPhotoTitle.trim(),
      eventName: newPhotoEvent.trim() || "Hoạt động dự án",
      date: newPhotoDate.trim() || "2026",
      image: newPhotoImage.trim(),
      caption: newPhotoCaption.trim() || newPhotoTitle.trim(),
    };
    updateTeamGallery([item, ...siteContent.teamGallery]);
    setNewPhotoTitle("");
    setNewPhotoEvent("");
    setNewPhotoCaption("");
    notify("Đã thêm ảnh vào bản chỉnh sửa. Theo dõi trạng thái lưu máy chủ.");
  };

  const handleAddMerchItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMerchName.trim() || !newMerchImage.trim()) return;
    const item: MerchItem = {
      id: `merch-${Date.now()}`,
      name: newMerchName.trim(),
      category: newMerchCategory.trim() || "Merchandise",
      price: newMerchPrice.trim() || "Bộ nhận diện nhóm",
      material: newMerchMaterial.trim() || "Theo tiêu chuẩn sản xuất dự án",
      image: newMerchImage.trim(),
      description:
        newMerchDesc.trim() ||
        "Sản phẩm nằm trong bộ nhận diện CHÒI OI ĐÚNG BÀI.",
      badge: newMerchBadge.trim() || "Merchandise",
    };
    updateMerchandise([item, ...siteContent.merchandise]);
    setNewMerchName("");
    setNewMerchMaterial("");
    setNewMerchDesc("");
    notify("Đã thêm sản phẩm Merchandise mới!");
  };

  const filteredPosts = posts.filter((p) => {
    if (postFilter === "facebook" && p.platform !== "facebook") return false;
    if (postFilter === "tiktok" && p.platform !== "tiktok") return false;
    if (postSearchQuery.trim()) {
      const q = postSearchQuery.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.author?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // ==========================================
  // VIEW 1: LOGIN FORM
  // ==========================================
  if (!isAdmin) {
    return (
      <div className="admin-auth max-w-md mx-auto px-4 py-4 sm:py-6">
        <div className="rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] p-6 sm:p-8 shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF3CE] dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] flex items-center justify-center mx-auto mb-2 shadow-2xs">
              <img
                src={siteContent.hero.logoImg}
                alt="Logo"
                className="w-8 h-8 object-contain"
              />
            </div>
            <h1 className="font-folk font-bold text-2xl text-[#0A3C2E] dark:text-[#FFF3CE]">
              {isForgotPassword ? t.admin.forgotTitle : t.admin.loginTitle}
            </h1>
            <p className="text-xs text-[#5A7A6C] dark:text-[#8EA89A]">
              {isForgotPassword ? t.admin.forgotDesc : t.admin.loginSubtitle}
            </p>
          </div>

          {isForgotPassword ? (
            <div className="space-y-4">
              {forgotSubmitted ? (
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 space-y-2.5 text-xs">
                  <p className="font-bold text-xs text-emerald-700 dark:text-emerald-300">
                    {t.admin.forgotSuccessTitle}
                  </p>
                  <p className="text-[11px] leading-relaxed">
                    {t.admin.forgotSuccessMsg}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(false);
                      setForgotSubmitted(false);
                      setUsernameInput(
                        forgotAccountInput.trim() || "admin2512",
                      );
                      if (newPasswordInput.trim()) setPasscodeInput("");
                    }}
                    className="w-full mt-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                  >
                    {t.admin.goToLoginBtn}
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const targetUser = forgotAccountInput.trim() || "admin2512";
                    const targetPass = newPasswordInput;
                    setIsResettingPass(true);
                    setForgotError(null);
                    try {
                      const res = await adminResetPassword(
                        targetUser,
                        targetPass,
                      );
                      if (res.success) {
                        setForgotSubmitted(true);
                        setUsernameInput(targetUser);
                        setPasscodeInput("");
                        setNewPasswordInput("");
                      } else {
                        setForgotError(res.message);
                      }
                    } catch {
                      setForgotError(
                        "Không thể kết nối máy chủ để đặt lại mật khẩu.",
                      );
                    } finally {
                      setIsResettingPass(false);
                    }
                  }}
                  className="space-y-3.5"
                >
                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      {t.admin.forgotInputLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={forgotAccountInput}
                      onChange={(e) => setForgotAccountInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-[#FFF3CE]/50 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      {t.admin.newPasswordLabel}
                    </label>
                    <input
                      type="password"
                      required
                      value={newPasswordInput}
                      onChange={(e) => setNewPasswordInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-[#FFF3CE]/50 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                    />
                  </div>

                  {forgotError && (
                    <p className="text-xs font-semibold text-red-600 bg-red-50 p-2.5 rounded-xl border border-red-200">
                      {forgotError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isResettingPass}
                    className="w-full py-3 rounded-xl bg-[#0D7E5E] hover:bg-[#096047] text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                  >
                    {isResettingPass
                      ? t.admin.submitting
                      : t.admin.forgotSubmitBtn}
                  </button>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => setIsForgotPassword(false)}
                      className="text-xs font-bold text-[#5A7A6C] hover:text-[#0D7E5E] cursor-pointer"
                    >
                      {t.admin.backToLogin}
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">
                  {t.admin.usernameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder=""
                  autoComplete="username"
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-[#FFF3CE]/50 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold">
                    {t.admin.passwordLabel}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(true);
                      setForgotSubmitted(false);
                      setForgotError(null);
                      setForgotAccountInput(
                        usernameInput.trim() || "admin2512",
                      );
                    }}
                    className="text-[11px] font-bold text-[#FF7E00] hover:underline cursor-pointer"
                  >
                    {t.admin.forgotPassword}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder=""
                    autoComplete="current-password"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-[#FFF3CE]/50 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono pr-20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#5A7A6C] cursor-pointer"
                  >
                    {showPassword ? t.admin.hidePassword : t.admin.showPassword}
                  </button>
                </div>
              </div>

              {loginError && (
                <p className="text-xs font-semibold text-red-600 bg-red-50 p-2.5 rounded-xl border border-red-200">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-3 rounded-xl bg-[#0D7E5E] hover:bg-[#096047] text-white font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {isLoggingIn ? t.admin.submitting : t.admin.submitBtn}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW 2: LOGGED IN MODULAR CMS
  // ==========================================
  const navItems: Array<{
    id: AdminTab;
    label: string;
    short: string;
    count?: number;
    group: string;
  }> = [
    {id:"mp-access",label:"Mã truy cập Multiplayer",short:"MÃ",group:"GAME BÀI CHÒI"},
    {id:"updates",label:"Quản lý cập nhật",short:"CN",group:"NỘI DUNG WEBSITE"},
    {
      id: "subtitles",
      label: "Phụ đề câu thai",
      short: "PĐ",
      group: "GAME BÀI CHÒI",
    },
    {
      id: "analytics",
      label: "Thống kê trải nghiệm",
      short: "TK",
      group: "HỆ THỐNG",
    },
    {
      id: "users",
      label: "Người dùng & Phân quyền",
      short: "ND",
      group: "HỆ THỐNG",
    },
    { id: "audit", label: "Nhật ký hoạt động", short: "NK", group: "HỆ THỐNG" },
    {
      id: "overview",
      label: "Tổng Quan & Cloud",
      short: "TQ",
      group: "TỔNG QUAN",
    },
    {
      id: "hero-cms",
      label: "Trang Chủ & Logo (Hero)",
      short: "HC",
      group: "NỘI DUNG TỪNG PHẦN",
    },
    {
      id: "heritage-cms",
      label: "Phần 1: Bài Chòi & Luật Chơi",
      short: "BC",
      group: "NỘI DUNG TỪNG PHẦN",
    },
    {
      id: "project-cms",
      label: "Phần 2: Về Dự Án",
      short: "DA",
      group: "NỘI DUNG TỪNG PHẦN",
    },
    {
      id: "gallery-cms",
      label: "Hình Ảnh Nhóm & Sự Kiện",
      short: "ẢG",
      count: siteContent.teamGallery.length,
      group: "NỘI DUNG TỪNG PHẦN",
    },
    {
      id: "merch-cms",
      label: "Bộ Merchandise",
      short: "MC",
      count: siteContent.merchandise.length,
      group: "NỘI DUNG TỪNG PHẦN",
    },
    {
      id: "game-resources",
      label: "Quản lý tài nguyên Game",
      short: "TN",
      group: "GAME BÀI CHÒI",
    },
    {
      id: "game-cms",
      label: "Phần 3: Game 3D",
      short: "3D",
      group: "GAME BÀI CHÒI",
    },
    {
      id: "pubs",
      label: "Ấn Phẩm Thiết Kế",
      short: "ẤP",
      count: publications.length,
      group: "NỘI DUNG TỪNG PHẦN",
    },
    {
      id: "characters",
      label: "Nhân Vật Bài Chòi",
      short: "NV",
      count: characters.length,
      group: "NỘI DUNG TỪNG PHẦN",
    },
    {
      id: "quick-add",
      label: "Dán Link FB / TikTok",
      short: "LK",
      group: "TRUYỀN THÔNG",
    },
    {
      id: "posts",
      label: "Bài Viết & Video Đã Lưu",
      short: "BV",
      count: posts.length,
      group: "TRUYỀN THÔNG",
    },
    {
      id: "profile",
      label: "Thông Tin Liên Hệ",
      short: "LH",
      group: "HỆ THỐNG",
    },
    {
      id: "operations",
      label: "Thông báo & Bảo trì",
      short: "TB",
      group: "HỆ THỐNG",
    },
    {
      id: "security",
      label: "Bảo Mật & Tài Khoản",
      short: "BM",
      group: "HỆ THỐNG",
    },
    {
      id: "system",
      label: "Sao Lưu & Đồng Bộ",
      short: "SL",
      group: "HỆ THỐNG",
    },
  ];

  const navOrder = [
    "mp-access",
    "updates",
    "overview",
    "analytics",
    "subtitles",
    "users",
    "audit",
    "hero-cms",
    "heritage-cms",
    "project-cms",
    "gallery-cms",
    "merch-cms",
    "pubs",
    "characters",
    "game-cms",
    "game-resources",
    "quick-add",
    "posts",
    "profile",
    "operations",
    "security",
    "system",
  ];
  navItems.sort((a, b) => navOrder.indexOf(a.id) - navOrder.indexOf(b.id));

  return (
    <AdminShell
      items={navItems.filter((item) => visibleTab(item.id))}
      active={activeTab}
      collapsed={sidebarCollapsed}
      onCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      onSelect={(id) => setActiveTab(id as AdminTab)}
      onLogout={adminLogout}
    >
      {dialog}
      <CmsSaveStatus />
      {!access.identity && (
        <p role="status">{access.error || "Đang xác nhận quyền quản trị…"}</p>
      )}
      {access.identity && !visibleTab(activeTab) && (
        <p role="alert">
          Bạn không có quyền xem mục này. Chọn mục khác trong menu.
        </p>
      )}
      {access.identity && visibleTab(activeTab) && (
        <>
          {activeTab === "users" && (
            <AccessManagement identity={access.identity} />
          )}
          {activeTab === "audit" && (
            <AccessManagement audit identity={access.identity} />
          )}
          {activeTab === "subtitles" && (
            <SubtitlesPanel identity={access.identity} />
          )}
          {activeTab === "mp-access" && visibleTab("mp-access") && <MultiplayerAccessPanel />}
          {activeTab === "analytics" && <ExperienceAnalytics />}
          {activeTab === "updates" && <WebsiteUpdatesPanel identity={access.identity} onLoginAgain={adminLogout}/>}
          <fieldset
            className="cms-permission-scope"
            disabled={
              activeTab !== "system" &&
              activeTab !== "overview" &&
              activeTab !== "game-resources" &&
              activeTab !== "users" &&
              activeTab !== "audit" &&
              !access.can(tabModule[activeTab] || "content", "edit") &&
              !access.can(tabModule[activeTab] || "content", "manage")
            }
          >
            {actionNotice && (
              <div
                role={noticeFailure ? "alert" : "status"}
                data-error={noticeFailure}
                className="cms-toast p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between shadow-xs"
              >
                <span>{actionNotice}</span>
                <button
                  onClick={() => setActionNotice(null)}
                  className="cursor-pointer font-bold"
                >
                  Đóng
                </button>
              </div>
            )}

            {/* TAB: OVERVIEW */}
            {activeTab === "operations" && <SiteOperations admin />}
            {activeTab === "overview" &&
              access.identity.role !== "super_admin" && (
                <section>
                  <h1>Không gian quản trị</h1>
                  <p>
                    {access.identity.username} · Chọn module được cấp quyền
                    trong menu.
                  </p>
                </section>
              )}
            {activeTab === "overview" &&
              access.identity.role === "super_admin" && (
                <div className="space-y-6">
                  <p className="cms-api-status">
                    {apiLabel} · Trạng thái lưu được xác nhận riêng theo từng
                    thao tác.
                  </p>
                  <div className="cms-quick-actions">
                    {[
                      {
                        id: "hero-cms",
                        label: "Nội dung website",
                        desc: "Trang chủ, hình ảnh và thông tin",
                      },
                      {
                        id: "game-resources",
                        label: "Tài nguyên game",
                        desc: "Hội An & Bình Định",
                      },
                      {
                        id: "posts",
                        label: "Bài viết đã lưu",
                        desc: `${posts.length} bài trong danh sách`,
                      },
                      {
                        id: "quick-add",
                        label: "Thêm link mới",
                        desc: "Facebook / TikTok",
                      },
                      {
                        id: "operations",
                        label: "Bảo trì & photobooth",
                        desc: "Cấu hình và xem trước",
                      },
                      {
                        id: "system",
                        label: "Sao lưu nội dung",
                        desc: "Xuất bản sao dữ liệu hiện tại",
                      },
                    ]
                      .filter((a) => visibleTab(a.id))
                      .map((a) => (
                        <button
                          key={a.id}
                          onClick={() => setActiveTab(a.id as AdminTab)}
                        >
                          {a.label}
                          <small>{a.desc}</small>
                        </button>
                      ))}
                  </div>
                  <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF7E00]">
                        TRUNG TÂM QUẢN TRỊ NỘI DUNG
                      </span>
                      <h1 className="font-folk font-bold text-2xl">
                        Quản Trị Nội Dung Chòi Oi Đúng Bài
                      </h1>
                      <p className="text-xs text-[#5A7A6C] dark:text-[#8EA89A]">
                        Quản lý nội dung, hình ảnh và tài nguyên tại một nơi.
                        Theo dõi phản hồi lưu trước khi đóng trang.
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <button
                        onClick={() => setActiveTab("quick-add")}
                        className="px-4 py-2.5 rounded-xl bg-[#FF7E00] hover:bg-[#E06E00] text-white text-xs font-bold cursor-pointer"
                      >
                        + Dán Link FB / TikTok
                      </button>
                      <button
                        onClick={handleExportBackup}
                        className="px-3.5 py-2.5 rounded-xl border border-[#E2CCA2] dark:border-[#1E4233] text-xs font-bold cursor-pointer"
                      >
                        Xuất JSON
                      </button>
                    </div>
                  </div>

                  {/* Cloud Firestore Sync Card */}
                  <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-3 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D7E5E] dark:text-[#1BD4AB]">
                          Đồng Bộ Đám Mây Firebase Firestore
                        </span>
                        <h3 className="font-folk font-bold text-lg">
                          {cloudUser
                            ? `Đã kết nối Google: ${cloudUser.email}`
                            : "Đồng bộ Firebase bổ sung (tùy chọn)"}
                        </h3>
                        <p className="text-xs text-[#5A7A6C] dark:text-[#8EA89A]">
                          Kết nối Google chỉ phục vụ đồng bộ Firebase bổ sung
                          nếu đã cấu hình; không thay thế kho dữ liệu hiện tại.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {cloudUser ? (
                          <>
                            <button
                              onClick={async () => {
                                const ok = await syncAllToFirestore();
                                if (ok)
                                  notify(
                                    "Đã đồng bộ toàn bộ nội dung và bài viết lên Cloud Firestore!",
                                  );
                              }}
                              disabled={cloudSyncBusy}
                              className="px-4 py-2 rounded-xl bg-[#0D7E5E] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              {cloudSyncBusy
                                ? "Đang đồng bộ..."
                                : "Đồng bộ Cloud ngay"}
                            </button>
                            <button
                              onClick={disconnectGoogleCloudAdmin}
                              className="px-3 py-2 rounded-xl border border-[#E2CCA2] dark:border-[#1E4233] text-xs font-bold cursor-pointer"
                            >
                              Ngắt Google
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={connectGoogleCloudAdmin}
                            disabled={cloudSyncBusy}
                            className="px-4 py-2 rounded-xl bg-[#0D7E5E] hover:bg-[#096047] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            {cloudSyncBusy
                              ? "Đang kết nối..."
                              : "Kết nối Google Admin Cloud"}
                          </button>
                        )}
                      </div>
                    </div>
                    {cloudSyncError && (
                      <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
                        {cloudSyncError}
                      </div>
                    )}
                  </div>

                  {/* Summary KPI Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-5 rounded-2xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233]">
                      <span className="text-xs font-bold uppercase text-[#5A7A6C] dark:text-[#8EA89A]">
                        Ảnh Nhóm & Sự Kiện
                      </span>
                      <div className="text-3xl font-folk font-bold mt-1">
                        {siteContent.teamGallery.length}
                      </div>
                    </div>
                    <div className="p-5 rounded-2xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233]">
                      <span className="text-xs font-bold uppercase text-[#5A7A6C] dark:text-[#8EA89A]">
                        Sản Phẩm Merch
                      </span>
                      <div className="text-3xl font-folk font-bold mt-1">
                        {siteContent.merchandise.length}
                      </div>
                    </div>
                    <div className="p-5 rounded-2xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233]">
                      <span className="text-xs font-bold uppercase text-[#5A7A6C] dark:text-[#8EA89A]">
                        Ấn Phẩm Thiết Kế
                      </span>
                      <div className="text-3xl font-folk font-bold mt-1">
                        {publications.length}
                      </div>
                    </div>
                    <div className="p-5 rounded-2xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233]">
                      <span className="text-xs font-bold uppercase text-[#5A7A6C] dark:text-[#8EA89A]">
                        Bài Viết Đã Lưu
                      </span>
                      <div className="text-3xl font-folk font-bold mt-1">
                        {posts.length}
                      </div>
                    </div>
                  </div>
                </div>
              )}

            {/* TAB: HERO CMS */}
            {activeTab === "hero-cms" && (
              <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-5">
                <h2 className="font-folk font-bold text-xl">
                  Chỉnh Sửa Phần Mở Đầu (Hero & Biểu Trưng)
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateHeroContent(heroDraft);
                    notify("Đã lưu thay đổi phần Trang chủ!");
                  }}
                  className="space-y-4 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold mb-1">
                        Nhãn UNESCO Badge:
                      </label>
                      <input
                        type="text"
                        value={heroDraft.badge}
                        onChange={(e) =>
                          setHeroDraft({ ...heroDraft, badge: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">
                        Khẩu hiệu ngắn (Slogan):
                      </label>
                      <input
                        type="text"
                        value={heroDraft.slogan}
                        onChange={(e) =>
                          setHeroDraft({ ...heroDraft, slogan: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">
                        Tiêu đề dòng 1:
                      </label>
                      <input
                        type="text"
                        value={heroDraft.titleLine1}
                        onChange={(e) =>
                          setHeroDraft({
                            ...heroDraft,
                            titleLine1: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">
                        Tiêu đề dòng 2 (Màu cam):
                      </label>
                      <input
                        type="text"
                        value={heroDraft.titleLine2}
                        onChange={(e) =>
                          setHeroDraft({
                            ...heroDraft,
                            titleLine2: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold mb-1">
                      Mô tả giới thiệu ngắn:
                    </label>
                    <textarea
                      rows={3}
                      value={heroDraft.desc}
                      onChange={(e) =>
                        setHeroDraft({ ...heroDraft, desc: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {(
                      [
                        { key: "logoImg", label: "Ảnh Logo chính" },
                        {
                          key: "leftCharacterImg",
                          label: "Ảnh nhân vật trái (Anh Hiệu)",
                        },
                        {
                          key: "rightCharacterImg",
                          label: "Ảnh nhân vật phải (Chị Hiệu)",
                        },
                      ] as const
                    ).map((field) => (
                      <div
                        key={field.key}
                        className="p-3 rounded-2xl border border-[#E2CCA2] dark:border-[#1E4233] space-y-2"
                      >
                        <div className="font-bold">{field.label}</div>
                        <div className="h-24 flex items-center justify-center bg-stone-900/10 rounded-xl p-2">
                          <img
                            src={heroDraft[field.key]}
                            alt={field.label}
                            className="max-h-full object-contain"
                          />
                        </div>
                        <input
                          type="text"
                          value={heroDraft[field.key]}
                          onChange={(e) =>
                            setHeroDraft({
                              ...heroDraft,
                              [field.key]: e.target.value,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono text-[11px]"
                        />
                        <label className="inline-block px-3 py-1.5 rounded-lg bg-[#FF7E00] text-white font-bold text-[11px] cursor-pointer">
                          Tải ảnh mới
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const url = await uploadImageFile(file);
                              setHeroDraft((prev) => ({
                                ...prev,
                                [field.key]: url,
                              }));
                            }}
                          />
                        </label>
                      </div>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#0D7E5E] text-white font-bold cursor-pointer"
                  >
                    Lưu Thay Đổi Trang Chủ
                  </button>
                </form>
              </div>
            )}

            {/* TAB: HERITAGE CMS (PART 1) */}
            {activeTab === "heritage-cms" && (
              <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-5">
                <h2 className="font-folk font-bold text-xl">
                  Phần 1: Nghệ Thuật Bài Chòi, UNESCO & Luật Chơi
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateHeritageContent(heritageDraft);
                    notify(
                      "Đã lưu nội dung Phần 1 (Nghệ thuật Bài Chòi & Luật chơi)!",
                    );
                  }}
                  className="space-y-4 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold mb-1">Nhãn phần:</label>
                      <input
                        type="text"
                        value={heritageDraft.badge}
                        onChange={(e) =>
                          setHeritageDraft({
                            ...heritageDraft,
                            badge: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">
                        Mốc thời gian UNESCO:
                      </label>
                      <input
                        type="text"
                        value={heritageDraft.unescoYear}
                        onChange={(e) =>
                          setHeritageDraft({
                            ...heritageDraft,
                            unescoYear: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold mb-1">
                      Tiêu đề chính Phần 1:
                    </label>
                    <input
                      type="text"
                      value={heritageDraft.title}
                      onChange={(e) =>
                        setHeritageDraft({
                          ...heritageDraft,
                          title: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold mb-1">
                      Thông tin UNESCO ghi danh:
                    </label>
                    <textarea
                      rows={3}
                      value={heritageDraft.unescoSummary}
                      onChange={(e) =>
                        setHeritageDraft({
                          ...heritageDraft,
                          unescoSummary: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                    />
                  </div>

                  <div className="space-y-3 pt-2">
                    <h3 className="font-folk font-bold text-base">
                      4 Bước Luật Chơi Bài Chòi
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {heritageDraft.rulesSteps.map((rule, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-2xl border border-[#E2CCA2] dark:border-[#1E4233] space-y-2"
                        >
                          <input
                            type="text"
                            value={rule.title}
                            onChange={(e) => {
                              const next = [...heritageDraft.rulesSteps];
                              next[idx] = {
                                ...next[idx],
                                title: e.target.value,
                              };
                              setHeritageDraft({
                                ...heritageDraft,
                                rulesSteps: next,
                              });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-bold"
                          />
                          <textarea
                            rows={2}
                            value={rule.desc}
                            onChange={(e) => {
                              const next = [...heritageDraft.rulesSteps];
                              next[idx] = {
                                ...next[idx],
                                desc: e.target.value,
                              };
                              setHeritageDraft({
                                ...heritageDraft,
                                rulesSteps: next,
                              });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold mb-1">
                      Giới thiệu nghệ thuật Hô Thai:
                    </label>
                    <textarea
                      rows={2}
                      value={heritageDraft.chantDesc}
                      onChange={(e) =>
                        setHeritageDraft({
                          ...heritageDraft,
                          chantDesc: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#0D7E5E] text-white font-bold cursor-pointer"
                  >
                    Lưu Phần 1
                  </button>
                </form>
              </div>
            )}

            {/* TAB: PROJECT CMS (PART 2) */}
            {activeTab === "project-cms" && (
              <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-5">
                <h2 className="font-folk font-bold text-xl">
                  Phần 2: Nội Dung Về Dự Án (Văn Phong Khách Quan)
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateProjectContent(projectDraft);
                    notify("Đã lưu nội dung Phần 2 (Về Dự Án)!");
                  }}
                  className="space-y-4 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold mb-1">
                        Tiêu đề dự án:
                      </label>
                      <input
                        type="text"
                        value={projectDraft.title}
                        onChange={(e) =>
                          setProjectDraft({
                            ...projectDraft,
                            title: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">
                        Tên dự án nổi bật:
                      </label>
                      <input
                        type="text"
                        value={projectDraft.titleHighlight}
                        onChange={(e) =>
                          setProjectDraft({
                            ...projectDraft,
                            titleHighlight: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold mb-1">
                      Mô tả tổng quan:
                    </label>
                    <input
                      type="text"
                      value={projectDraft.subtitle}
                      onChange={(e) =>
                        setProjectDraft({
                          ...projectDraft,
                          subtitle: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {projectDraft.overviewCards.map((card, idx) => (
                      <div
                        key={card.id || idx}
                        className="p-3.5 rounded-2xl border border-[#E2CCA2] dark:border-[#1E4233] space-y-2"
                      >
                        <input
                          type="text"
                          value={card.title}
                          onChange={(e) => {
                            const next = [...projectDraft.overviewCards];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setProjectDraft({
                              ...projectDraft,
                              overviewCards: next,
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-bold"
                        />
                        <textarea
                          rows={4}
                          value={card.text}
                          onChange={(e) => {
                            const next = [...projectDraft.overviewCards];
                            next[idx] = { ...next[idx], text: e.target.value };
                            setProjectDraft({
                              ...projectDraft,
                              overviewCards: next,
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#0D7E5E] text-white font-bold cursor-pointer"
                  >
                    Lưu Nội Dung Về Dự Án
                  </button>
                </form>
              </div>
            )}

            {/* TAB: TEAM GALLERY CMS */}
            {activeTab === "gallery-cms" && (
              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-4 text-xs">
                  <h2 className="font-folk font-bold text-xl">
                    Cập Nhật Ảnh Hoạt Động Nhóm & Sự Kiện Mới Nhất
                  </h2>
                  <form onSubmit={handleAddTeamPhoto} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        value={newPhotoTitle}
                        onChange={(e) => setNewPhotoTitle(e.target.value)}
                        placeholder="Tiêu đề bức ảnh..."
                        className="px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                      <input
                        type="text"
                        value={newPhotoEvent}
                        onChange={(e) => setNewPhotoEvent(e.target.value)}
                        placeholder="Tên sự kiện / Hoạt động..."
                        className="px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                      <input
                        type="text"
                        value={newPhotoDate}
                        onChange={(e) => setNewPhotoDate(e.target.value)}
                        placeholder="Thời gian (VD: 11/2026)"
                        className="px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <label className="px-4 py-2.5 rounded-xl bg-[#FF7E00] text-white font-bold cursor-pointer shrink-0 text-center">
                        Tải ảnh sự kiện từ máy
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const url = await uploadImageFile(file);
                            setNewPhotoImage(url);
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        required
                        value={newPhotoImage}
                        onChange={(e) => setNewPhotoImage(e.target.value)}
                        placeholder="Hoặc dán đường dẫn ảnh..."
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={newPhotoCaption}
                      onChange={(e) => setNewPhotoCaption(e.target.value)}
                      placeholder="Mô tả ngắn nội dung bức ảnh..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                    />
                    <button
                      hidden={!access.can("media", "create")}
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-[#0D7E5E] text-white font-bold cursor-pointer"
                    >
                      + Thêm Ảnh Nhóm Lên Trang Web
                    </button>
                  </form>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {siteContent.teamGallery.map((photo) => (
                    <div
                      key={photo.id}
                      className="p-4 rounded-2xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-2.5 text-xs"
                    >
                      <div className="aspect-[4/3] rounded-xl overflow-hidden bg-stone-900">
                        <img
                          src={photo.image}
                          alt={photo.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="font-bold text-sm">{photo.title}</div>
                      <div className="text-[#5A7A6C] dark:text-[#8EA89A]">
                        {photo.eventName} · {photo.date}
                      </div>
                      <button
                        hidden={!access.can("media", "delete")}
                        type="button"
                        onClick={() => {
                          updateTeamGallery(
                            siteContent.teamGallery.filter(
                              (p) => p.id !== photo.id,
                            ),
                          );
                          notify("Đã xóa ảnh khỏi thư viện nhóm.");
                        }}
                        className="text-red-600 font-bold cursor-pointer hover:underline"
                      >
                        Xóa ảnh này
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: MERCHANDISE CMS */}
            {activeTab === "merch-cms" && (
              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-4 text-xs">
                  <h2 className="font-folk font-bold text-xl">
                    Quản Lý Bộ Merchandise Dự Án
                  </h2>
                  <form onSubmit={handleAddMerchItem} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <input
                        type="text"
                        required
                        value={newMerchName}
                        onChange={(e) => setNewMerchName(e.target.value)}
                        placeholder="Tên sản phẩm Merchandise..."
                        className="px-3 py-2 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                      <input
                        type="text"
                        value={newMerchCategory}
                        onChange={(e) => setNewMerchCategory(e.target.value)}
                        placeholder="Phân loại..."
                        className="px-3 py-2 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                      <input
                        type="text"
                        value={newMerchPrice}
                        onChange={(e) => setNewMerchPrice(e.target.value)}
                        placeholder="Giá / Quy cách..."
                        className="px-3 py-2 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                      <input
                        type="text"
                        value={newMerchBadge}
                        onChange={(e) => setNewMerchBadge(e.target.value)}
                        placeholder="Nhãn (VD: Sản phẩm chính)"
                        className="px-3 py-2 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                    </div>
                    <input
                      type="text"
                      value={newMerchMaterial}
                      onChange={(e) => setNewMerchMaterial(e.target.value)}
                      placeholder="Chất liệu sản xuất..."
                      className="w-full px-3 py-2 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                    />
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <label className="px-4 py-2.5 rounded-xl bg-[#FF7E00] text-white font-bold cursor-pointer shrink-0 text-center">
                        Tải ảnh sản phẩm
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const url = await uploadImageFile(file);
                            setNewMerchImage(url);
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        required
                        value={newMerchImage}
                        onChange={(e) => setNewMerchImage(e.target.value)}
                        placeholder="Đường dẫn ảnh sản phẩm..."
                        className="flex-1 px-3 py-2 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={newMerchDesc}
                      onChange={(e) => setNewMerchDesc(e.target.value)}
                      placeholder="Mô tả chi tiết sản phẩm..."
                      className="w-full px-3 py-2 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                    />
                    <button
                      hidden={!access.can("media", "create")}
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-[#0D7E5E] text-white font-bold cursor-pointer"
                    >
                      + Thêm Vật Phẩm Merchandise
                    </button>
                  </form>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {siteContent.merchandise.map((item) => {
                    const updateField = (patch: Partial<MerchItem>) => {
                      updateMerchandise(
                        siteContent.merchandise.map((m) =>
                          m.id === item.id ? { ...m, ...patch } : m,
                        ),
                      );
                    };
                    return (
                      <div
                        key={item.id}
                        className="p-4 rounded-2xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-3 text-xs"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-24 h-24 shrink-0 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] p-2 flex items-center justify-center border border-[#E2CCA2]/60 dark:border-[#1E4233]">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="max-h-full max-w-full object-contain"
                            />
                          </div>
                          <div className="flex-1 space-y-2 min-w-0">
                            <div>
                              <label className="block text-[10px] font-bold text-[#5A7A6C] dark:text-[#8EA89A] mb-0.5">
                                Tiêu đề sản phẩm
                              </label>
                              <input
                                type="text"
                                value={item.name}
                                onChange={(e) =>
                                  updateField({ name: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-bold"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={item.category}
                                onChange={(e) =>
                                  updateField({ category: e.target.value })
                                }
                                placeholder="Phân loại"
                                className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                              />
                              <input
                                type="text"
                                value={item.badge || ""}
                                onChange={(e) =>
                                  updateField({ badge: e.target.value })
                                }
                                placeholder="Nhãn"
                                className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={item.price}
                            onChange={(e) =>
                              updateField({ price: e.target.value })
                            }
                            placeholder="Giá / Quy cách"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                          />
                          <input
                            type="text"
                            value={item.material}
                            onChange={(e) =>
                              updateField({ material: e.target.value })
                            }
                            placeholder="Chất liệu"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                          />
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <label className="px-3 py-1.5 rounded-lg bg-[#FF7E00] text-white font-bold cursor-pointer text-center shrink-0">
                            Đổi ảnh từ máy
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const url = await uploadImageFile(file);
                                updateField({ image: url });
                                notify(`Đã cập nhật ảnh cho "${item.name}"`);
                              }}
                            />
                          </label>
                          <input
                            type="text"
                            value={item.image}
                            onChange={(e) =>
                              updateField({ image: e.target.value })
                            }
                            placeholder="Đường dẫn ảnh..."
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                          />
                        </div>

                        <textarea
                          rows={2}
                          value={item.description}
                          onChange={(e) =>
                            updateField({ description: e.target.value })
                          }
                          placeholder="Mô tả sản phẩm..."
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                        />

                        <details>
                          <summary className="cursor-pointer font-bold">
                            Bản tiếng Anh (EN)
                          </summary>
                          {(
                            [
                              "name",
                              "description",
                              "category",
                              "material",
                              "price",
                              "badge",
                            ] as const
                          ).map((key) => (
                            <label key={key} className="block mt-2">
                              {key}
                              <textarea
                                rows={key === "description" ? 3 : 1}
                                value={
                                  item.en?.[key] ??
                                  translateContent(item[key] || "")
                                }
                                onChange={(e) =>
                                  updateField({
                                    en: { ...item.en, [key]: e.target.value },
                                  })
                                }
                                className="block w-full p-2 rounded border bg-white text-black"
                              />
                            </label>
                          ))}
                        </details>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-[#5A7A6C] dark:text-[#8EA89A]">
                            Tự động lưu khi chỉnh sửa
                          </span>
                          <button
                            hidden={!access.can("media", "delete")}
                            type="button"
                            onClick={() => {
                              updateMerchandise(
                                siteContent.merchandise.filter(
                                  (m) => m.id !== item.id,
                                ),
                              );
                              notify("Đã xóa sản phẩm Merchandise.");
                            }}
                            className="text-red-600 font-bold cursor-pointer hover:underline"
                          >
                            Xóa sản phẩm
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB: GAME 3D CMS */}
            {activeTab === "game-resources" && (
              <GameResourcesPanel identity={access.identity} />
            )}
            {activeTab === "game-cms" && (
              <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-4 text-xs">
                <h2 className="font-folk font-bold text-xl">
                  Phần 3: Nội Dung Giới Thiệu Game 3D
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateGameSection(gameDraft);
                    notify("Đã lưu tiêu đề và mô tả Phần 3 (Game 3D)!");
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="block font-bold mb-1">Nhãn phần 3:</label>
                    <input
                      type="text"
                      value={gameDraft.badge}
                      onChange={(e) =>
                        setGameDraft({ ...gameDraft, badge: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold mb-1">
                        Tiêu đề chính:
                      </label>
                      <input
                        type="text"
                        value={gameDraft.title}
                        onChange={(e) =>
                          setGameDraft({ ...gameDraft, title: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">
                        Tiêu đề phụ nổi bật:
                      </label>
                      <input
                        type="text"
                        value={gameDraft.titleHighlight}
                        onChange={(e) =>
                          setGameDraft({
                            ...gameDraft,
                            titleHighlight: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">
                      Mô tả hướng dẫn trải nghiệm:
                    </label>
                    <textarea
                      rows={3}
                      value={gameDraft.desc}
                      onChange={(e) =>
                        setGameDraft({ ...gameDraft, desc: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#0D7E5E] text-white font-bold cursor-pointer"
                  >
                    Lưu Phần 3
                  </button>
                </form>
              </div>
            )}

            {/* TAB: QUICK ADD SMART EXTRACTOR */}
            {activeTab === "quick-add" && (
              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF7E00]">
                      AI Thông Minh Nhận Diện Link Facebook / TikTok
                    </span>
                    <h3 className="font-folk font-bold text-lg mt-1">
                      Dán Đường Dẫn Bài Viết Để Tự Động Trích Xuất Caption & Ảnh
                      Thumbnail
                    </h3>
                    <p className="text-xs text-[#5A7A6C] dark:text-[#8EA89A]">
                      Tự lấy ảnh, caption, hashtag và tỉ lệ khung hình từ dữ
                      liệu công khai. AI bổ sung khi máy chủ đã cấu hình. Link
                      bị nền tảng chặn có thể cần bạn bổ sung thông tin; hãy
                      kiểm tra bản xem trước trước khi lưu.
                    </p>
                  </div>

                  <form
                    onSubmit={handleAnalyzeAndSaveLink}
                    className="space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="url"
                        required
                        value={inputUrl}
                        onChange={(e) => setInputUrl(e.target.value)}
                        placeholder="Dán link bài viết Facebook hoặc TikTok..."
                        className="flex-1 px-4 py-3 rounded-xl text-xs bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                      />
                      <button
                        type="submit"
                        disabled={isAnalyzingLink}
                        className="px-6 py-3 rounded-xl bg-[#FF7E00] hover:bg-[#E06E00] text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        {isAnalyzingLink
                          ? "Đang nhận diện & lưu..."
                          : "Phân Tích & Đăng Bài"}
                      </button>
                    </div>

                    {isFetchingPreview && (
                      <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs">
                        Đang tự động quét nội dung caption và ảnh thumbnail từ
                        đường dẫn...
                      </div>
                    )}

                    {previewError && (
                      <div className="p-3 rounded-xl bg-stone-100 dark:bg-stone-900 border text-xs">
                        {previewError}
                      </div>
                    )}

                    {linkFeedback && (
                      <div
                        className={`p-3.5 rounded-xl text-xs font-bold ${
                          linkFeedback.success
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-red-50 text-red-800 border border-red-200"
                        }`}
                      >
                        {linkFeedback.message}
                      </div>
                    )}

                    {extractedPreview && (
                      <div className="p-4 sm:p-5 rounded-2xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border-2 border-[#FF7E00]/50 space-y-4">
                        <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-[#E2CCA2] dark:border-[#1E4233]">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold text-white uppercase ${
                                extractedPreview.platform === "facebook"
                                  ? "bg-[#1877F2]"
                                  : "bg-black"
                              }`}
                            >
                              {extractedPreview.platform}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                extractedPreview.extractionQuality ===
                                "complete"
                                  ? "bg-emerald-600 text-white"
                                  : extractedPreview.extractionQuality ===
                                      "partial"
                                    ? "bg-amber-500 text-white"
                                    : "bg-stone-600 text-white"
                              }`}
                            >
                              {extractedPreview.extractionQuality === "complete"
                                ? "Trích xuất đầy đủ"
                                : extractedPreview.extractionQuality ===
                                    "partial"
                                  ? "Trích xuất một phần"
                                  : "Dự phòng"}
                            </span>
                            {extractedPreview.extractionMethod && (
                              <span className="text-[11px] font-mono text-[#5A7A6C] dark:text-[#8EA89A]">
                                [{extractedPreview.extractionMethod}]
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setExtractedPreview(null);
                              setInputUrl("");
                            }}
                            className="text-xs font-bold text-[#5A7A6C] hover:text-red-600 cursor-pointer"
                          >
                            Đóng
                          </button>
                        </div>

                        <div className="flex flex-col md:flex-row gap-4 items-start">
                          <div
                            className={`relative ${
                              editedRatio === "9:16"
                                ? "w-40 sm:w-48 aspect-[9/16]"
                                : editedRatio === "1:1"
                                  ? "w-48 aspect-square"
                                  : "w-full md:w-64 aspect-video"
                            } shrink-0 rounded-xl overflow-hidden bg-stone-950 border border-[#E2CCA2] dark:border-[#1E4233] flex items-center justify-center`}
                          >
                            <img
                              src={
                                editedThumbnail || extractedPreview.thumbnailUrl
                              }
                              alt={editedTitle || extractedPreview.title}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                const current =
                                  editedThumbnail ||
                                  extractedPreview.thumbnailUrl;
                                if (
                                  !target.src.includes("/api/proxy-image") &&
                                  (current.startsWith("http://") ||
                                    current.startsWith("https://"))
                                ) {
                                  target.src = `/api/proxy-image?url=${encodeURIComponent(current)}`;
                                }
                              }}
                              className="max-w-full max-h-full object-contain"
                            />
                          </div>

                          <div className="flex-1 space-y-3 w-full text-xs">
                            <div>
                              <label className="block font-bold mb-1">
                                Khung hình (tự nhận diện, có thể chỉnh)
                              </label>
                              <select
                                value={editedRatio}
                                onChange={(e) => setEditedRatio(e.target.value)}
                                className="p-2 mb-3 rounded border bg-white text-black"
                              >
                                <option value="9:16">Dọc · 9:16</option>
                                <option value="16:9">Ngang · 16:9</option>
                                <option value="1:1">Vuông · 1:1</option>
                              </select>
                              <p className="mb-3 break-words">
                                Hashtag:{" "}
                                {[
                                  ...new Set(
                                    editedTitle.match(/#[\p{L}\p{N}_]+/gu) ||
                                      [],
                                  ),
                                ].join(" ") || "Chưa có trong caption"}
                              </p>
                              <label className="block font-bold mb-1">
                                Nội dung / Caption bài viết:
                              </label>
                              <textarea
                                rows={3}
                                value={editedTitle}
                                onChange={(e) => setEditedTitle(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233]"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="block font-bold">
                                Ảnh thumbnail (URL hoặc tải ảnh từ máy):
                              </label>
                              <div className="flex flex-col sm:flex-row gap-2">
                                <input
                                  type="text"
                                  value={editedThumbnail}
                                  onChange={(e) =>
                                    setEditedThumbnail(e.target.value)
                                  }
                                  className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                                />
                                <label className="px-3.5 py-2 rounded-xl bg-[#FF7E00] text-white font-bold cursor-pointer text-center shrink-0">
                                  {uploadingQuickThumb
                                    ? "Đang tải..."
                                    : "Tải ảnh mới"}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      setUploadingQuickThumb(true);
                                      try {
                                        const url = await uploadImageFile(file);
                                        setEditedThumbnail(url);
                                      } finally {
                                        setUploadingQuickThumb(false);
                                      }
                                    }}
                                  />
                                </label>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleAnalyzeAndSaveLink()}
                              disabled={isAnalyzingLink}
                              className="px-5 py-2.5 rounded-xl bg-[#0D7E5E] hover:bg-[#096047] text-white font-bold cursor-pointer"
                            >
                              Xác Nhận & Lưu Bài Viết
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </form>
                </div>
              </div>
            )}

            {/* TAB: POSTS */}
            {activeTab === "posts" && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <input
                      type="text"
                      value={postSearchQuery}
                      onChange={(e) => setPostSearchQuery(e.target.value)}
                      placeholder="Tìm bài viết..."
                      className="px-3.5 py-1.5 rounded-xl text-xs bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono min-w-[200px]"
                    />
                    {(["all", "facebook", "tiktok"] as const).map(
                      (platform) => (
                        <button
                          key={platform}
                          onClick={() => setPostFilter(platform)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                            postFilter === platform
                              ? "bg-[#FF7E00] text-white"
                              : "bg-[#FFF3CE]/40 dark:bg-[#0A1812]"
                          }`}
                        >
                          {platform === "all"
                            ? `Tất cả (${posts.length})`
                            : platform === "facebook"
                              ? "Facebook"
                              : "TikTok"}
                        </button>
                      ),
                    )}
                  </div>
                  <button
                    onClick={() => setActiveTab("quick-add")}
                    className="px-4 py-2 rounded-xl bg-[#FF7E00] text-white text-xs font-bold cursor-pointer"
                  >
                    + Dán Link Mới
                  </button>
                </div>

                <div className="space-y-3">
                  {filteredPosts.length > 0 ? (
                    filteredPosts.map((post) => {
                      const isEditingThis = editingThumbnailPostId === post.id;
                      const isTikTok = post.platform === "tiktok";

                      return (
                        <div
                          key={post.id}
                          className="p-4 rounded-2xl border border-[#E2CCA2] dark:border-[#1E4233] bg-white dark:bg-[#10241B] space-y-3"
                        >
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                            <div className="flex items-start gap-3.5 min-w-0">
                              <div
                                className={`relative ${
                                  isTikTok
                                    ? "w-20 sm:w-24 aspect-[3/4]"
                                    : "w-28 sm:w-32 aspect-video"
                                } shrink-0 rounded-xl overflow-hidden bg-stone-950 border border-[#E2CCA2] dark:border-[#1E4233] flex items-center justify-center`}
                              >
                                <img
                                  src={post.thumbnailUrl}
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
                                      target.src = `/api/proxy-image?url=${encodeURIComponent(post.thumbnailUrl)}`;
                                    }
                                  }}
                                  className="max-w-full max-h-full object-contain"
                                />
                              </div>

                              <div className="space-y-1.5 min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold text-white uppercase ${
                                      isTikTok ? "bg-black" : "bg-[#1877F2]"
                                    }`}
                                  >
                                    {isTikTok ? "TikTok" : "Facebook"}
                                  </span>
                                  <span className="text-[11px] font-mono text-[#5A7A6C] dark:text-[#8EA89A]">
                                    {formatDateVietnamese(post.publishedAt)}
                                  </span>
                                </div>
                                <h4 className="font-bold text-sm line-clamp-2">
                                  {post.description || post.title}
                                </h4>
                                <a
                                  href={post.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-bold text-[#FF7E00] hover:underline"
                                >
                                  Xem bài gốc
                                </a>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  if (isEditingThis)
                                    setEditingThumbnailPostId(null);
                                  else {
                                    setEditingThumbnailPostId(post.id);
                                    setInlineThumbnailValue(post.thumbnailUrl);
                                  }
                                }}
                                className="px-3 py-1.5 rounded-xl border border-[#E2CCA2] dark:border-[#1E4233] text-xs font-bold cursor-pointer"
                              >
                                {isEditingThis ? "Đóng" : "Đổi ảnh"}
                              </button>

                              <button
                                hidden={!access.can("social", "publish")}
                                type="button"
                                onClick={async () => {
                                  try {
                                    await togglePostFeatured(post.id);
                                    notify(
                                      post.isFeatured
                                        ? "Đã bỏ ghim bài viết!"
                                        : "Đã ghim bài viết!",
                                    );
                                  } catch (e) {
                                    notify(
                                      e instanceof Error
                                        ? e.message
                                        : "Chưa lưu được trạng thái ghim.",
                                      true,
                                    );
                                  }
                                }}
                                className="px-3 py-1.5 rounded-xl border border-[#E2CCA2] dark:border-[#1E4233] text-xs font-bold cursor-pointer"
                              >
                                {post.isFeatured ? "Đang ghim" : "Ghim"}
                              </button>

                              {deletingPostId === post.id ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await deleteSocialPost(post.id);
                                        setDeletingPostId(null);
                                        notify("Đã xóa bài viết thành công!");
                                      } catch (e) {
                                        notify((e as Error).message, true);
                                      }
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold text-xs cursor-pointer"
                                  >
                                    Xóa ngay
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeletingPostId(null)}
                                    className="px-2 py-1 rounded-lg text-xs font-bold cursor-pointer"
                                  >
                                    Hủy
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setDeletingPostId(post.id)}
                                  className="px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 text-xs font-bold cursor-pointer"
                                >
                                  Xóa
                                </button>
                              )}
                            </div>
                          </div>

                          {isEditingThis && (
                            <div className="p-4 rounded-2xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#FF7E00]/40 space-y-3 text-xs">
                              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                                <label className="px-3 py-2 rounded-xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] font-bold text-[#FF7E00] cursor-pointer text-center shrink-0">
                                  Tải ảnh từ máy
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      const url = await uploadImageFile(file);
                                      setInlineThumbnailValue(url);
                                    }}
                                  />
                                </label>
                                <input
                                  type="text"
                                  value={inlineThumbnailValue}
                                  onChange={(e) =>
                                    setInlineThumbnailValue(e.target.value)
                                  }
                                  className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (inlineThumbnailValue.trim()) {
                                      try {
                                        await updateSocialPost(post.id, {
                                          thumbnailUrl:
                                            inlineThumbnailValue.trim(),
                                        });
                                        setEditingThumbnailPostId(null);
                                        notify(
                                          "Đã cập nhật ảnh thumbnail bài viết!",
                                        );
                                      } catch (e) {
                                        notify((e as Error).message, true);
                                      }
                                    }
                                  }}
                                  className="px-4 py-2 rounded-xl bg-[#0D7E5E] text-white font-bold cursor-pointer shrink-0"
                                >
                                  Lưu Ảnh
                                </button>
                              </div>

                              <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                                <span className="font-semibold">
                                  Ảnh mẫu có sẵn:
                                </span>
                                {[
                                  {
                                    label: "Key Visual",
                                    url: "/assets/aistudio/1_e5ff9299.png",
                                  },
                                  {
                                    label: "Hội Chòi",
                                    url: "/assets/aistudio/7_7b9ca865.png",
                                  },
                                  {
                                    label: "TikTok Cover",
                                    url: "/assets/aistudio/8_96865823.png",
                                  },
                                  {
                                    label: "Banner Hội Chòi",
                                    url: "/assets/aistudio/Ba_n_sao_cu_a_CHO_I_OI__U_NG_BA_I__1__c3dd30b0.png",
                                  },
                                ].map((preset) => (
                                  <button
                                    hidden={!access.can("media", "create")}
                                    key={preset.label}
                                    type="button"
                                    onClick={() =>
                                      setInlineThumbnailValue(preset.url)
                                    }
                                    className="px-2 py-0.5 rounded-md border border-[#E2CCA2] dark:border-[#1E4233] bg-white dark:bg-[#10241B] cursor-pointer"
                                  >
                                    {preset.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-10 text-center rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] text-xs">
                      Chưa có bài viết nào được lưu.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB: PUBLICATIONS */}
            {activeTab === "pubs" && (
              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-4 text-xs">
                  <h3 className="font-folk font-bold text-base">
                    + Thêm Ấn Phẩm Thiết Kế Mới
                  </h3>
                  <form onSubmit={handleAddPub} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={newPubTitle}
                        onChange={(e) => setNewPubTitle(e.target.value)}
                        placeholder="Tên ấn phẩm..."
                        className="px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                      <select
                        value={newPubCategory}
                        onChange={(e) =>
                          setNewPubCategory(e.target.value as any)
                        }
                        className="px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-bold"
                      >
                        <option value="keyvisual">Key Visual Chính</option>
                        <option value="identity">
                          Bộ Nhận Diện Thương Hiệu
                        </option>
                        <option value="character">Thiết Kế Nhân Vật</option>
                        <option value="cover">
                          Avatar & Cover Mạng Xã Hội
                        </option>
                        <option value="elements">
                          Họa Tiết Hoa Văn Dân Gian
                        </option>
                      </select>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <label className="px-4 py-2.5 rounded-xl bg-[#FF7E00] text-white font-bold cursor-pointer text-center shrink-0">
                        Tải ảnh ấn phẩm
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const url = await uploadImageFile(file);
                            setNewPubImage(url);
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        required
                        value={newPubImage}
                        onChange={(e) => setNewPubImage(e.target.value)}
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={newPubDesc}
                      onChange={(e) => setNewPubDesc(e.target.value)}
                      placeholder="Mô tả ấn phẩm..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                    />
                    {pubStatus && (
                      <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 font-bold">
                        {pubStatus}
                      </div>
                    )}
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-[#0D7E5E] text-white font-bold cursor-pointer"
                    >
                      Lưu Ấn Phẩm
                    </button>
                  </form>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {publications.map((pub) => (
                    <div
                      key={pub.id}
                      className="p-4 rounded-2xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-2.5 text-xs"
                    >
                      <div className="aspect-video w-full rounded-xl overflow-hidden bg-stone-900 flex items-center justify-center p-2">
                        <img
                          src={pub.image}
                          alt={pub.title}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div className="font-bold text-sm">{pub.title}</div>
                      <p className="text-[#5A7A6C] dark:text-[#8EA89A] line-clamp-2">
                        {pub.description}
                      </p>
                      {deletingPubId === pub.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              deletePublication(pub.id);
                              setDeletingPubId(null);
                              notify(`Đã xóa ấn phẩm "${pub.title}"`);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold cursor-pointer"
                          >
                            Xóa ngay
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingPubId(null)}
                            className="px-2.5 py-1 rounded-lg bg-stone-200 dark:bg-stone-700 font-bold cursor-pointer"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <button
                          hidden={!access.can("media", "delete")}
                          type="button"
                          onClick={() => setDeletingPubId(pub.id)}
                          className="text-red-600 font-bold cursor-pointer hover:underline"
                        >
                          Xóa ấn phẩm
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: CHARACTERS (EDITABLE) */}
            {activeTab === "characters" && (
              <div className="space-y-4">
                <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233]">
                  <h2 className="font-folk font-bold text-xl">
                    Chỉnh Sửa Nhân Vật Bài Chòi ({characters.length})
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {characters.map((char) => (
                    <div
                      key={char.id}
                      className="p-5 rounded-2xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-3"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-20 h-24 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] p-2 flex items-center justify-center shrink-0">
                          <img
                            src={char.image}
                            alt={char.name}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                        <div className="flex-1 space-y-2">
                          <input
                            type="text"
                            value={char.name}
                            onChange={(e) =>
                              updateCharacter(char.id, { name: e.target.value })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-bold"
                          />
                          <input
                            type="text"
                            value={char.role}
                            onChange={(e) =>
                              updateCharacter(char.id, { role: e.target.value })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                          />
                        </div>
                      </div>
                      <textarea
                        rows={3}
                        value={char.story}
                        onChange={(e) =>
                          updateCharacter(char.id, { story: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                      <label className="block">
                        Giới thiệu tiếng Anh (EN)
                        <textarea
                          rows={3}
                          value={char.storyEn ?? translateContent(char.story)}
                          onChange={(e) =>
                            updateCharacter(char.id, {
                              storyEn: e.target.value,
                            })
                          }
                          className="block w-full p-2 border rounded bg-white text-black"
                        />
                      </label>
                      <label className="inline-block px-3 py-1.5 rounded-lg bg-[#FF7E00] text-white font-bold cursor-pointer">
                        Đổi ảnh nhân vật
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const url = await uploadImageFile(file);
                            updateCharacter(char.id, { image: url });
                            notify(`Đã cập nhật ảnh cho ${char.name}`);
                          }}
                        />
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: PROFILE & CONTACT */}
            {activeTab === "profile" && (
              <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-5 text-xs">
                <h2 className="font-folk font-bold text-xl">
                  Thông Tin Liên Hệ Chính Thức Dự Án
                </h2>
                <form onSubmit={handleSaveProjectContact} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold mb-1">
                        Fanpage Facebook:
                      </label>
                      <input
                        type="url"
                        value={contactDraft.fanpage}
                        onChange={(e) =>
                          setContactDraft({
                            ...contactDraft,
                            fanpage: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">
                        Kênh TikTok:
                      </label>
                      <input
                        type="url"
                        value={contactDraft.tiktok}
                        onChange={(e) =>
                          setContactDraft({
                            ...contactDraft,
                            tiktok: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">
                        Email liên hệ:
                      </label>
                      <input
                        type="email"
                        value={contactDraft.email}
                        onChange={(e) =>
                          setContactDraft({
                            ...contactDraft,
                            email: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">
                        Số điện thoại / Hotline:
                      </label>
                      <input
                        type="text"
                        value={contactDraft.phone}
                        onChange={(e) =>
                          setContactDraft({
                            ...contactDraft,
                            phone: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold mb-1">
                        Người đại diện / Quản lý dự án:
                      </label>
                      <input
                        type="text"
                        value={contactDraft.manager}
                        onChange={(e) =>
                          setContactDraft({
                            ...contactDraft,
                            manager: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233]"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#0D7E5E] text-white font-bold cursor-pointer"
                  >
                    Lưu Thông Tin Liên Hệ
                  </button>
                </form>
              </div>
            )}

            {/* TAB: SECURITY */}
            {activeTab === "security" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
                <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-4">
                  <h3 className="font-folk font-bold text-base">
                    Đổi Mật Khẩu Tài Khoản (admin2512)
                  </h3>
                  <form onSubmit={handleChangePassword} className="space-y-3">
                    <input
                      type="password"
                      required
                      value={newPassChange}
                      onChange={(e) => setNewPassChange(e.target.value)}
                      placeholder="Mật khẩu mới..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                    />
                    <input
                      type="password"
                      required
                      value={confirmPassChange}
                      onChange={(e) => setConfirmPassChange(e.target.value)}
                      placeholder="Xác nhận mật khẩu mới..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-mono"
                    />
                    {passChangeFeedback && (
                      <div
                        className={`p-3 rounded-xl font-bold ${
                          passChangeFeedback.success
                            ? "bg-emerald-50 text-emerald-800"
                            : "bg-red-50 text-red-800"
                        }`}
                      >
                        {passChangeFeedback.msg}
                      </div>
                    )}
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-[#0D7E5E] text-white font-bold cursor-pointer"
                    >
                      Cập Nhật Mật Khẩu
                    </button>
                  </form>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-4">
                  <h3 className="font-folk font-bold text-base">
                    Cấu Hình Phiên & Mã Khôi Phục
                  </h3>
                  <p>
                    Phiên máy chủ hiện có hiệu lực 8 giờ. Bộ chọn và mã bên dưới
                    là giao diện cũ, chưa kết nối backend; không dùng mã này để
                    khôi phục tài khoản.
                  </p>
                  <select
                    value={sessionTimeoutMinutes}
                    onChange={(e) => setSessionTimeoutMinutes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] font-bold"
                  >
                    <option value="15">15 phút</option>
                    <option value="30">30 phút (Khuyên dùng)</option>
                    <option value="60">1 giờ</option>
                  </select>
                  <div className="p-3 rounded-xl bg-[#FFF3CE]/40 dark:bg-[#0A1812] border border-[#E2CCA2] dark:border-[#1E4233] flex items-center justify-between">
                    <code className="font-mono font-bold">
                      CHOIOI-ADMIN-RECOVER-2512
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          "CHOIOI-ADMIN-RECOVER-2512",
                        );
                        setCopyCodeStatus(true);
                        setTimeout(() => setCopyCodeStatus(false), 2000);
                      }}
                      className="font-bold text-[#FF7E00] cursor-pointer"
                    >
                      {copyCodeStatus ? "Đã chép" : "Sao chép"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: SYSTEM & BACKUP */}
            {activeTab === "system" &&
              access.identity.role !== "super_admin" && (
                <section>
                  <h1>Sao lưu dữ liệu</h1>
                  <button onClick={() => void handleExportBackup()}>
                    Xuất JSON từ máy chủ
                  </button>
                </section>
              )}
            {activeTab === "system" &&
              access.identity.role === "super_admin" && (
                <div className="space-y-6 text-xs">
                  <div className="p-6 rounded-3xl bg-white dark:bg-[#10241B] border border-[#E2CCA2] dark:border-[#1E4233] space-y-4">
                    <h3 className="font-folk font-bold text-lg">
                      Sao Lưu & Phục Hồi Dữ Liệu Toàn Hệ Thống
                    </h3>
                    <p className="text-[#5A7A6C] dark:text-[#8EA89A]">
                      Xuất tệp JSON để giữ bản sao dữ liệu đang hiển thị. Kho
                      máy chủ phụ thuộc cấu hình triển khai; đồng bộ Firebase là
                      tùy chọn.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={handleExportBackup}
                        className="px-5 py-3 rounded-2xl bg-[#0D7E5E] text-white font-bold cursor-pointer"
                      >
                        Tải Về File Sao Lưu (.json)
                      </button>
                      <label className="px-5 py-3 rounded-2xl border border-[#E2CCA2] dark:border-[#1E4233] font-bold cursor-pointer">
                        Phục Hồi Từ File Sao Lưu
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".json"
                          onChange={handleRestoreBackup}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={async () => {
                          if (
                            !(await confirm(
                              "Khôi phục nội dung mặc định? Thao tác có thể thay đổi nội dung hiện tại.",
                            ))
                          )
                            return;
                          try {
                            await resetToDefaults();
                            notify(
                              "Đã khôi phục nội dung mặc định trên máy chủ.",
                            );
                          } catch (e) {
                            notify((e as Error).message, true);
                          }
                        }}
                        className="px-4 py-3 rounded-2xl border border-red-300 text-red-600 font-bold cursor-pointer"
                      >
                        Khôi Phục Mặc Định Gốc
                      </button>
                    </div>
                  </div>
                </div>
              )}
          </fieldset>
        </>
      )}
    </AdminShell>
  );
};
