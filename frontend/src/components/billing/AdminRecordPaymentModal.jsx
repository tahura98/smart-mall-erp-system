import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../../api/axios';
import { formatBDT } from '../../utils/formatters';
import { extractApiErrors } from '../../utils/validators';
import {
  X,
  CreditCard,
  Upload,
  FileText,
  Banknote,
  Building,
  Smartphone,
  CheckCircle2,
} from 'lucide-react';
import { MotionModal } from '../common/MotionPrimitives';

const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'pdf'];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export default function AdminRecordPaymentModal({ invoice, onClose, onSuccess, onError }) {
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [transactionReference, setTransactionReference] = useState('');
  const [paidAt, setPaidAt] = useState(new Date().toISOString().split('T')[0]);
  const [paymentNotes, setPaymentNotes] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!invoice) return;
    setPaymentMethod('cash');
    setTransactionReference('');
    setPaidAt(new Date().toISOString().split('T')[0]);
    setPaymentNotes('');
    setProofFile(null);
    setPreviewUrl(null);
    setErrors({});
  }, [invoice]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const requiresReference = paymentMethod === 'cheque' || paymentMethod === 'online_banking';

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setProofFile(null);
      setPreviewUrl(null);
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setErrors((prev) => ({
        ...prev,
        payment_proof: 'Only jpg, jpeg, png, webp, or pdf files are allowed.',
      }));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        payment_proof: 'Proof file size must not exceed 5MB.',
      }));
      return;
    }

    setErrors((prev) => ({ ...prev, payment_proof: undefined }));
    setProofFile(file);

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!invoice) return;

    const errs = {};
    if (requiresReference && !transactionReference.trim()) {
      errs.transaction_reference =
        paymentMethod === 'cheque'
          ? 'Cheque No. & Bank Name is required for cheque settlements.'
          : 'Transaction ID / Bank Reference is required for online banking.';
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('payment_method', paymentMethod);
      if (transactionReference.trim()) {
        formData.append('transaction_reference', transactionReference.trim());
      }
      if (paidAt) {
        formData.append('paid_at', paidAt);
      }
      if (paymentNotes.trim()) {
        formData.append('payment_notes', paymentNotes.trim());
      }
      if (proofFile) {
        formData.append('payment_proof', proofFile);
      }

      const res = await api.post(`/invoices/${invoice.id}/pay`, formData);
      onSuccess(res.data?.invoice, res.data?.message || `Payment settled for ${invoice.invoice_no}.`);
    } catch (err) {
      const { message, fieldErrors } = extractApiErrors(err, 'Failed to record payment.');
      setErrors(fieldErrors);
      if (onError) onError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const methodOptions = [
    { id: 'cash', label: 'Cash', sub: 'Counter Voucher', icon: Banknote },
    { id: 'cheque', label: 'Cheque', sub: 'Bank Cheque Leaf', icon: Building },
    { id: 'online_banking', label: 'Online / MFS', sub: 'BEFTN / bKash / Nagad', icon: Smartphone },
  ];

  return (
    <MotionModal isOpen={Boolean(invoice)} onClose={onClose} maxWidthClass="max-w-lg">
      {invoice && (
        <>
          <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
            <h3 className="text-sm font-bold tracking-wider uppercase text-slate-100 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-400" />
              Record Payment &amp; Proof #{invoice.invoice_no}
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold block">
                  Payable Balance
                </span>
                <p className="text-xl font-black text-slate-900 mt-0.5">
                  {formatBDT(invoice.total_payable_bdt)}
                </p>
              </div>
              <div className="text-right text-[11px] text-slate-600">
                <div className="font-bold text-slate-800">Unit {invoice.unit?.unit_no || 'N/A'}</div>
                <div>{invoice.billing_month}</div>
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1.5">Payment Method *</label>
              <div className="grid grid-cols-3 gap-2">
                {methodOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(opt.id);
                        setErrors((p) => ({ ...p, transaction_reference: undefined }));
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        active
                          ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className={`w-4 h-4 mb-1 ${active ? 'text-amber-400' : 'text-slate-500'}`} />
                      <div className="font-extrabold">{opt.label}</div>
                      <div className={`text-[10px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                        {opt.sub}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                {paymentMethod === 'cheque'
                  ? 'Cheque No. & Bank Name *'
                  : paymentMethod === 'online_banking'
                  ? 'Online Transaction ID / Bank Reference *'
                  : 'Cash Voucher / Receipt No. (Optional)'}
              </label>
              <input
                type="text"
                required={requiresReference}
                placeholder={
                  paymentMethod === 'cheque'
                    ? 'e.g. Cheque #482910 - Prime Bank Gulshan'
                    : paymentMethod === 'online_banking'
                    ? 'e.g. bKash TrxID BL39420 / NPSB Ref #99281'
                    : 'e.g. VOUCH-2026-0041 (optional)'
                }
                value={transactionReference}
                onChange={(e) => {
                  setTransactionReference(e.target.value);
                  setErrors((p) => ({ ...p, transaction_reference: undefined }));
                }}
                className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-mono font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                  errors.transaction_reference ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                }`}
              />
              {errors.transaction_reference && (
                <p className="text-[10px] font-semibold text-rose-600 mt-1">
                  {errors.transaction_reference}
                </p>
              )}
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Upload Payment Proof (Photo / Cheque Leaf / Slip / PDF, max 5MB)
              </label>
              <label className="flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100/80 cursor-pointer transition-colors">
                <Upload className="w-5 h-5 text-amber-600 mb-1" />
                <span className="font-bold text-slate-800">
                  {proofFile ? proofFile.name : 'Click to attach cheque photo, bank slip, or PDF'}
                </span>
                <span className="text-[10px] text-slate-500 mt-0.5">
                  Supported: JPG, JPEG, PNG, WEBP, PDF (Max 5MB)
                </span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {errors.payment_proof && (
                <p className="text-[10px] font-semibold text-rose-600 mt-1">{errors.payment_proof}</p>
              )}

              {proofFile && (
                <div className="mt-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Proof preview"
                        className="w-10 h-10 rounded-lg object-cover border border-emerald-300 shrink-0"
                      />
                    ) : (
                      <FileText className="w-6 h-6 text-emerald-700 shrink-0" />
                    )}
                    <div className="truncate">
                      <div className="font-bold text-emerald-900 truncate">{proofFile.name}</div>
                      <div className="text-[10px] text-emerald-700">
                        {(proofFile.size / 1024).toFixed(1)} KB ready to upload
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProofFile(null);
                      setPreviewUrl(null);
                    }}
                    className="text-[10px] font-bold text-rose-600 hover:underline shrink-0"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Settlement Date *</label>
                <input
                  type="date"
                  required
                  value={paidAt}
                  onChange={(e) => setPaidAt(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Audit Notes (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Verified at Accounts Desk"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold"
              >
                Cancel
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold uppercase tracking-wider shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? 'Saving Settlement...' : 'Confirm & Mark Paid'}
              </motion.button>
            </div>
          </form>
        </>
      )}
    </MotionModal>
  );
}
