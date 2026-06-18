import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import ScanCard from '../../components/ScanCard';
import { motion } from 'framer-motion';
import { Activity, User, Calendar, FileText, Plus, Edit3, Check } from 'lucide-react';
import toast from 'react-hot-toast';

type Scan = {
  id: string;
  image_url: string;
  predictions: { label: string; confidence: number }[];
  domain: string;
  status: 'pending' | 'approved' | 'rejected';
  symptoms?: string;
  doctor_name?: string;
  created_at: string;
};

export default function PatientDashboard() {
  const { user } = useAuth();
  const [scans, setScans] = useState<Scan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState({
    full_name: user?.full_name || '',
    age: user?.age?.toString() || '',
    gender: user?.gender || '',
    medical_history: user?.medical_history || '',
  });

  useEffect(() => {
    fetchScans();
  }, []);

  const fetchScans = async () => {
    try {
      const res = await api.get('/api/patient/scans');
      setScans(res.data.scans);
    } catch (err) {
      toast.error('Failed to load scans');
    } finally {
      setIsLoading(false);
    }
  };

  const handleProfileSave = async () => {
    try {
      await api.put('/api/patient/profile', {
        full_name: profile.full_name || undefined,
        age: profile.age ? parseInt(profile.age) : undefined,
        gender: profile.gender || undefined,
        medical_history: profile.medical_history || undefined,
      });
      toast.success('Profile updated!');
      setIsEditing(false);
    } catch (err) {
      toast.error('Failed to update profile');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
      >
        <div className="bg-gradient-to-r from-teal-500 to-emerald-600 px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="bg-white/20 backdrop-blur-sm p-3 rounded-xl">
              <User className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{user?.full_name}</h2>
              <p className="text-teal-100 text-sm">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={() => isEditing ? handleProfileSave() : setIsEditing(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 backdrop-blur-sm text-white text-sm font-medium rounded-lg hover:bg-white/30 transition"
          >
            {isEditing ? <><Check className="w-4 h-4" /> Save</> : <><Edit3 className="w-4 h-4" /> Edit</>}
          </button>
        </div>
        <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
            <Calendar className="w-5 h-5 text-teal-600" />
            <div>
              <p className="text-xs text-slate-400 font-medium">Age</p>
              {isEditing ? (
                <input
                  type="number"
                  value={profile.age}
                  onChange={(e) => setProfile({ ...profile, age: e.target.value })}
                  className="text-sm font-semibold text-slate-800 bg-transparent border-b border-teal-300 focus:outline-none w-20"
                />
              ) : (
                <p className="text-sm font-semibold text-slate-800">{user?.age || 'Not set'}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
            <User className="w-5 h-5 text-teal-600" />
            <div>
              <p className="text-xs text-slate-400 font-medium">Gender</p>
              {isEditing ? (
                <select
                  value={profile.gender}
                  onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                  className="text-sm font-semibold text-slate-800 bg-transparent border-b border-teal-300 focus:outline-none"
                >
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              ) : (
                <p className="text-sm font-semibold text-slate-800 capitalize">{user?.gender || 'Not set'}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
            <FileText className="w-5 h-5 text-teal-600" />
            <div className="flex-1">
              <p className="text-xs text-slate-400 font-medium">Medical History</p>
              {isEditing ? (
                <input
                  value={profile.medical_history}
                  onChange={(e) => setProfile({ ...profile, medical_history: e.target.value })}
                  className="text-sm font-semibold text-slate-800 bg-transparent border-b border-teal-300 focus:outline-none w-full"
                  placeholder="Enter history..."
                />
              ) : (
                <p className="text-sm font-semibold text-slate-800 line-clamp-1">
                  {user?.medical_history || 'None recorded'}
                </p>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Scans Section */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-2xl font-bold text-slate-800">My Scans</h3>
            <p className="text-sm text-slate-500 mt-1">{scans.length} scan{scans.length !== 1 ? 's' : ''} total</p>
          </div>
          <Link
            to="/patient/scan"
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-teal-200/50 transition-all text-sm"
          >
            <Plus className="w-4 h-4" />
            New Scan
          </Link>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin" />
          </div>
        ) : scans.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20 bg-white rounded-2xl border border-slate-200"
          >
            <Activity className="w-16 h-16 text-slate-200 mx-auto mb-4" />
            <h4 className="text-lg font-semibold text-slate-600 mb-2">No scans yet</h4>
            <p className="text-sm text-slate-400 mb-6">Upload your first chest X-ray to get started</p>
            <Link
              to="/patient/scan"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all text-sm"
            >
              <Plus className="w-4 h-4" />
              Upload First Scan
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {scans.map((scan) => (
              <ScanCard
                key={scan.id}
                {...scan}
                linkTo={`/patient/scan/${scan.id}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
