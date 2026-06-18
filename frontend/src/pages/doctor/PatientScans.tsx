import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, User, Calendar, FileText } from 'lucide-react';
import api from '../../api/axios';
import ScanCard from '../../components/ScanCard';
import toast from 'react-hot-toast';

type Patient = {
  id: string;
  full_name: string;
  email: string;
  age?: number;
  gender?: string;
  medical_history?: string;
};

type Scan = {
  id: string;
  image_url: string;
  predictions: { label: string; confidence: number }[];
  domain: string;
  status: 'pending' | 'approved' | 'rejected';
  symptoms?: string;
  created_at: string;
};

export default function PatientScans() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [scans, setScans] = useState<Scan[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [patientId]);

  const fetchData = async () => {
    try {
      const res = await api.get(`/api/doctor/patient/${patientId}/scans`);
      setPatient(res.data.patient);
      setScans(res.data.scans);
    } catch (err) {
      toast.error('Failed to load patient data');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-10 h-10 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button
        onClick={() => navigate('/doctor/dashboard')}
        className="flex items-center gap-2 text-sm text-slate-500 hover:text-purple-600 mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Patients
      </button>

      {patient && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm mb-8 overflow-hidden"
        >
          <div className="bg-gradient-to-r from-purple-500 to-indigo-600 px-6 py-5">
            <div className="flex items-center gap-4">
              <div className="bg-white/20 backdrop-blur-sm p-3 rounded-xl">
                <User className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">{patient.full_name}</h2>
                <p className="text-purple-200 text-sm">{patient.email}</p>
              </div>
            </div>
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
              <Calendar className="w-5 h-5 text-purple-600" />
              <div>
                <p className="text-xs text-slate-400 font-medium">Age</p>
                <p className="text-sm font-semibold text-slate-800">{patient.age || 'Not provided'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
              <User className="w-5 h-5 text-purple-600" />
              <div>
                <p className="text-xs text-slate-400 font-medium">Gender</p>
                <p className="text-sm font-semibold text-slate-800 capitalize">{patient.gender || 'Not provided'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
              <FileText className="w-5 h-5 text-purple-600" />
              <div>
                <p className="text-xs text-slate-400 font-medium">Medical History</p>
                <p className="text-sm font-semibold text-slate-800">{patient.medical_history || 'None recorded'}</p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      <h3 className="text-xl font-bold text-slate-800 mb-4">Scan History ({scans.length})</h3>
      {scans.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 text-slate-400">
          <p className="font-medium">This patient has no scans</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {scans.map((scan) => (
            <ScanCard
              key={scan.id}
              {...scan}
              linkTo={`/doctor/scan/${scan.id}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
