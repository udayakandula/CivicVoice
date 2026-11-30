import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './components/common/AdminLayout.jsx';
import { Layout } from './components/common/Layout.jsx';
import { ProtectedRoute } from './components/common/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { NotificationProvider } from './context/NotificationContext.jsx';
import { FacilitiesModule } from './modules/FacilitiesModule.jsx';
import { RoadModule } from './modules/RoadModule.jsx';
import { SanitationModule } from './modules/SanitationModule.jsx';
import { StreetlightModule } from './modules/StreetlightModule.jsx';
import { TransportModule } from './modules/TransportModule.jsx';
import { WaterModule } from './modules/WaterModule.jsx';
import { CitizenDashboard } from './pages/CitizenDashboard.jsx';
import { ComplaintDetailPage } from './pages/ComplaintDetailPage.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { PrivacyPage } from './pages/PrivacyPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { AdminAuditPage } from './pages/admin/AdminAuditPage.jsx';
import { AdminComplaintDetailPage } from './pages/admin/AdminComplaintDetailPage.jsx';
import { AdminComplaintsPage } from './pages/admin/AdminComplaintsPage.jsx';
import { AdminDatasetsPage } from './pages/admin/AdminDatasetsPage.jsx';
import { AdminOrganizationPage } from './pages/admin/AdminOrganizationPage.jsx';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage.jsx';

export function AppRoutes() {
  return (
    <Routes>
      {/* Citizen & Public Routes */}
      <Route path="/" element={<Layout><LandingPage /></Layout>} />
      <Route path="/login" element={<Layout><LoginPage /></Layout>} />
      <Route path="/register" element={<Layout><RegisterPage /></Layout>} />
      <Route path="/admin/login" element={<Layout><LoginPage adminMode /></Layout>} />
      <Route path="/privacy" element={<Layout><PrivacyPage /></Layout>} />

      {/* Six Service Modules */}
      <Route path="/services/roads" element={<Layout><RoadModule /></Layout>} />
      <Route path="/services/water" element={<Layout><WaterModule /></Layout>} />
      <Route path="/services/sanitation" element={<Layout><SanitationModule /></Layout>} />
      <Route path="/services/streetlights" element={<Layout><StreetlightModule /></Layout>} />
      <Route path="/services/transport" element={<Layout><TransportModule /></Layout>} />
      <Route path="/services/facilities" element={<Layout><FacilitiesModule /></Layout>} />

      {/* Protected Citizen Routes */}
      <Route
        path="/dashboard"
        element={
          <Layout>
            <ProtectedRoute>
              <CitizenDashboard />
            </ProtectedRoute>
          </Layout>
        }
      />
      <Route
        path="/complaints/:id"
        element={
          <Layout>
            <ProtectedRoute>
              <ComplaintDetailPage />
            </ProtectedRoute>
          </Layout>
        }
      />

      {/* Protected Admin Portal Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout>
              <AdminOverviewPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/complaints"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout>
              <AdminComplaintsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/complaints/:id"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout>
              <AdminComplaintDetailPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/organization"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout>
              <AdminOrganizationPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/datasets"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout>
              <AdminDatasetsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/audit"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout>
              <AdminAuditPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <NotificationProvider>
            <AppRoutes />
          </NotificationProvider>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
