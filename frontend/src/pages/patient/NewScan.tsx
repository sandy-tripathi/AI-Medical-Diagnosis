import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, UploadCloud, Activity, CheckCircle2, AlertCircle, ArrowLeft, Stethoscope } from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

type Prediction = { label: string; confidence: number };

type ScanResult = {
  id: string;
  image_url: string;
  gradcam_url: string;
  predictions: Prediction[];
  domain: string;
  symptoms: string;
  status: string;
};

export default function NewScan() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [symptoms, setSymptoms] = useState('');
  const [scanType, setScanType] = useState<'xray' | 'skin'>('xray');
  const [isPredicting, setIsPredicting] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const onDrop = (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const selected = acceptedFiles[0];
      setFile(selected);
      setPreviewUrl(URL.createObjectURL(selected));
      setResult(null);
      setError(null);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    maxFiles: 1,
  });

  const handlePredict = async () => {
    if (!file) return;

    setIsPredicting(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('scan_type', scanType);
    if (symptoms) {
      formData.append('symptoms', symptoms);
    }

    try {
      const response = await api.post('/api/patient/scan', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(response.data.data);
      toast.success('Scan analyzed successfully!');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'An error occurred during analysis.');
      toast.error('Analysis failed');
    } finally {
      setIsPredicting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button
        onClick={() => navigate('/patient/dashboard')}
        className="flex items-center gap-2 text-sm text-slate-500 hover:text-teal-600 mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </button>

      <div className="text-center mb-8">
        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          New Medical Scan Analysis
        </h2>
        <p className="text-slate-500 mt-2">Select scan type, upload your image, and describe symptoms</p>
      </div>

      {/* Scan Type Selector */}
      <div className="flex justify-center gap-4 mb-8">
        <button
          onClick={() => setScanType('xray')}
          className={`flex items-center gap-2.5 px-6 py-3 rounded-xl border-2 transition-all font-semibold text-sm ${
            scanType === 'xray'
              ? 'border-teal-500 bg-teal-50 text-teal-700 shadow-sm'
              : 'border-slate-200 text-slate-500 hover:border-slate-300 bg-white'
          }`}
        >
          <Activity className="w-5 h-5" />
          Chest X-Ray
          <span className="text-[10px] bg-teal-100 text-teal-700 px-1.5 py-0.5 rounded font-bold">Pneumonia</span>
        </button>
        <button
          onClick={() => setScanType('skin')}
          className={`flex items-center gap-2.5 px-6 py-3 rounded-xl border-2 transition-all font-semibold text-sm ${
            scanType === 'skin'
              ? 'border-purple-500 bg-purple-50 text-purple-700 shadow-sm'
              : 'border-slate-200 text-slate-500 hover:border-slate-300 bg-white'
          }`}
        >
          <Stethoscope className="w-5 h-5" />
          Skin Lesion
          <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded font-bold">Melanoma</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Upload Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <UploadCloud className="w-5 h-5 text-teal-600" />
            Upload Scan
          </h3>

          <div
            {...getRootProps()}
            className={`flex-1 border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-6 transition-colors cursor-pointer min-h-[250px]
              ${isDragActive ? 'border-teal-500 bg-teal-50' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'}`}
          >
            <input {...getInputProps()} />
            <AnimatePresence mode="wait">
              {previewUrl ? (
                <motion.div
                  key="preview"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="w-full flex flex-col items-center"
                >
                  <div className="w-full max-w-xs aspect-square rounded-lg overflow-hidden shadow-md mb-3 border border-slate-200 bg-white">
                    <img src={previewUrl} alt="Preview" className="w-full h-full object-contain" />
                  </div>
                  <p className="text-sm font-medium text-slate-700">{file?.name}</p>
                  <p className="text-xs text-slate-400 mt-1">Click or drag to replace</p>
                </motion.div>
              ) : (
                <motion.div
                  key="upload"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center text-center"
                >
                  <div className="bg-white p-4 rounded-full shadow-sm mb-4">
                    <Upload className="w-8 h-8 text-teal-500" />
                  </div>
                  <p className="text-base font-medium text-slate-700">Drag & drop your {scanType === 'xray' ? 'X-ray' : 'skin lesion image'} here</p>
                  <p className="text-sm text-slate-500 mt-2 max-w-xs">Supports JPG, PNG. Max 10MB.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Symptoms */}
          <div className="mt-4">
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Symptoms (optional)
            </label>
            <textarea
              id="symptoms-input"
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition resize-none"
              placeholder="Describe any symptoms... e.g., cough, fever, chest pain, difficulty breathing"
              rows={3}
            />
          </div>

          <button
            id="analyze-button"
            onClick={handlePredict}
            disabled={!file || isPredicting}
            className={`mt-4 w-full py-3 rounded-xl font-semibold text-white shadow-sm transition flex items-center justify-center gap-2
              ${!file || isPredicting ? 'bg-slate-300 cursor-not-allowed' : 'bg-gradient-to-r from-teal-500 to-emerald-600 hover:shadow-lg hover:shadow-teal-200/50'}`}
          >
            {isPredicting ? (
              <>
                <Activity className="w-5 h-5 animate-pulse" />
                Analyzing...
              </>
            ) : (
              <>
                <Activity className="w-5 h-5" />
                Analyze Scan
              </>
            )}
          </button>
        </div>

        {/* Results Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col relative overflow-hidden">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 z-10">
            <CheckCircle2 className="w-5 h-5 text-teal-600" />
            Analysis Results
          </h3>

          {isPredicting ? (
            <div className="flex-1 flex flex-col items-center justify-center z-10">
              <div className="relative w-20 h-20">
                <div className="absolute inset-0 border-4 border-teal-100 rounded-full" />
                <div className="absolute inset-0 border-4 border-teal-600 rounded-full border-t-transparent animate-spin" />
              </div>
              <h4 className="mt-6 text-lg font-semibold text-slate-700">AI is processing</h4>
              <p className="text-slate-500 text-sm mt-2 text-center max-w-xs">
                Uploading to cloud and running neural network analysis...
              </p>
            </div>
          ) : result ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex-1 flex flex-col z-10 space-y-5"
            >
              {/* Predictions */}
              <div className="space-y-3">
                {result.predictions.map((pred, i) => (
                  <div
                    key={pred.label}
                    className={`p-4 rounded-xl border ${i === 0 ? 'bg-teal-50 border-teal-200' : 'bg-slate-50 border-slate-200'}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {i === 0 && <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 bg-teal-100 px-1.5 py-0.5 rounded">Top</span>}
                        <span className={`text-lg font-bold ${i === 0 ? 'text-teal-900' : 'text-slate-700'}`}>
                          {pred.label}
                        </span>
                      </div>
                      <span className={`text-lg font-bold ${i === 0 ? 'text-teal-700' : 'text-slate-500'}`}>
                        {pred.confidence}%
                      </span>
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
              </div>

              {/* Images */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-500 uppercase">Original</p>
                  <div className="aspect-square rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
                    <img src={result.image_url} alt="Original" className="w-full h-full object-contain" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-500 uppercase">Grad-CAM</p>
                  <div className="aspect-square rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
                    <img src={result.gradcam_url} alt="Grad-CAM" className="w-full h-full object-contain" />
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-100 rounded-lg p-3 flex gap-3 text-sm">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                <p className="text-amber-800">
                  <span className="font-semibold">Disclaimer:</span> This AI tool is for educational purposes. Consult a doctor.
                </p>
              </div>
            </motion.div>
          ) : error ? (
            <div className="flex-1 flex flex-col items-center justify-center z-10 text-center p-6">
              <div className="bg-rose-50 p-4 rounded-full mb-4">
                <AlertCircle className="w-8 h-8 text-rose-500" />
              </div>
              <h4 className="text-lg font-bold text-rose-800 mb-2">Analysis Failed</h4>
              <p className="text-sm text-rose-600">{error}</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center z-10 text-center opacity-50">
              <Activity className="w-16 h-16 text-slate-200 mb-4" />
              <p className="text-slate-500 font-medium">Upload a scan to see results here</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
