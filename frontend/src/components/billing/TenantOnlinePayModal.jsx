import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../../api/axios';
import { formatBDT } from '../../utils/formatters';
import { extractApiErrors } from '../../utils/validators';
import {
  X,
  Smartphone,
  Building,
  Upload,
  FileText,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { MotionModal } from '../common/MotionPrimitives';

const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'pdf'];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export default function TenantOnlinePayModal({ invoice, onClose, onSuccess, onError }) {
  const [channelType, setChannelType] = useState('mfs');
  const [providerName, setProviderName] = useState('bKash');
  const [transactionReference, setTransactionReference] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!invoice) return;
    setChannelType('mfs');
    setProviderName('bKash');
    setTransactionReference('');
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

  const handleChannelSwitch = (type) => {
    setChannelType(type);
    setProviderName(type === 'mfs' ? 'bKash' : 'Prime Bank (BEFTN)');
    setErrors((p) => ({ ...p, provider_name: undefined }));
  };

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
        payment_proof: 'Screenshot or slip must be jpg, jpeg, png, webp, or pdf.',
      }));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        payment_proof: 'File size cannot exceed 5MB.',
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
    if (!providerName.trim()) {
      errs.provider_name = 'Bank or MFS Provider name is required.';
    }
    if (!transactionReference.trim() || transactionReference.trim().length < 4) {
      errs.transaction_reference = 'Enter a valid Transaction ID / Bank Ref (min 4 characters).';
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('provider_name', providerName.trim());
      formData.append('transaction_reference', transactionReference.trim());
      if (paymentNotes.trim()) {
        formData.append('payment_notes', paymentNotes.trim());
      }
      if (proofFile) {
        formData.append('payment_proof', proofFile);
      }

      const res = await api.post(`/tenant/invoices/${invoice.id}/pay`, formData);
      onSuccess(
        res.data?.invoice,
        res.data?.message || `Online payment confirmed for ${invoice.invoice_no}.`
      );
    } catch (err) {
      const { message, fieldErrors } = extractApiErrors(err, 'Failed to process online payment.');
      setErrors(fieldErrors);
      if (onError) onError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MotionModal isOpen={Boolean(invoice)} onClose={onClose} maxWidthClass="max-w-lg">
      {invoice && (
        <>
          <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
              <div>
                <h3 className="text-sm font-bold tracking-wider uppercase text-slate-100">
                  Online Banking &amp; MFS Checkout
                </h3>
                <p className="text-[11px] text-slate-400 font-mono">
                  Invoice #{invoice.invoice_no} &bull; {invoice.billing_month}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 block">
                  Total Amount Payable
                </span>
                <div className="text-2xl font-black text-slate-950 mt-0.5">
                  {formatBDT(invoice.total_payable_bdt)}
                </div>
              </div>
              <div className="text-right text-[11px] text-amber-950">
                <div className="font-bold">Unit {invoice.unit?.unit_no || 'Assigned Space'}</div>
                <div>Instant Auto-Settlement</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => handleChannelSwitch('mfs')}
                className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                  channelType === 'mfs'
                    ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Smartphone className={`w-5 h-5 ${channelType === 'mfs' ? 'text-amber-400' : 'text-slate-500'}`} />
                <div>
                  <div className="font-extrabold">Mobile MFS</div>
                  <div className={`text-[10px] ${channelType === 'mfs' ? 'text-slate-300' : 'text-slate-500'}`}>
                    bKash / Nagad
                  </div>
                </div>
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => handleChannelSwitch('bank')}
                className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                  channelType === 'bank'
                    ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Building className={`w-5 h-5 ${channelType === 'bank' ? 'text-amber-400' : 'text-slate-500'}`} />
                <div>
                  <div className="font-extrabold">Bank Transfer</div>
                  <div className={`text-[10px] ${channelType === 'bank' ? 'text-slate-300' : 'text-slate-500'}`}>
                    BEFTN / NPSB
                  </div>
                </div>
              </motion.button>
            </div>

            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-950 text-[11px] leading-relaxed">
              {channelType === 'mfs' ? (
                <>
                  <strong>Merchant bKash / Nagad Wallet:</strong> <code>01700-000000</code> (Reference:{' '}
                  <code>Unit {invoice.unit?.unit_no || invoice.invoice_no}</code>). Enter your TrxID below to mark this invoice <strong>Paid</strong> immediately.
                </>
              ) : (
                <>
                  <strong>Beneficiary Bank:</strong> Prime Bank Ltd., Gulshan Branch &bull; A/C:{' '}
                  <code>2104-119002841</code> (BEFTN / NPSB). Enter your Bank Transfer Reference below.
                </>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  {channelType === 'mfs' ? 'MFS Provider *' : 'Sending Bank / Network *'}
                </label>
                {channelType === 'mfs' ? (
                  <select
                    value={providerName}
                    onChange={(e) => {
                      setProviderName(e.target.value);
                      setErrors((p) => ({ ...p, provider_name: undefined }));
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    <option value="bKash">bKash Merchant</option>
                    <option value="Nagad">Nagad Merchant</option>
                    <option value="Rocket">DBBL Rocket</option>
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    placeholder="e.g. BRAC Bank NPSB"
                    value={providerName}
                    onChange={(e) => {
                      setProviderName(e.target.value);
                      setErrors((p) => ({ ...p, provider_name: undefined }));
                    }}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      errors.provider_name ? 'border-rose-500' : 'border-slate-200'
                    }`}
                  />
                )}
                {errors.provider_name && (
                  <p className="text-[10px] font-semibold text-rose-600 mt-1">{errors.provider_name}</p>
                )}
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Transaction ID / Reference *
                </label>
                <input
                  type="text"
                  required
                  placeholder={channelType === 'mfs' ? 'e.g. BL9K28410X' : 'e.g. NPSB2026120791'}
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
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Payment Screenshot / Transfer Receipt (Optional, max 5MB)
              </label>
              <label className="flex flex-col items-center justify-center p-3.5 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100/80 cursor-pointer transition-colors">
                <Upload className="w-4 h-4 text-amber-600 mb-1" />
                <span className="font-bold text-slate-800">
                  {proofFile ? proofFile.name : 'Attach screenshot or PDF receipt (optional)'}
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
                <div className="mt-2 p-2 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Screenshot preview"
                        className="w-9 h-9 rounded-lg object-cover border border-emerald-300 shrink-0"
                      />
                    ) : (
                      <FileText className="w-5 h-5 text-emerald-700 shrink-0" />
                    )}
                    <span className="font-bold text-emerald-900 truncate">{proofFile.name}</span>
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

            <div>
              <label className="font-bold text-slate-700 block mb-1">Remarks (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Paid for December rent & utilities"
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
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
                {submitting ? 'Confirming Payment...' : 'Submit & Pay Now'}
              </motion.button>
            </div>
          </form>
        </>
      )}
    </MotionModal>
  );
}
