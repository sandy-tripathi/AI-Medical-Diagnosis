import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Clock, CheckCircle2, XCircle, Stethoscope, MessageSquare } from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

type Comment = {
  id: string;
  doctor_name: string;
  comment: string;
  prescription?: string;
  created_at: string;
};

type ScanDetail = {
  id: string;
  image_url: string;
  gradcam_url?: string;
  predictions: { label: string; confidence: number }[];
  domain: string;
  symptoms?: string;
  status: 'pending' | 'approved' | 'rejected';
  doctor_name?: string;
  created_at: string;
  comments: Comment[];
};

const statusConfig = {
  pending: { icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', label: 'Pending Review' },
  approved: { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', label: 'Approved by Doctor' },
  rejected: { icon: XCircle, color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200', label: 'Needs Further Review' },
};

export default function ScanDetail() {
  const { scanId } = useParams();
  const navigate = useNavigate();
  const [scan, setScan] = useState<ScanDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchScan();
  }, [scanId]);

  const fetchScan = async () => {
    try {
      const res = await api.get(`/api/patient/scan/${scanId}`);
      setScan(res.data.scan);
    } catch (err) {
      toast.error('Failed to load scan');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-10 h-10 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!scan) {
    return (
      <div className="text-center py-32">
        <p className="text-slate-500">Scan not found</p>
      </div>
    );
  }

  const config = statusConfig[scan.status] || statusConfig.pending;
  const StatusIcon = config.icon;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button
        onClick={() => navigate('/patient/dashboard')}
        className="flex items-center gap-2 text-sm text-slate-500 hover:text-teal-600 mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </button>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        {/* Status Banner */}
        <div className={`flex items-center gap-3 p-4 rounded-xl border ${config.bg} ${config.border}`}>
          <StatusIcon className={`w-5 h-5 ${config.color}`} />
          <span className={`font-semibold ${config.color}`}>{config.label}</span>
          {scan.doctor_name && (
            <span className="text-sm text-slate-500 ml-auto">Reviewed by Dr. {scan.doctor_name}</span>
          )}
        </div>

        {/* Predictions + Images */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Predictions */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-800">AI Predictions</h3>
            {scan.predictions.map((pred, i) => (
              <div key={pred.label} className={`p-4 rounded-xl border ${i === 0 ? 'bg-teal-50 border-teal-200' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-lg font-bold ${i === 0 ? 'text-teal-900' : 'text-slate-700'}`}>{pred.label}</span>
                  <span className={`text-lg font-bold ${i === 0 ? 'text-teal-700' : 'text-slate-500'}`}>{pred.confidence}%</span>
                </div>
                <div className="w-full bg-white/60 rounded-full h-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pred.confidence}%` }}
                    transition={{ duration: 0.8, delay: 0.2 + i * 0.1 }}
                    className={`h-2 rounded-full ${i === 0 ? 'bg-gradient-to-r from-teal-500 to-emerald-500' : 'bg-slate-300'}`}
                  />
                </div>
              </div>
            ))}

            {scan.symptoms && (
              <div className="p-3 bg-slate-50 rounded-xl">
                <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Reported Symptoms</p>
                <p className="text-sm text-slate-700">{scan.symptoms}</p>
              </div>
            )}
          </div>

          {/* Images */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-800">Scan Images</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Original</p>
                <div className="aspect-square rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                  <img src={scan.image_url} alt="Original" className="w-full h-full object-contain" />
                </div>
              </div>
              {scan.gradcam_url && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Grad-CAM</p>
                  <div className="aspect-square rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                    <img src={scan.gradcam_url} alt="Grad-CAM" className="w-full h-full object-contain" />
                  </div>
                </div>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Scanned on {new Date(scan.created_at).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>

        {/* Doctor Comments */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-purple-600" />
            Doctor's Notes
          </h3>
          {scan.comments.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <Stethoscope className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="font-medium">No doctor comments yet</p>
              <p className="text-sm mt-1">A doctor will review your scan soon</p>
            </div>
          ) : (
            <div className="space-y-4">
              {scan.comments.map((comment) => (
                <div key={comment.id} className="border border-purple-100 bg-purple-50/50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="bg-purple-100 p-1.5 rounded-md">
                      <Stethoscope className="w-3.5 h-3.5 text-purple-600" />
                    </div>
                    <span className="text-sm font-semibold text-purple-800">Dr. {comment.doctor_name}</span>
                    <span className="text-xs text-slate-400 ml-auto">
                      {new Date(comment.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 mb-2">{comment.comment}</p>
                  {comment.prescription && (
                    <div className="bg-white rounded-lg p-3 border border-purple-200">
                      <p className="text-xs font-semibold text-purple-600 uppercase mb-1">Prescription</p>
                      <p className="text-sm text-slate-700">{comment.prescription}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
