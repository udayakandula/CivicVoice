import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProtectedRoute } from '../components/common/ProtectedRoute.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { NotificationProvider } from '../context/NotificationContext.jsx';
import { TransportModule } from '../modules/TransportModule.jsx';
import { WaterModule } from '../modules/WaterModule.jsx';
import { CitizenDashboard } from '../pages/CitizenDashboard.jsx';

describe('CivicVoice Dashboards, Role Guards & Service Modules', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('blocks a standard citizen from ProtectedRoute requireAdmin', async () => {
    global.fetch = vi.fn(async (url) => {
      if (String(url).includes('/auth/me')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            data: { user: { id: 'u1', name: 'Citizen', role: 'citizen' }, csrfToken: 't1' },
          }),
        };
      }
      return { ok: true, status: 200, json: async () => ({ success: true, data: { notifications: [], unreadCount: 0 } }) };
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <LanguageProvider>
          <AuthProvider>
            <NotificationProvider>
              <Routes>
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireAdmin>
                      <div>Secret Admin Console</div>
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </NotificationProvider>
          </AuthProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/403 — Access Denied/i)).toBeInTheDocument();
    });
    expect(screen.queryByText('Secret Admin Console')).not.toBeInTheDocument();
  });

  it('renders CitizenDashboard complaints and nearby map cleanly', async () => {
    global.fetch = vi.fn(async (url) => {
      const path = String(url);
      if (path.includes('/auth/me')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            data: { user: { id: 'u1', name: 'Ramesh', role: 'citizen' }, csrfToken: 't1' },
          }),
        };
      }
      if (path.includes('/complaints/my')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            data: {
              complaints: [
                {
                  complaintId: 'CV-2026-00001',
                  category: 'ROAD',
                  title: 'Test Pothole',
                  description: 'Road hazard near gate',
                  addressText: 'Madhapur',
                  status: 'Submitted',
                  priority: 'High',
                  createdAt: new Date().toISOString(),
                },
              ],
              pagination: { page: 1, totalPages: 1, total: 1 },
            },
          }),
        };
      }
      if (path.includes('/complaints/nearby')) {
        return { ok: true, status: 200, json: async () => ({ success: true, data: { complaints: [] } }) };
      }
      if (path.includes('/voice/capabilities')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            data: { ai: { geminiConfigured: false }, speech: { cloudConfigured: false } },
          }),
        };
      }
      return { ok: true, status: 200, json: async () => ({ success: true, data: { notifications: [], unreadCount: 0 } }) };
    });

    render(
      <MemoryRouter>
        <LanguageProvider>
          <AuthProvider>
            <NotificationProvider>
              <CitizenDashboard />
            </NotificationProvider>
          </AuthProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('CV-2026-00001')).toBeInTheDocument();
      expect(screen.getByText('Test Pothole')).toBeInTheDocument();
    });
  });

  it('displays verified Water schedules and honest empty notice on unavailable Transport routes', async () => {
    global.fetch = vi.fn(async (url) => {
      const path = String(url);
      if (path.includes('/water/schedules')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            data: {
              schedules: [
                {
                  _id: 'w1',
                  wardCode: 'WARD-104',
                  areaName: 'Madhapur',
                  zone: 'West',
                  supplyDays: ['Monday', 'Wednesday'],
                  startTime: '06:00 AM',
                  endTime: '08:30 AM',
                  pressureLevel: 'Normal',
                  tankerHelpline: '155313',
                  verifiedSource: 'HMWSSB Supply Roster (Demo Seed)',
                  isDemo: true,
                },
              ],
              dataNotice: 'Verified municipal dataset.',
            },
          }),
        };
      }
      if (path.includes('/transport/routes')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            data: {
              routes: [],
              dataNotice: 'No verified transport routes matched your search. Unverified routes are never generated.',
            },
          }),
        };
      }
      if (path.includes('/transport/stops')) {
        return { ok: true, status: 200, json: async () => ({ success: true, data: { stops: [] } }) };
      }
      return { ok: false, status: 401, json: async () => ({ success: false }) };
    });

    render(
      <MemoryRouter>
        <LanguageProvider>
          <AuthProvider>
            <NotificationProvider>
              <WaterModule />
              <TransportModule />
            </NotificationProvider>
          </AuthProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/HMWSSB Supply Roster/i)).toBeInTheDocument();
      expect(screen.getByText(/Unverified routes are never generated/i)).toBeInTheDocument();
    });
  });
});
