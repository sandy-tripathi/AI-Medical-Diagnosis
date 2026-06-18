import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Activity, LogOut, User, Stethoscope, LayoutDashboard } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <header className="bg-white/80 backdrop-blur-lg shadow-sm sticky top-0 z-50 border-b border-slate-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="bg-gradient-to-br from-teal-500 to-emerald-600 p-2 rounded-xl shadow-sm group-hover:shadow-md transition-shadow">
            <Activity className="text-white w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold bg-gradient-to-r from-teal-700 to-emerald-600 bg-clip-text text-transparent tracking-tight">
            MEDAI
          </h1>
        </Link>

        <nav className="flex items-center gap-2">
          {user.role === 'patient' ? (
            <>
              <Link
                to="/patient/dashboard"
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-all"
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
              <Link
                to="/patient/scan"
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-gradient-to-r from-teal-500 to-emerald-600 rounded-lg hover:shadow-md transition-all"
              >
                <Activity className="w-4 h-4" />
                New Scan
              </Link>
            </>
          ) : (
            <Link
              to="/doctor/dashboard"
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-all"
            >
              <Stethoscope className="w-4 h-4" />
              Dashboard
            </Link>
          )}

          <div className="ml-2 pl-2 border-l border-slate-200 flex items-center gap-2">
            <div className="flex items-center gap-2 px-2 py-1.5 bg-slate-50 rounded-lg">
              <div className={`p-1 rounded-md ${user.role === 'doctor' ? 'bg-purple-100' : 'bg-teal-100'}`}>
                {user.role === 'doctor' ? (
                  <Stethoscope className="w-3.5 h-3.5 text-purple-600" />
                ) : (
                  <User className="w-3.5 h-3.5 text-teal-600" />
                )}
              </div>
              <div className="hidden sm:block">
                <p className="text-xs font-semibold text-slate-700 leading-tight">{user.full_name}</p>
                <p className="text-[10px] text-slate-400 capitalize">{user.role}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
