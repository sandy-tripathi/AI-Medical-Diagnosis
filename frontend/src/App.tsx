import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import PatientDashboard from './pages/patient/PatientDashboard';
import NewScan from './pages/patient/NewScan';
import ScanDetail from './pages/patient/ScanDetail';
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import PatientScans from './pages/doctor/PatientScans';
import ScanReview from './pages/doctor/ScanReview';

function AppRoutes() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-10 h-10 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <Navbar />
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={user ? <Navigate to={`/${user.role}/dashboard`} /> : <LoginPage />} />
        <Route path="/register" element={user ? <Navigate to={`/${user.role}/dashboard`} /> : <RegisterPage />} />

        {/* Patient Routes */}
        <Route path="/patient/dashboard" element={<ProtectedRoute role="patient"><PatientDashboard /></ProtectedRoute>} />
        <Route path="/patient/scan" element={<ProtectedRoute role="patient"><NewScan /></ProtectedRoute>} />
        <Route path="/patient/scan/:scanId" element={<ProtectedRoute role="patient"><ScanDetail /></ProtectedRoute>} />

        {/* Doctor Routes */}
        <Route path="/doctor/dashboard" element={<ProtectedRoute role="doctor"><DoctorDashboard /></ProtectedRoute>} />
        <Route path="/doctor/patient/:patientId/scans" element={<ProtectedRoute role="doctor"><PatientScans /></ProtectedRoute>} />
        <Route path="/doctor/scan/:scanId" element={<ProtectedRoute role="doctor"><ScanReview /></ProtectedRoute>} />

        {/* Default Redirect */}
        <Route path="*" element={<Navigate to={user ? `/${user.role}/dashboard` : '/login'} />} />
      </Routes>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#1e293b',
              color: '#f8fafc',
              fontSize: '14px',
              borderRadius: '12px',
              padding: '12px 16px',
            },
          }}
        />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
