import React, { useState, useRef, useEffect } from "react";
import { useDialogFocus } from "../utils/useDialogFocus.ts";
export const tutorialSteps = [
  {
    title: "Nhận quân bài",
    text: "Bạn nhận thẻ gồm ba quân bài. Hãy xem hình và ghi nhớ những quân mình đang có.",
    symbol: "▤",
  },
  {
    title: "Nghe hô thai",
    text: "Anh Hiệu hoặc Chị Hiệu hô câu thai gợi đến một quân bài. Lắng nghe lời hô để nhận biết quân được gọi.",
    symbol: "♪",
  },
  {
    title: "Báo trúng và nhận cờ",
    text: "Nếu quân được gọi có trong thẻ của mình, hãy báo trúng. Quân trúng được ghi nhận bằng cờ.",
    symbol: "⚑",
  },
  {
    title: "Hô “Tới” và nhận thưởng",
    text: "Khi cả ba quân đã trúng và đủ điều kiện thắng, hô “Tới” để báo thắng. Sau khi được xác nhận, bạn nhận thưởng.",
    symbol: "✦",
  },
] as const;
export function Tutorial({
  onOpenChange,
  autoStart = false,
  onComplete,
  embedded = false,
  mode,
}: {
  onOpenChange?: (v: boolean) => void;
  autoStart?: boolean;
  onComplete?: () => void;
  embedded?: boolean;
  mode?: "single" | "multiplayer";
}) {
  const [open, setOpen] = useState(autoStart),
    [step, setStep] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (autoStart) {
      setOpen(true);
      onOpenChange?.(true);
    }
  }, [autoStart]);
  const close = () => {
    setOpen(false);
    onOpenChange?.(false);
    onComplete?.();
  };
  useDialogFocus(open && !embedded, root, close);
  return (
    <div className={embedded ? "tutorial-journey" : "experience-tutorial"}>
      {!embedded && (
        <button
          onClick={() => {
            setStep(0);
            setOpen(true);
            onOpenChange?.(true);
          }}
        >
          Luật chơi Bài Chòi
        </button>
      )}
      {open && (
        <div
          className={embedded ? "tutorial-inline" : "experience-modal"}
          ref={root}
          role="dialog"
          aria-modal={!embedded}
          aria-label="Cách chơi Bài Chòi"
        >
          <section>
            <div className="tutorial-top">
              <span>CÁCH CHƠI BÀI CHÒI</span>
              <button onClick={close}>Bỏ qua</button>
            </div>
            <div className="tutorial-art" aria-hidden="true">
              {step === 0 ? (
                <span className="tutorial-cards">
                  {[0, 1, 2].map((i) => (
                    <img
                      key={i}
                      src={`/assets/player-hands/hoi_an/11-${i}.webp`}
                      alt="Quân bài trong tư liệu dự án"
                    />
                  ))}
                </span>
              ) : (
                tutorialSteps[step].symbol
              )}
            </div>
            <div
              className="tutorial-progress"
              aria-label={`Bước ${step + 1}/4`}
            >
              {tutorialSteps.map((s, i) => (
                <span key={s.title} data-active={i <= step} />
              ))}
            </div>
            <small>Bước {step + 1}/4</small>
            <h2>{tutorialSteps[step].title}</h2>
            <p>{tutorialSteps[step].text}</p>
            <div className="experience-row">
              <button disabled={!step} onClick={() => setStep(step - 1)}>
                Quay lại
              </button>
              <button onClick={() => (step < 3 ? setStep(step + 1) : close())}>
                {step < 3 ? "Tiếp tục" : "Đã hiểu, tiếp tục"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
