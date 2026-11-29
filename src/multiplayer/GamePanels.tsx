import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
export type Panel = "menu" | "room" | "help" | "rules" | "settings" | null;
export const togglePanel = (
  active: Panel,
  next: Exclude<Panel, null>,
): Panel => (active === next ? null : next);
export function panelKey(
  code: string,
  typing: boolean,
  modified = false,
  repeat = false,
): Panel | undefined {
  if (code === "Escape") return null;
  if (typing || modified || repeat) return undefined;
  return code === "KeyM" ? "menu" : code === "KeyH" ? "help" : undefined;
}
const Context = createContext<{
  active: Panel;
  setActive: React.Dispatch<React.SetStateAction<Panel>>;
}>({ active: null, setActive: () => {} });
export function GamePanels({ children }: { children: React.ReactNode }) {
  const [active, setActive] = useState<Panel>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const key = panelKey(
        e.code,
        !!target?.closest("input,textarea,select,[contenteditable=true]"),
        e.ctrlKey || e.metaKey || e.altKey,
        e.repeat,
      );
      if (key === undefined) return;
      e.preventDefault();
      setActive((v) => (key === null ? null : togglePanel(v, key)));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <Context.Provider value={{ active, setActive }}>
      {children}
    </Context.Provider>
  );
}
export function useGamePanel(
  name: Exclude<Panel, null>,
): [boolean, React.Dispatch<React.SetStateAction<boolean>>] {
  const { active, setActive } = useContext(Context);
  return [
    active === name,
    (next) =>
      setActive((old) => {
        const enabled = typeof next === "function" ? next(old === name) : next;
        return enabled ? name : old === name ? null : old;
      }),
  ];
}
export function PanelSurface({
  children,
  label,
  className,
}: {
  children: React.ReactNode;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null),
    { setActive } = useContext(Context);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current
      ?.querySelector<HTMLElement>("button,select,input,[tabindex]")
      ?.focus({ preventScroll: true });
    const down = (e: PointerEvent) => {
      if (
        !ref.current?.contains(e.target as Node) &&
        !(e.target as HTMLElement).closest("[data-panel-trigger]")
      )
        setActive(null);
    };
    document.addEventListener("pointerdown", down);
    return () => {
      document.removeEventListener("pointerdown", down);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  return (
    <aside ref={ref} role="dialog" aria-label={label} className={className}>
      {children}
    </aside>
  );
}

export function useActiveGamePanel() {
  return useContext(Context).active;
}
