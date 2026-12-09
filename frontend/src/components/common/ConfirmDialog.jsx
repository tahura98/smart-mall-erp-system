import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, ShieldAlert, X } from 'lucide-react';
import { MotionModal } from './MotionPrimitives';

export default function ConfirmDialog({
  open,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const isDanger = variant === 'danger';

  return (
    <MotionModal isOpen={Boolean(open)} onClose={loading ? undefined : onCancel} maxWidthClass="max-w-md">
      <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center border ${
              isDanger
                ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
            }`}
          >
            {isDanger ? <ShieldAlert className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          </div>
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-100">
            {title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-6 space-y-5">
        <p className="text-xs text-slate-600 leading-relaxed font-medium">{message}</p>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
          >
            {cancelText}
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-all disabled:opacity-60 ${
              isDanger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-amber-600 hover:bg-amber-700'
            }`}
          >
            {loading ? 'Processing...' : confirmText}
          </motion.button>
        </div>
      </div>
    </MotionModal>
  );
}
