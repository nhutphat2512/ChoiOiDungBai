import React, { useEffect, useState } from "react";
import { cueAt, type CaptionCue } from "./types.ts";
export interface CaptionPlayback {
  url: string;
  time: number;
  playing: boolean;
}
export function CaptionOverlay({
  playback,
  enabled = true,
  size = "medium",
}: {
  playback: () => CaptionPlayback;
  enabled?: boolean;
  size?: "small" | "medium" | "large";
}) {
  const [line, setLine] = useState("");
  useEffect(() => {
    let cancelled = false,
      current = "",
      cues: CaptionCue[] = [];
    const tick = () => {
      const p = playback(),
        id =
          p.url.match(/\/api\/game-resources\/files\/([a-zA-Z0-9_-]+)/)?.[1] ||
          "";
      if (id !== current) {
        current = id;
        cues = [];
        setLine("");
        if (id)
          void fetch("/api/experience/subtitles/" + id, { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
              if (!cancelled && id === current) cues = d?.cues || [];
            })
            .catch(() => {});
      }
      setLine(p.playing ? cueAt(cues, p.time) : "");
    };
    tick();
    const t = setInterval(tick, 100);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [playback]);
  return (
    <div className="experience-caption" data-size={size}>
      {enabled && line && <p aria-live="off">{line}</p>}
    </div>
  );
}
