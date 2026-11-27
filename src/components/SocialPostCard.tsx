import React, { useState } from "react";
import { SocialPost } from "../types/index.ts";
import {
  formatDateVietnamese,
  generateSocialEmbedUrl,
} from "../utils/social.ts";
import { useApp } from "../context/AppContext.tsx";

interface SocialPostCardProps {
  post: SocialPost;
}

export const SocialPostCard: React.FC<SocialPostCardProps> = ({ post }) => {
  const { isAdmin, togglePostFeatured, deleteSocialPost } = useApp();
  const [showEmbed, setShowEmbed] = useState(false);
  const [useProxy, setUseProxy] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const isTikTok = post.platform === "tiktok";
  const isVideo =
    post.mediaType === "video" || post.mediaType === "reel" || isTikTok;
  const isAlbum =
    post.mediaType === "album" ||
    (post.subAttachments && post.subAttachments.length > 1);
  const isPortrait = isTikTok || post.mediaType === "reel";
  const embedUrl = generateSocialEmbedUrl(post.url, post.platform);

  // Check if thumbnail is a generic brand logo rather than real content media
  const isGenericLogo =
    !post.thumbnailUrl ||
    post.thumbnailUrl === "/Logo.png" ||
    post.thumbnailUrl.includes("poster-square.png") ||
    post.thumbnailUrl.includes("tiktok-logo");

  // Compute final image source with server proxy fallback for CDN hotlink protection
  let activeSrc = post.thumbnailUrl;
  if (
    useProxy &&
    post.thumbnailUrl &&
    (post.thumbnailUrl.startsWith("http://") ||
      post.thumbnailUrl.startsWith("https://"))
  ) {
    activeSrc = `/api/proxy-image?url=${encodeURIComponent(post.thumbnailUrl)}`;
  }

  const handleImageError = () => {
    if (
      !useProxy &&
      post.thumbnailUrl &&
      (post.thumbnailUrl.startsWith("http://") ||
        post.thumbnailUrl.startsWith("https://"))
    ) {
      // Try server proxy once to bypass cross-origin/referrer CDN blocks
      setUseProxy(true);
    } else {
      setImgFailed(true);
    }
  };

  const showFallbackCover = isGenericLogo || imgFailed;

  return (
    <article className="group rounded-2xl bg-white dark:bg-[#1E1712] border border-[#E9D9C3] dark:border-[#382A1E] overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
      <div>
        {/* Adaptive Uncropped Media Frame (Auto-detects Portrait 4:5 for TikTok / Landscape for Facebook) */}
        <div
          className={`relative w-full ${
            isPortrait
              ? "aspect-[4/5] sm:aspect-[3/4]"
              : "aspect-video sm:aspect-[16/10]"
          } bg-stone-950 overflow-hidden flex items-center justify-center`}
        >
          {showEmbed ? (
            <div className="w-full h-full relative bg-black flex items-center justify-center">
              <iframe
                src={embedUrl}
                title={post.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
              <button
                onClick={() => setShowEmbed(false)}
                className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-black/80 text-white text-xs font-bold hover:bg-black transition-colors cursor-pointer z-10"
                title="Đóng bản nhúng"
              >
                Đóng
              </button>
            </div>
          ) : (
            <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
              {!showFallbackCover ? (
                <>
                  {/* Layer 1: Ambient Blurred Glow (Fills letterbox edges seamlessly) */}
                  <img
                    src={activeSrc}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover blur-xl opacity-45 scale-125 pointer-events-none"
                  />

                  {/* Layer 2: 100% Full Uncropped Thumbnail (Nothing is cut off) */}
                  <img
                    src={activeSrc}
                    alt={post.title}
                    referrerPolicy="no-referrer"
                    onError={handleImageError}
                    className="relative z-1 max-w-full max-h-full object-contain drop-shadow-md group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </>
              ) : (
                /* Authentic Project Cover for videos without extracted thumbnail */
                <div className="w-full h-full bg-gradient-to-br from-[#1E1712] via-[#2A1E17] to-[#0F5B47]/70 flex flex-col justify-between p-4 relative overflow-hidden">
                  <div className="absolute -right-8 -bottom-8 w-32 h-32 rounded-full bg-[#F57200]/20 blur-xl pointer-events-none" />
                  <div className="flex items-center justify-between z-1">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider text-white ${
                        isTikTok
                          ? "bg-black/80 border border-white/20"
                          : "bg-[#1877F2]"
                      }`}
                    >
                      {isTikTok ? "TikTok Video" : "Facebook Post"}
                    </span>
                    <span className="text-[10px] font-mono text-white/70">
                      {formatDateVietnamese(post.publishedAt)}
                    </span>
                  </div>

                  <div className="flex flex-col items-center justify-center my-auto z-1 py-3">
                    <div className="px-4 py-2 rounded-full bg-[#F57200] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                      {isVideo ? "Xem Video" : "Xem Bài"}
                    </div>
                    <span className="mt-2.5 text-xs font-bold text-white/95 text-center line-clamp-2 px-3">
                      {post.title}
                    </span>
                  </div>

                  <div className="z-1 flex items-center justify-between text-[11px] text-white/70">
                    <span className="truncate">{post.author}</span>
                    <span className="font-semibold text-[#00BFA5]">
                      Khung hình trọn vẹn
                    </span>
                  </div>
                </div>
              )}

              {/* Gradient scrim overlay for bottom text readability */}
              {!showFallbackCover && (
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/30 pointer-events-none z-2" />
              )}

              {/* Platform and Media type badge */}
              {!showFallbackCover && (
                <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 z-3">
                  {isTikTok ? (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-black/85 text-white border border-white/20 shadow-sm backdrop-blur-xs">
                      TikTok
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#1877F2]/90 text-white shadow-sm backdrop-blur-xs">
                      Facebook
                    </span>
                  )}

                  {isAlbum ? (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#0F5B47]/90 text-white shadow-xs backdrop-blur-xs">
                      Album{" "}
                      {post.subAttachments?.length
                        ? `(${post.subAttachments.length} ảnh)`
                        : ""}
                    </span>
                  ) : isVideo ? (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#F57200]/90 text-white shadow-xs flex items-center gap-1 backdrop-blur-xs">
                      {isPortrait ? "Video Dọc 9:16" : "Video"}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-stone-800/90 text-white shadow-xs backdrop-blur-xs">
                      Bài viết
                    </span>
                  )}

                  {post.isFeatured && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#F3B200] text-[#241C16] shadow-xs">
                      Nổi bật
                    </span>
                  )}
                </div>
              )}

              {/* Center Play / Embed toggle button */}
              <button
                onClick={() => setShowEmbed(true)}
                className="absolute inset-0 m-auto w-32 h-9 rounded-full bg-black/75 hover:bg-[#F57200] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all group-hover:scale-105 shadow-lg cursor-pointer tracking-wide z-4"
                title="Xem thử video / bài nhúng"
              >
                {isVideo ? <span>Xem Video</span> : <span>Xem Chi Tiết</span>}
              </button>

              {/* Bottom author and date overlay */}
              {!showFallbackCover && (
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] text-white/90 z-3 pointer-events-none">
                  <span className="font-semibold truncate">{post.author}</span>
                  <span className="font-mono text-white/80">
                    {formatDateVietnamese(post.publishedAt)}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Content Details */}
        <div className="p-5 space-y-2.5">
          <h3 className="font-folk font-bold text-base sm:text-lg text-[#241C16] dark:text-[#FAF3E8] leading-snug line-clamp-2 hover:text-[#F57200] dark:hover:text-[#F57200] transition-colors">
            <a href={post.url} target="_blank" rel="noopener noreferrer">
              {post.title}
            </a>
          </h3>

          <p className="text-xs text-[#7E6A58] dark:text-[#A89482] line-clamp-3 leading-relaxed">
            {post.description}
          </p>

          {/* Album thumbnails if available */}
          {post.subAttachments && post.subAttachments.length > 1 && (
            <div className="flex items-center gap-1.5 pt-1 overflow-x-auto">
              {post.subAttachments.slice(0, 4).map((sub, i) => (
                <div
                  key={i}
                  className="w-12 h-10 rounded-md overflow-hidden bg-stone-100 dark:bg-stone-900 border border-[#E9D9C3] dark:border-[#382A1E] shrink-0"
                >
                  <img
                    src={sub}
                    alt={`Album preview ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
              {post.subAttachments.length > 4 && (
                <span className="text-[10px] font-bold text-[#F57200] pl-1">
                  +{post.subAttachments.length - 4} ảnh
                </span>
              )}
            </div>
          )}

          {/* Social metrics if available */}
          {(post.likesCount !== undefined ||
            post.commentsCount !== undefined) && (
            <div className="pt-2 flex items-center gap-4 text-xs font-mono text-[#7E6A58] dark:text-[#A89482]">
              {post.likesCount !== undefined && (
                <span>
                  Thích:{" "}
                  <strong className="text-[#241C16] dark:text-[#FAF3E8]">
                    {post.likesCount.toLocaleString("vi-VN")}
                  </strong>
                </span>
              )}
              {post.commentsCount !== undefined && (
                <span>
                  Bình luận:{" "}
                  <strong className="text-[#241C16] dark:text-[#FAF3E8]">
                    {post.commentsCount.toLocaleString("vi-VN")}
                  </strong>
                </span>
              )}
              {post.sharesCount !== undefined && (
                <span>
                  Chia sẻ:{" "}
                  <strong className="text-[#241C16] dark:text-[#FAF3E8]">
                    {post.sharesCount.toLocaleString("vi-VN")}
                  </strong>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Card Footer: Action & Admin Controls */}
      <div className="px-5 py-3.5 bg-[#FAF3E8]/60 dark:bg-[#14100C]/80 border-t border-[#F1E4D4] dark:border-[#382A1E] flex items-center justify-between gap-2">
        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-bold text-[#F57200] hover:text-[#D96100] transition-colors flex items-center gap-1"
        >
          <span>{isVideo ? "Xem video gốc" : "Xem bài gốc"}</span>
        </a>

        {/* Embed quick toggle */}
        <button
          onClick={() => setShowEmbed(!showEmbed)}
          className="text-xs font-semibold text-[#5C4A3C] dark:text-[#C7B39F] hover:text-[#241C16] dark:hover:text-white transition-colors cursor-pointer"
        >
          {showEmbed ? "Thu gọn" : "Xem trực tiếp"}
        </button>

        {/* Admin tools */}
        {isAdmin && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() =>
                void togglePostFeatured(post.id).catch((e) =>
                  window.alert((e as Error).message),
                )
              }
              className={`px-2 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                post.isFeatured
                  ? "text-amber-800 bg-amber-100 dark:text-amber-300 dark:bg-amber-950"
                  : "text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-800"
              }`}
            >
              {post.isFeatured ? "Nổi bật" : "Đặt nổi bật"}
            </button>
            <button
              onClick={() => {
                if (window.confirm("Bạn có chắc muốn xóa bài đăng này?")) {
                  void deleteSocialPost(post.id).catch((e) =>
                    window.alert((e as Error).message),
                  );
                }
              }}
              className="px-2 py-1 rounded text-[11px] font-bold text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/60 transition-colors cursor-pointer"
            >
              Xóa
            </button>
          </div>
        )}
      </div>
    </article>
  );
};
