"use client";

import type { ReactNode } from "react";

export type NavGroup = {
  key: string;
  label: string;
  icon: string;
  pages: string[];
};

export type ShellOrg = {
  id: string;
  name: string;
  role: string;
};

export function ApplicationHeader({
  brandTitle = "SupplyMind AI",
  brandSubtitle = "Operations console",
  locales,
  locale,
  onLocaleChange,
  orgs,
  org,
  onOrgChange,
  userName,
  roleLabel,
  busy,
  canRefresh,
  refreshLabel,
  onRefresh,
  logoutLabel,
  onLogout,
  menuOpen,
  onToggleMenu,
  showWorkspaceControls,
}: {
  brandTitle?: string;
  brandSubtitle?: string;
  locales: readonly (readonly [string, string])[];
  locale: string;
  onLocaleChange: (locale: string) => void;
  orgs?: ShellOrg[];
  org?: ShellOrg | null;
  onOrgChange?: (orgId: string) => void;
  userName?: string;
  roleLabel?: string;
  busy: boolean;
  canRefresh?: boolean;
  refreshLabel?: string;
  onRefresh?: () => void;
  logoutLabel?: string;
  onLogout?: () => void;
  menuOpen?: boolean;
  onToggleMenu?: () => void;
  showWorkspaceControls: boolean;
}) {
  return (
    <header className="ie-masthead">
      <div className="ie-masthead-inner">
        <div className="ie-masthead-left">
          <div className="brand ie-brand">
            <span className="brand-mark ie-brand-mark" aria-hidden="true">
              SM
            </span>
            <div className="ie-brand-text">
              <span className="ie-brand-title">{brandTitle}</span>
              <small className="ie-brand-sub">{brandSubtitle}</small>
            </div>
          </div>

          {showWorkspaceControls && orgs && onOrgChange && (
            <div className="ie-org-switcher">
              <label htmlFor="ie-org-select" className="ie-org-label">
                Organization
              </label>
              <select
                id="ie-org-select"
                aria-label="Organization"
                disabled={busy}
                value={org?.id ?? ""}
                onChange={(e) => onOrgChange(e.target.value)}
              >
                <option value="">Choose organization</option>
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="ie-masthead-right actions">
          {showWorkspaceControls && userName && (
            <div className="ie-account-chip">
              <span className="ie-account-name">{userName}</span>
              {roleLabel && <span className="ie-role-tag">{roleLabel}</span>}
            </div>
          )}

          <select
            className="ie-locale-select"
            aria-label="Language"
            value={locale}
            onChange={(e) => onLocaleChange(e.target.value)}
          >
            {locales.map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>

          {showWorkspaceControls && onRefresh && (
            <button
              type="button"
              className="secondary ie-masthead-btn"
              disabled={busy || !canRefresh}
              onClick={onRefresh}
            >
              {refreshLabel ?? "Refresh"}
            </button>
          )}

          {showWorkspaceControls && onLogout && (
            <button
              type="button"
              className="secondary ie-masthead-btn"
              disabled={busy}
              onClick={onLogout}
            >
              {logoutLabel ?? "Sign out"}
            </button>
          )}

          {showWorkspaceControls && onToggleMenu && (
            <button
              type="button"
              className="secondary mobile-nav-toggle ie-menu-btn"
              aria-expanded={Boolean(menuOpen)}
              onClick={onToggleMenu}
            >
              {menuOpen ? "Close" : "Menu"}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export function PrimaryNavigation({
  groups,
  activeGroupKey,
  allowed,
  labelFor,
  busy,
  hasOrg,
  onNavigate,
  onOpenProfile,
  menuOpen,
}: {
  groups: NavGroup[];
  activeGroupKey: string;
  allowed: (pageKey: string) => boolean;
  labelFor: (label: string) => string;
  busy: boolean;
  hasOrg: boolean;
  onNavigate: (pageKey: string) => void;
  onOpenProfile: () => void;
  menuOpen: boolean;
}) {
  return (
    <div className={`ie-primary-nav-wrap${menuOpen ? " ie-nav-open" : ""}`}>
      <div className="ie-primary-nav-inner">
        <nav aria-label="Main navigation" className="ie-primary-nav">
          {hasOrg ? (
            groups.map((g) => {
              const pages = g.pages.filter(allowed);
              if (!pages.length) return null;
              const isSelected = activeGroupKey === g.key;
              return (
                <button
                  type="button"
                  key={g.key}
                  className={isSelected ? "selected" : ""}
                  aria-current={isSelected ? "page" : undefined}
                  disabled={busy}
                  onClick={() => onNavigate(pages[0])}
                >
                  <span>{labelFor(g.label)}</span>
                </button>
              );
            })
          ) : (
            <button
              type="button"
              className="selected"
              onClick={onOpenProfile}
            >
              <span>Account &amp; organization</span>
            </button>
          )}
        </nav>
      </div>
    </div>
  );
}

export function SubNavBar({
  pages,
  activePage,
  labelFor,
  busy,
  onNavigate,
  extra,
}: {
  pages: string[];
  activePage: string;
  labelFor: (pageKey: string) => string;
  busy: boolean;
  onNavigate: (pageKey: string) => void;
  extra?: ReactNode;
}) {
  if (!pages.length) return null;
  return (
    <div className="ie-secondary-nav-wrap">
      <div className="ie-secondary-nav-inner">
        <nav className="section-tabs ie-secondary-nav" aria-label="Section pages">
          {pages.map((k) => {
            const isSelected = k === activePage;
            return (
              <button
                type="button"
                key={k}
                disabled={busy}
                aria-current={isSelected ? "page" : undefined}
                className={isSelected ? "selected" : ""}
                onClick={() => onNavigate(k)}
              >
                {labelFor(k)}
              </button>
            );
          })}
        </nav>
        {extra && <div className="ie-secondary-extra">{extra}</div>}
      </div>
    </div>
  );
}
