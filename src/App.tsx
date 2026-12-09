import React, { useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChatPanel } from './components/ChatPanel';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { SosFloatingAndModal } from './components/SosModal';
import { ToastContainer } from './components/ui/SharedUI';
import { AppProvider, useApp } from './context/AppContext';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { AssistancePage } from './pages/AssistancePage';
import { CommunityPage } from './pages/CommunityPage';
import { ConfirmationPage } from './pages/ConfirmationPage';
import { DoctorBookingPage } from './pages/DoctorBookingPage';
import { FindCarePage } from './pages/FindCarePage';
import { HealthPassportPage } from './pages/HealthPassportPage';
import { HomePage } from './pages/HomePage';
import { ImpactAnalyticsPage } from './pages/ImpactAnalyticsPage';
import { MyRequestsPage } from './pages/MyRequestsPage';
import { ProviderDashboard } from './pages/ProviderDashboard';
import { VolunteerDashboard } from './pages/VolunteerDashboard';

function AppShell() {
  const location = useLocation();
  const { refreshNotifications } = useApp();

  useEffect(() => {
    refreshNotifications();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname, refreshNotifications]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar />
      <ToastContainer />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
          >
            <Routes location={location}>
              <Route path="/" element={<HomePage />} />
              <Route path="/care" element={<FindCarePage />} />
              <Route path="/care/doctor/:id" element={<DoctorBookingPage />} />
              <Route path="/appointments/:id/confirmation" element={<ConfirmationPage />} />
              <Route path="/appointments" element={<AppointmentsPage />} />
              <Route path="/assistance" element={<AssistancePage />} />
              <Route path="/my-requests" element={<MyRequestsPage />} />
              <Route path="/community" element={<CommunityPage />} />
              <Route path="/volunteer" element={<VolunteerDashboard />} />
              <Route path="/provider" element={<ProviderDashboard />} />
              <Route path="/profile" element={<HealthPassportPage />} />
              <Route path="/impact" element={<ImpactAnalyticsPage />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />
      <SosFloatingAndModal />
      <ChatPanel />
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </HashRouter>
  );
}
