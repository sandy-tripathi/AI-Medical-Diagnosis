import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, CheckCircle2, XCircle, Clock, MessageSquare,
  Stethoscope, Send, Pill, User, AlertCircle
} from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

type Comment = {
  id: string;
  doctor_id: string;
  doctor_name: string;
  comment: string;
  prescription?: string;
  created_at: string;
};

type ScanDetail = {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_age?: number;
  patient_gender?: string;
  patient_history?: string;
  image_url: string;
  gradcam_url?: string;
  predictions: { label: string; confidence: number }[];
  domain: string;
  symptoms?: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  comments: Comment[];
};

const statusConfig = {
  pending: { icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', label: 'Pending' },
  approved: { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', label: 'Approved' },
  rejected: { icon: XCircle, color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200', label: 'Rejected' },
};

export default function ScanReview() {
  const { scanId } = useParams();
  const navigate = useNavigate();
  const [scan, setScan] = useState<ScanDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [prescription, setPrescription] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    fetchScan();
  }, [scanId]);

  const fetchScan = async () => {
    try {
      const res = await api.get(`/api/doctor/scan/${scanId}`);
      setScan(res.data.scan);
    } catch (err) {
      toast.error('Failed to load scan');
    } finally {
      setIsLoading(false);
    }
  };

  const handleComment = async () => {
    if (!comment.trim()) return;
    setIsSending(true);
    try {
      const res = await api.post(`/api/doctor/scan/${scanId}/comment`, {
        comment: comment.trim(),
        prescription: prescription.trim() || null,
      });
      setScan((prev) => prev ? { ...prev, comments: [...prev.comments, res.data.comment] } : prev);
      setComment('');
      setPrescription('');
      toast.success('Comment added!');
    } catch (err) {
      toast.error('Failed to add comment');
    } finally {
      setIsSending(false);
    }
  };

  const handleStatusUpdate = async (newStatus: 'approved' | 'rejected') => {
    try {
      await api.put(`/api/doctor/scan/${scanId}/status`, { status: newStatus });
      setScan((prev) => prev ? { ...prev, status: newStatus } : prev);
      toast.success(`Scan ${newStatus}!`);
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-10 h-10 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!scan) {
    return <div className="text-center py-32 text-slate-500">Scan not found</div>;
  }

  const config = statusConfig[scan.status] || statusConfig.pending;
  const StatusIcon = config.icon;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm text-slate-500 hover:text-purple-600 mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        {/* Patient Info */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="bg-purple-50 p-2.5 rounded-xl">
              <User className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">{scan.patient_name}</h3>
              <div className="flex gap-4 text-xs text-slate-500 mt-0.5">
                {scan.patient_age && <span>Age: {scan.patient_age}</span>}
                {scan.patient_gender && <span className="capitalize">{scan.patient_gender}</span>}
              </div>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${config.bg} ${config.color} ${config.border} border`}>
                <StatusIcon className="w-4 h-4" />
                {config.label}
              </div>
            </div>
          </div>
          {scan.patient_history && (
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Medical History</p>
              <p className="text-sm text-slate-700">{scan.patient_history}</p>
            </div>
          )}
        </div>

        {/* Predictions + Images */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-800">AI Analysis</h3>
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
                    transition={{ duration: 0.8 }}
                    className={`h-2 rounded-full ${i === 0 ? 'bg-gradient-to-r from-teal-500 to-emerald-500' : 'bg-slate-300'}`}
                  />
                </div>
              </div>
            ))}
            {scan.symptoms && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-100">
                <p className="text-xs font-semibold text-amber-600 uppercase mb-1">Patient Symptoms</p>
                <p className="text-sm text-slate-700">{scan.symptoms}</p>
              </div>
            )}
          </div>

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
          </div>
        </div>

        {/* Actions */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4">Diagnosis Actions</h3>
          <div className="flex gap-3 mb-6">
            <button
              onClick={() => handleStatusUpdate('approved')}
              disabled={scan.status === 'approved'}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                scan.status === 'approved'
                  ? 'bg-emerald-100 text-emerald-700 cursor-default'
                  : 'bg-emerald-500 text-white hover:bg-emerald-600 hover:shadow-lg'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {scan.status === 'approved' ? 'Approved' : 'Approve Diagnosis'}
            </button>
            <button
              onClick={() => handleStatusUpdate('rejected')}
              disabled={scan.status === 'rejected'}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                scan.status === 'rejected'
                  ? 'bg-rose-100 text-rose-700 cursor-default'
                  : 'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50'
              }`}
            >
              <XCircle className="w-4 h-4" />
              {scan.status === 'rejected' ? 'Rejected' : 'Reject Diagnosis'}
            </button>
          </div>

          {/* Comment Form */}
          <div className="border-t border-slate-100 pt-6">
            <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-purple-600" />
              Add Comment & Prescription
            </h4>
            <div className="space-y-3">
              <textarea
                id="doctor-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition resize-none"
                placeholder="Enter your medical observations and notes..."
                rows={3}
              />
              <div className="relative">
                <Pill className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <textarea
                  id="doctor-prescription"
                  value={prescription}
                  onChange={(e) => setPrescription(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition resize-none"
                  placeholder="Prescription (optional)..."
                  rows={2}
                />
              </div>
              <button
                onClick={handleComment}
                disabled={!comment.trim() || isSending}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
                {isSending ? 'Sending...' : 'Submit'}
              </button>
            </div>
          </div>

          {/* Previous Comments */}
          {scan.comments.length > 0 && (
            <div className="border-t border-slate-100 pt-6 mt-6 space-y-4">
              <h4 className="text-sm font-semibold text-slate-700">Previous Comments</h4>
              {scan.comments.map((c) => (
                <div key={c.id} className="bg-purple-50/50 border border-purple-100 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Stethoscope className="w-3.5 h-3.5 text-purple-600" />
                    <span className="text-sm font-semibold text-purple-800">Dr. {c.doctor_name}</span>
                    <span className="text-xs text-slate-400 ml-auto">
                      {new Date(c.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">{c.comment}</p>
                  {c.prescription && (
                    <div className="bg-white rounded-lg p-3 mt-2 border border-purple-200">
                      <p className="text-xs font-semibold text-purple-600 uppercase mb-1">Prescription</p>
                      <p className="text-sm text-slate-700">{c.prescription}</p>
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
