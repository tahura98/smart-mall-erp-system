import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function ToastBanner({ feedback, onDismiss }) {
  if (!feedback) return null;

  const isSuccess = feedback.type === 'success';

  return (
    <div
      role="alert"
      className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between shadow-md border transition-all print:hidden ${
        isSuccess
          ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
          : 'bg-rose-50 text-rose-900 border-rose-200'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        ) : (
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
        )}
        <span>{feedback.message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-1 rounded-lg hover:bg-black/5 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
