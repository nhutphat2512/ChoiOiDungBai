import { normalizeCmsSearch } from "../../utils/resourceFilters.ts";
import { allowCmsNavigation } from "../../utils/cmsNavigation.ts";
import React, { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  House,
  BookOpen,
  Info,
  Images,
  ShoppingBag,
  Layers,
  Gamepad2,
  Palette,
  Users,
  Link,
  Newspaper,
  Contact,
  Settings,
  Shield,
  Database,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Search,
} from "lucide-react";
export type AdminNavItem = {
  id: string;
  label: string;
  group: string;
  count?: number;
};
const icons: Record<string, typeof House> = {
  updates: Newspaper,
  subtitles: BookOpen,
  analytics: LayoutDashboard,
  users: Users,
  audit: BookOpen,
  overview: LayoutDashboard,
  "hero-cms": House,
  "heritage-cms": BookOpen,
  "project-cms": Info,
  "gallery-cms": Images,
  "merch-cms": ShoppingBag,
  "game-resources": Layers,
  "game-cms": Gamepad2,
  pubs: Palette,
  characters: Users,
  "quick-add": Link,
  posts: Newspaper,
  profile: Contact,
  operations: Settings,
  security: Shield,
  system: Database,
};
export function filterAdminNavigation(items: AdminNavItem[], query: string) {
  const q = normalizeCmsSearch(query.trim());
  return items.filter((i) =>
    normalizeCmsSearch(i.label + " " + i.group).includes(q),
  );
}
export function AdminShell({
  items,
  active,
  collapsed,
  onCollapse,
  onSelect,
  onLogout,
  children,
}: {
  items: AdminNavItem[];
  active: string;
  collapsed: boolean;
  onCollapse: () => void;
  onSelect: (id: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const [drawer, setDrawer] = useState(false),
    [query, setQuery] = useState("");
  const toggle = useRef<HTMLButtonElement>(null),
    aside = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!drawer) return;
    const previous = document.activeElement as HTMLElement | null;
    aside.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setDrawer(false);
      }
      if (e.key === "Tab") {
        const nodes = Array.from(
          aside.current?.querySelectorAll<HTMLElement>(
            'button,input,[tabindex="0"]',
          ) || [],
        ).filter((n) => n.offsetParent !== null);
        const first = nodes[0],
          last = nodes.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("keydown", key, true);
      (toggle.current || previous)?.focus();
    };
  }, [drawer]);
  const filtered = filterAdminNavigation(items, query),
    selected = items.find((i) => i.id === active);
  return (
    <div className="cms-shell" data-collapsed={collapsed} data-drawer={drawer}>
      {drawer && (
        <button
          className="cms-drawer-backdrop"
          aria-label="Đóng menu quản trị"
          onClick={() => setDrawer(false)}
        />
      )}
      <aside ref={aside} className="cms-sidebar" aria-label="Điều hướng CMS">
        <div className="cms-sidebar-brand">
          <span className="cms-brand-monogram">C</span>
          <div className="cms-expanded">
            <strong>CHÒI ƠI ĐÚNG BÀI</strong>
            <small>Không gian quản trị</small>
          </div>
          <button
            className="cms-icon-button cms-drawer-close"
            aria-label="Đóng menu"
            onClick={() => setDrawer(false)}
          >
            <X size={18} />
          </button>
        </div>
        <label className="cms-nav-search cms-expanded">
          <Search size={16} />
          <input
            placeholder="Tìm mục quản lý…"
            aria-label="Tìm mục quản lý"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <nav>
          {filtered.map((item, index) => {
            const Icon = icons[item.id] || Settings;
            return (
              <React.Fragment key={item.id}>
                {(index === 0 || filtered[index - 1].group !== item.group) && (
                  <p className="cms-nav-group cms-expanded">{item.group}</p>
                )}
                <button
                  className="cms-nav-item"
                  aria-current={item.id === active ? "page" : undefined}
                  title={item.label}
                  aria-label={item.label}
                  onClick={() => {
                    void allowCmsNavigation().then((ok) => {
                      if (ok) {
                        onSelect(item.id);
                        setDrawer(false);
                      }
                    });
                  }}
                >
                  <Icon size={19} aria-hidden="true" />
                  <span className="cms-expanded cms-nav-label">
                    {item.label}
                  </span>
                  {item.count !== undefined && (
                    <span className="cms-expanded cms-nav-count">
                      {item.count}
                    </span>
                  )}
                </button>
              </React.Fragment>
            );
          })}
          {!filtered.length && (
            <p className="cms-expanded">Không tìm thấy mục phù hợp.</p>
          )}
        </nav>
        <footer>
          <button
            className="cms-nav-item cms-logout"
            title="Đăng xuất"
            aria-label="Đăng xuất"
            onClick={() =>
              void allowCmsNavigation().then((ok) => {
                if (ok) onLogout();
              })
            }
          >
            <LogOut size={19} />
            <span className="cms-expanded">Đăng xuất</span>
          </button>
        </footer>
      </aside>
      <header className="cms-topbar">
        <button
          ref={toggle}
          className="cms-icon-button cms-mobile-toggle"
          aria-label="Mở menu quản trị"
          aria-expanded={drawer}
          onClick={() => setDrawer(true)}
        >
          <Menu size={20} />
        </button>
        <button
          className="cms-icon-button cms-desktop-toggle"
          aria-label={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
          aria-expanded={!collapsed}
          onClick={() => {
            setQuery("");
            onCollapse();
          }}
        >
          {collapsed ? (
            <PanelLeftOpen size={20} />
          ) : (
            <PanelLeftClose size={20} />
          )}
        </button>
        <div>
          <span className="cms-breadcrumb">QUẢN TRỊ / {selected?.group}</span>
          <h1>{selected?.label}</h1>
        </div>
        <span className="cms-session-badge">Phiên Admin</span>
      </header>
      <main className="cms-workspace admin-content" key={active}>
        {children}
      </main>
    </div>
  );
}
