import React, { useEffect, useRef, useState } from 'react';
import { Bell, Menu, X, ChevronUp, ShieldCheck, Check } from 'lucide-react';
import { LoopXLogo } from './LoopXLogo';
import { useLoopX } from '../store/LoopXContext';
import type { PortalRole } from '../types';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  badgeTone?: 'secondary' | 'warning';
}

interface PortalShellProps {
  portal: PortalRole;
  onSwitchPortal: (role: PortalRole) => void;
  navLabel: string;
  navItems: NavItem[];
  activeNav: string;
  onSelectNav: (id: string) => void;
  sidebarTopSlot?: React.ReactNode;
  userInitials: string;
  userName: string;
  userRoleLabel: string;
  pageTitle: string;
  pageSubtitle: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

const PORTAL_META: { role: PortalRole; label: string; user: string; sub: string }[] = [
  { role: 'admin', label: 'LoopX Admin', user: 'Arjun Menon', sub: 'Super Admin · Bengaluru' },
  { role: 'finance', label: 'Finance Payroll', user: 'Meenakshi Iyer', sub: 'Finance Admin · LoopX' },
  { role: 'client', label: 'T11 Client Portal', user: 'Vikram Desai', sub: 'Client Admin · T11' },
  { role: 'employee', label: 'Employee Portal', user: 'Rajkumar Nair', sub: 'LX-EMP-001 · C2H' },
];

export function PortalShell({
  portal,
  onSwitchPortal,
  navLabel,
  navItems,
  activeNav,
  onSelectNav,
  sidebarTopSlot,
  userInitials,
  userName,
  userRoleLabel,
  pageTitle,
  pageSubtitle,
  headerActions,
  children,
}: PortalShellProps) {
  const { state, markNotificationsRead } = useLoopX();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const switcherRef = useRef<HTMLDivElement>(null);

  const portalNotifications = state.notifications.filter(
    (n) => n.portal === portal || n.portal === 'all'
  );
  const unreadCount = portalNotifications.filter((n) => !n.read).length;

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleToggleNotif = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && unreadCount > 0) {
      markNotificationsRead(portal);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface text-light-on-surface">
      {/* Persistent Left Navigation Rail */}
      <aside className="no-print w-full lg:w-64 shrink-0 bg-light-surface-container-lowest border-b lg:border-b-0 lg:border-r border-light-outline-variant flex flex-col justify-between lg:sticky lg:top-0 lg:h-screen">
        <div className="flex flex-col min-h-0 overflow-y-auto">
          {/* Brand Header */}
          <div className="px-6 py-4 border-b border-light-outline-variant flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSelectNav(navItems[0].id)}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded text-left"
              aria-label="LoopX Payroll Home"
            >
              <LoopXLogo />
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation"
              aria-expanded={mobileOpen}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded text-light-on-surface-variant hover:bg-light-surface-container"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {sidebarTopSlot && (
            <div className={`${mobileOpen ? 'block' : 'hidden'} lg:block px-4 pt-4 pb-1`}>
              {sidebarTopSlot}
            </div>
          )}

          {/* Primary Navigation */}
          <nav
            aria-label={navLabel}
            className={`${mobileOpen ? 'flex' : 'hidden'} lg:flex flex-col gap-1 p-4`}
          >
            {navItems.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectNav(item.id);
                    setMobileOpen(false);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded text-left transition-colors duration-150 ${
                    isActive
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="shrink-0">{item.icon}</span>
                    <span className="font-label text-label-lg whitespace-nowrap truncate">
                      {item.label}
                    </span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      role="status"
                      className={`inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full font-label text-label-sm tabular-nums ${
                        item.badgeTone === 'warning'
                          ? 'bg-warning-container text-on-warning-container'
                          : 'bg-light-secondary-container text-light-on-secondary-container'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Mobile portal switcher */}
            <div className="lg:hidden mt-3 pt-3 border-t border-light-outline-variant flex flex-col gap-1">
              <span className="px-3 pb-1 font-label text-label-sm text-light-on-surface-variant">
                Switch Portal Role
              </span>
              <div className="grid grid-cols-2 gap-1.5 px-1">
                {PORTAL_META.map((p) => (
                  <button
                    key={p.role}
                    type="button"
                    onClick={() => {
                      onSwitchPortal(p.role);
                      setMobileOpen(false);
                    }}
                    className={`px-2.5 py-2 rounded text-left font-label text-label-sm transition-colors ${
                      p.role === portal
                        ? 'bg-light-primary-container text-light-on-primary'
                        : 'bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </nav>
        </div>

        {/* Organization & Role Footer + Switcher */}
        <div
          ref={switcherRef}
          className="hidden lg:block p-4 border-t border-light-outline-variant relative shrink-0"
        >
          {switcherOpen && (
            <div
              role="menu"
              aria-label="Switch Portal Role"
              className="absolute bottom-[calc(100%-8px)] left-4 right-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-xl p-1.5 flex flex-col gap-0.5 z-40"
            >
              <div className="px-2.5 py-1.5 border-b border-light-outline-variant mb-1 flex items-center gap-1.5 text-light-on-surface-variant">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="font-label text-label-sm">Switch Portal View</span>
              </div>
              {PORTAL_META.map((p) => {
                const selected = p.role === portal;
                return (
                  <button
                    key={p.role}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSwitchPortal(p.role);
                      setSwitcherOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded text-left flex items-center justify-between gap-2 transition-colors ${
                      selected
                        ? 'bg-light-surface-container text-light-primary'
                        : 'hover:bg-light-surface-container-low text-light-on-surface'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-label text-label-sm truncate">{p.label}</p>
                      <p className="font-body text-[11px] text-light-on-surface-variant truncate">
                        {p.user}
                      </p>
                    </div>
                    {selected && <Check className="w-4 h-4 text-light-primary shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => setSwitcherOpen((v) => !v)}
            aria-expanded={switcherOpen}
            aria-label="Switch portal role"
            className="w-full p-3 rounded bg-light-surface-container-low hover:bg-light-surface-container flex items-center justify-between gap-2 text-left transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <span className="font-label text-label-sm">{userInitials}</span>
              </div>
              <div className="min-w-0">
                <p className="font-label text-label-sm text-light-on-surface truncate">
                  {userName}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                  {userRoleLabel}
                </p>
              </div>
            </div>
            <ChevronUp
              className={`w-4 h-4 text-light-on-surface-variant shrink-0 transition-transform ${
                switcherOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="no-print bg-light-surface-container-lowest border-b border-light-outline-variant px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-headline text-headline-lg text-light-on-surface">{pageTitle}</h1>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
              {pageSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {/* Compact Desktop Role Quick-Switcher */}
            <div className="hidden md:inline-flex items-center gap-0.5 p-1 rounded bg-light-surface-container-low mr-1">
              {PORTAL_META.map((p) => {
                const active = p.role === portal;
                const shortLabel =
                  p.role === 'admin'
                    ? 'Admin'
                    : p.role === 'finance'
                      ? 'Finance'
                      : p.role === 'client'
                        ? 'T11 Client'
                        : 'Employee';
                return (
                  <button
                    key={p.role}
                    type="button"
                    onClick={() => onSwitchPortal(p.role)}
                    className={`px-2.5 py-1.5 rounded font-label text-label-sm whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={handleToggleNotif}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-full text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span
                    className="absolute top-2 right-2 w-2 h-2 rounded-full bg-brand-orange"
                    aria-hidden="true"
                  />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-light-outline-variant flex items-center justify-between">
                    <span className="font-title text-label-lg text-light-on-surface">
                      Notifications
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      {portalNotifications.length} updates
                    </span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-light-outline-variant">
                    {portalNotifications.length === 0 ? (
                      <p className="p-4 text-center font-body text-body-sm text-light-on-surface-variant">
                        You are all caught up.
                      </p>
                    ) : (
                      portalNotifications.map((n) => (
                        <div key={n.id} className="p-3.5 hover:bg-light-surface-container-low">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-label text-label-sm text-light-on-surface">
                              {n.title}
                            </p>
                            <span className="font-body text-[11px] text-light-on-surface-variant whitespace-nowrap">
                              {n.timestamp}
                            </span>
                          </div>
                          <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                            {n.description}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {headerActions}
          </div>
        </header>

        {/* Dashboard Content */}
        <main className="flex-1 p-6 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
