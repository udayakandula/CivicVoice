import {
  BarChart3,
  Building2,
  ClipboardList,
  Database,
  FileSearch,
  Home,
  LogOut,
  Menu,
  Shield,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Analytics Overview', icon: BarChart3, end: true },
  { to: '/admin/complaints', label: 'Complaints Queue', icon: ClipboardList },
  { to: '/admin/organization', label: 'Departments & Staff', icon: Building2 },
  { to: '/admin/datasets', label: 'Verified Datasets', icon: Database },
  { to: '/admin/audit', label: 'Immutable Audit Log', icon: FileSearch },
];

export function AdminLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition min-h-[44px] ${
      isActive
        ? 'bg-civic-teal text-white shadow-sm'
        : 'text-slate-200 hover:bg-navy-800 hover:text-white'
    }`;

  return (
    <div className="flex min-h-screen bg-slate-100 text-navy-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-navy-950 text-white lg:flex">
        <div className="flex items-center gap-2.5 border-b border-navy-800 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-civic-teal">
            <Shield className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="block font-bold">CivicVoice Admin</span>
            <span className="block text-xs text-teal-300 uppercase">{user?.role}</span>
          </div>
        </div>

        <nav aria-label="Admin sidebar navigation" className="flex-1 space-y-1.5 p-3">
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-navy-800 p-3">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:bg-navy-800 hover:text-white"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Public Citizen Portal</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-300 hover:bg-navy-800"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-navy-950 p-4 text-white">
            <div className="mb-4 flex items-center justify-between border-b border-navy-800 pb-3">
              <span className="font-bold">CivicVoice Admin</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close admin menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1.5">
              {ADMIN_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={linkClass}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-4 flex items-center gap-2 rounded-xl bg-navy-800 px-3.5 py-3 text-sm font-semibold text-rose-300"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin sidebar"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-bold text-navy-900 sm:text-lg">
                Civic Operations Console
              </h1>
              <p className="text-xs text-slate-500">
                Signed in as {user?.name} ({user?.role})
              </p>
            </div>
          </div>
          <Link to="/" className="civic-btn-secondary px-3 py-2 text-sm min-h-[40px]">
            Citizen Site
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
