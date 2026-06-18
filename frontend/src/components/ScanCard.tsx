import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

type Prediction = {
  label: string;
  confidence: number;
};

type ScanCardProps = {
  id: string;
  image_url: string;
  predictions: Prediction[];
  status: 'pending' | 'approved' | 'rejected';
  symptoms?: string;
  created_at: string;
  linkTo: string;
  doctor_name?: string;
};

const statusConfig = {
  pending: { icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', label: 'Pending Review' },
  approved: { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', label: 'Approved' },
  rejected: { icon: XCircle, color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200', label: 'Rejected' },
};

export default function ScanCard({ id, image_url, predictions, status, symptoms, created_at, linkTo, doctor_name }: ScanCardProps) {
  const topPrediction = predictions?.[0];
  const config = statusConfig[status] || statusConfig.pending;
  const StatusIcon = config.icon;
  const date = new Date(created_at);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
    >
      <Link
        to={linkTo}
        className="block bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg hover:border-slate-300 transition-all group"
      >
        {/* Image */}
        <div className="aspect-[4/3] bg-slate-100 overflow-hidden relative">
          <img
            src={image_url}
            alt="Scan"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className={`absolute top-2 right-2 flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.color} ${config.border} border`}>
            <StatusIcon className="w-3 h-3" />
            {config.label}
          </div>
        </div>

        {/* Info */}
        <div className="p-4 space-y-3">
          {topPrediction && (
            <div>
              <p className="text-lg font-bold text-slate-800">{topPrediction.label}</p>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                  <div
                    className="bg-gradient-to-r from-teal-500 to-emerald-500 h-1.5 rounded-full transition-all"
                    style={{ width: `${topPrediction.confidence}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-teal-700">{topPrediction.confidence}%</span>
              </div>
            </div>
          )}

          {symptoms && (
            <p className="text-xs text-slate-500 line-clamp-1">
              <span className="font-medium">Symptoms:</span> {symptoms}
            </p>
          )}

          <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-100">
            <span>{date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
            {doctor_name && <span className="text-purple-500 font-medium">Dr. {doctor_name}</span>}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
