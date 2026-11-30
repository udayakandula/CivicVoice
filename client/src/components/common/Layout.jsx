import {
  Bell,
  Contrast,
  Globe,
  LogOut,
  Menu,
  Mic,
  ShieldCheck,
  Type,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { OfflineBanner } from './States.jsx';

export function Layout({ children }) {
  const {
    language,
    setLanguage,
    languages,
    t,
    largeText,
    setLargeText,
    highContrast,
    setHighContrast,
  } = useLanguage();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [online, setOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition min-h-[40px] inline-flex items-center ${
      isActive
        ? 'bg-civic-teal text-white'
        : 'text-slate-100 hover:bg-navy-800 hover:text-white'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-navy-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-civic-teal focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      <OfflineBanner online={online} />

      <header className="sticky top-0 z-40 border-b border-navy-800 bg-navy-900 text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 focus-visible:rounded-lg">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-civic-teal text-white shadow">
              <Mic className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-lg font-extrabold tracking-tight">{t.appName}</span>
              <span className="hidden text-[11px] text-teal-200 sm:block">{t.tagline}</span>
            </div>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
            <NavLink to="/" end className={navLinkClass}>
              {t.nav.home}
            </NavLink>
            <NavLink to="/services/roads" className={navLinkClass}>
              {t.nav.services}
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/dashboard" className={navLinkClass}>
                {t.nav.dashboard}
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                {t.nav.admin}
              </NavLink>
            )}
            <NavLink to="/privacy" className={navLinkClass}>
              {t.nav.privacy}
            </NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1 rounded-xl border border-navy-700 bg-navy-950/60 p-1 sm:flex">
              <Globe className="ml-1.5 h-4 w-4 text-teal-300" aria-hidden="true" />
              <label htmlFor="header-lang" className="sr-only">
                Select language
              </label>
              <select
                id="header-lang"
                aria-label="Select language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-transparent px-1.5 py-1 text-sm font-semibold text-white focus:outline-none"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code} className="text-navy-900">
                    {lang.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setLargeText((v) => !v)}
              aria-pressed={largeText}
              title={t.accessibility.largeText}
              aria-label={t.accessibility.largeText}
              className={`hidden h-10 w-10 items-center justify-center rounded-xl border transition sm:inline-flex ${
                largeText
                  ? 'border-teal-300 bg-civic-teal text-white'
                  : 'border-navy-700 bg-navy-800 text-slate-200 hover:bg-navy-700'
              }`}
            >
              <Type className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setHighContrast((v) => !v)}
              aria-pressed={highContrast}
              title={t.accessibility.highContrast}
              aria-label={t.accessibility.highContrast}
              className={`hidden h-10 w-10 items-center justify-center rounded-xl border transition sm:inline-flex ${
                highContrast
                  ? 'border-teal-300 bg-civic-teal text-white'
                  : 'border-navy-700 bg-navy-800 text-slate-200 hover:bg-navy-700'
              }`}
            >
              <Contrast className="h-4 w-4" aria-hidden="true" />
            </button>

            {isAuthenticated && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label={`Notifications (${unreadCount} unread)`}
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-navy-700 bg-navy-800 text-white hover:bg-navy-700"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-bold">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div
                    role="region"
                    aria-label="Citizen Notifications"
                    className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 text-navy-900 shadow-xl sm:w-96"
                  >
                    <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-sm font-bold">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-xs font-semibold text-civic-teal hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-sm text-slate-500">
                        No status notifications yet.
                      </p>
                    ) : (
                      <ul className="max-h-72 space-y-2 overflow-y-auto">
                        {notifications.map((n) => (
                          <li
                            key={n._id}
                            className={`rounded-xl border p-2.5 text-sm ${
                              n.read
                                ? 'border-slate-100 bg-slate-50'
                                : 'border-teal-200 bg-teal-50/70'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                to={n.complaintId ? `/complaints/${n.complaintId}` : '/dashboard'}
                                onClick={() => {
                                  if (!n.read) markRead(n._id);
                                  setNotifOpen(false);
                                }}
                                className="font-semibold text-navy-900 hover:text-civic-teal"
                              >
                                {n.title}
                              </Link>
                              {!n.read && (
                                <button
                                  type="button"
                                  onClick={() => markRead(n._id)}
                                  className="shrink-0 text-xs font-medium text-civic-teal hover:underline"
                                >
                                  Read
                                </button>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            {isAuthenticated ? (
              <div className="hidden items-center gap-2 sm:flex">
                <span className="max-w-[140px] truncate text-sm font-medium text-teal-100">
                  {user?.name}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-navy-600 bg-navy-800 px-3 py-2 text-sm font-semibold text-white hover:bg-navy-700"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{t.nav.logout}</span>
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to="/login"
                  className="rounded-xl border border-navy-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-navy-800"
                >
                  {t.nav.login}
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-civic-teal px-3.5 py-2 text-sm font-semibold text-white hover:bg-civic-tealDark"
                >
                  {t.nav.register}
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-navy-700 bg-navy-800 lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-navy-800 bg-navy-950 px-4 py-4 lg:hidden">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <select
                aria-label="Mobile language selector"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="rounded-lg border border-navy-700 bg-navy-800 px-3 py-2 text-sm font-semibold text-white"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeLabel}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setLargeText((v) => !v)}
                className="rounded-lg border border-navy-700 bg-navy-800 px-3 py-2 text-xs font-semibold text-white"
              >
                {t.accessibility.largeText}
              </button>
              <button
                type="button"
                onClick={() => setHighContrast((v) => !v)}
                className="rounded-lg border border-navy-700 bg-navy-800 px-3 py-2 text-xs font-semibold text-white"
              >
                {t.accessibility.highContrast}
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-base font-semibold hover:bg-navy-800"
              >
                {t.nav.home}
              </Link>
              <Link
                to="/services/roads"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-base font-semibold hover:bg-navy-800"
              >
                {t.nav.services}
              </Link>
              {isAuthenticated && (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-base font-semibold hover:bg-navy-800"
                >
                  {t.nav.dashboard}
                </Link>
              )}
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-base font-semibold hover:bg-navy-800"
                >
                  {t.nav.admin}
                </Link>
              )}
              <Link
                to="/privacy"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-base font-semibold hover:bg-navy-800"
              >
                {t.nav.privacy}
              </Link>

              <div className="mt-2 flex gap-2 border-t border-navy-800 pt-3">
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full rounded-xl bg-navy-800 py-2.5 text-center font-semibold text-white"
                  >
                    {t.nav.logout}
                  </button>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 rounded-xl border border-navy-700 py-2.5 text-center font-semibold"
                    >
                      {t.nav.login}
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 rounded-xl bg-civic-teal py-2.5 text-center font-semibold text-white"
                    >
                      {t.nav.register}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-navy-950 text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
          <div>
            <div className="flex items-center gap-2 text-white">
              <ShieldCheck className="h-5 w-5 text-civic-teal" aria-hidden="true" />
              <span className="text-lg font-bold">CivicVoice</span>
            </div>
            <p className="mt-2 text-sm text-slate-400">
              {t.tagline} Accessible voice-first civic infrastructure reporting for Indian cities in Telugu, Hindi, and English.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Services</h3>
            <ul className="mt-3 space-y-1.5 text-sm">
              <li><Link to="/services/roads" className="hover:text-teal-300">Road Infrastructure</Link></li>
              <li><Link to="/services/water" className="hover:text-teal-300">Water Services</Link></li>
              <li><Link to="/services/sanitation" className="hover:text-teal-300">Sanitation</Link></li>
              <li><Link to="/services/streetlights" className="hover:text-teal-300">Streetlights</Link></li>
              <li><Link to="/services/transport" className="hover:text-teal-300">Public Transport</Link></li>
              <li><Link to="/services/facilities" className="hover:text-teal-300">Public Facilities</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Trust & Access</h3>
            <ul className="mt-3 space-y-1.5 text-sm">
              <li><Link to="/privacy" className="hover:text-teal-300">Privacy & Data Deletion</Link></li>
              <li><Link to="/login" className="hover:text-teal-300">Citizen Sign In</Link></li>
              <li><Link to="/admin/login" className="hover:text-teal-300">Admin Portal Login</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-navy-900 py-4 text-center text-xs text-slate-400">
          CivicVoice Civic-Tech Platform &bull; Seeded datasets are clearly labelled as Demo Data.
        </div>
      </footer>
    </div>
  );
}
