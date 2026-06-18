import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, Activity, Stethoscope, Clock, ChevronRight } from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

type Patient = {
  id: string;
  full_name: string;
  email: string;
  age?: number;
  gender?: string;
  scan_count: number;
  latest_scan: string;
};

export default function DoctorDashboard() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      const res = await api.get('/api/doctor/patients');
      setPatients(res.data.patients);
    } catch (err) {
      toast.error('Failed to load patients');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-gradient-to-br from-purple-500 to-indigo-600 p-2.5 rounded-xl shadow-sm">
            <Stethoscope className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900">Doctor Dashboard</h2>
        </div>
        <p className="text-slate-500 ml-14">Review patient scans and provide medical insights</p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4">
          <div className="bg-purple-50 p-3 rounded-xl">
            <Users className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{patients.length}</p>
            <p className="text-xs text-slate-400 font-medium">Total Patients</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4">
          <div className="bg-teal-50 p-3 rounded-xl">
            <Activity className="w-5 h-5 text-teal-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">
              {patients.reduce((sum, p) => sum + p.scan_count, 0)}
            </p>
            <p className="text-xs text-slate-400 font-medium">Total Scans</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4">
          <div className="bg-amber-50 p-3 rounded-xl">
            <Clock className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">
              {patients.length > 0
                ? new Date(patients[0].latest_scan).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                : '—'}
            </p>
            <p className="text-xs text-slate-400 font-medium">Last Activity</p>
          </div>
        </div>
      </div>

      {/* Patient List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-800">Patients</h3>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
          </div>
        ) : patients.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No patients have uploaded scans yet</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {patients.map((patient, i) => (
              <motion.div
                key={patient.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  to={`/doctor/patient/${patient.id}/scans`}
                  className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition group"
                >
                  <div className="bg-gradient-to-br from-purple-100 to-indigo-100 p-2.5 rounded-xl">
                    <Users className="w-5 h-5 text-purple-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{patient.full_name}</p>
                    <p className="text-xs text-slate-400 truncate">{patient.email}</p>
                  </div>
                  <div className="hidden sm:flex items-center gap-6 text-xs text-slate-500">
                    {patient.age && <span>Age: {patient.age}</span>}
                    {patient.gender && <span className="capitalize">{patient.gender}</span>}
                    <span className="bg-purple-50 text-purple-600 font-semibold px-2 py-1 rounded-md">
                      {patient.scan_count} scan{patient.scan_count !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-purple-500 transition" />
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
