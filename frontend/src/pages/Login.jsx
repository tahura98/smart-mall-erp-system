import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import {
  Building2,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { PageTransition, StaggerGrid, StaggerItem } from '../components/common/MotionPrimitives';
import { EASE_SMOOTH, GENTLE_SPRING } from '../utils/motionConfig';

export default function Login() {
  const [email, setEmail] = useState('admin@totalofficecenter.com');
  const [password, setPassword] = useState('Admin@1234');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password;

    try {
      const result = await login(cleanEmail, cleanPassword);
      if (result.success) {
        if (result.role === 'super_admin' || result.role === 'accounts_officer') {
          navigate('/admin', { replace: true });
        } else if (result.role === 'tenant') {
          navigate('/tenant', { replace: true });
        } else if (result.role === 'parking_operator') {
          navigate('/parking', { replace: true });
        } else {
          navigate('/admin', { replace: true });
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-slate-950 relative overflow-hidden font-sans">
      {/* Soft Slow-Moving Ambient Background Glow / Gradient Drift */}
      <motion.div
        animate={{
          x: [-18, 24],
          y: [-16, 18],
          scale: [1, 1.06],
          opacity: [0.45, 0.65],
        }}
        transition={{ duration: 15, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
        className="absolute top-0 left-1/4 w-[580px] h-[580px] bg-slate-800/50 rounded-full blur-[130px] pointer-events-none -translate-y-1/2"
      />
      <motion.div
        animate={{
          x: [22, -26],
          y: [18, -16],
          scale: [0.98, 1.07],
          opacity: [0.35, 0.65],
        }}
        transition={{ duration: 18, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
        className="absolute bottom-0 right-1/4 w-[520px] h-[520px] bg-amber-500/15 rounded-full blur-[140px] pointer-events-none translate-y-1/3"
      />
      <motion.div
        animate={{
          x: [-60, 60],
          opacity: [0.25, 0.55],
        }}
        transition={{ duration: 14, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
        className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-amber-400/40 to-transparent pointer-events-none"
      />
      <div
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <PageTransition className="relative z-10 w-full">
        {/* Brand Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: EASE_SMOOTH }}
          className="sm:mx-auto sm:w-full sm:max-w-md text-center px-4"
        >
          <div className="flex justify-center mb-3">
            <motion.div
              whileHover={{ y: -2, scale: 1.03 }}
              transition={GENTLE_SPRING}
              className="w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-2xl shadow-amber-500/15"
            >
              <Building2 className="w-7 h-7" />
            </motion.div>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white uppercase">
            Total Office Center
          </h1>
          <p className="mt-1 text-xs text-amber-400/90 font-bold tracking-widest uppercase">
            Commercial Complex &amp; Shopping Mall ERP
          </p>
        </motion.div>

        {/* Main Login Card */}
        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.06, ease: EASE_SMOOTH }}
            className="bg-white/95 backdrop-blur-xl py-8 px-6 shadow-2xl shadow-black/60 rounded-2xl border border-slate-200/80 sm:px-10"
          >
            <StaggerGrid className="space-y-5">
              <StaggerItem>
                <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                      Staff &amp; Tenant Sign-In
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Role-isolated portal access powered by Sanctum
                    </p>
                  </div>
                  <ShieldCheck className="w-5 h-5 text-amber-500" />
                </div>
              </StaggerItem>

              <AnimatePresence mode="wait">
                {error && (
                  <motion.div
                    key="login-error"
                    initial={{ opacity: 0, height: 0, y: -6 }}
                    animate={{ opacity: 1, height: 'auto', y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-xs flex items-center gap-2 font-medium">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>{error}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleLogin} className="space-y-4 text-xs">
                <StaggerItem>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Work Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@totalofficecenter.com"
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white font-medium transition-all"
                    />
                  </div>
                </StaggerItem>

                <StaggerItem>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Corporate Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white font-medium transition-all"
                    />
                  </div>
                </StaggerItem>

                <StaggerItem>
                  <motion.button
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    transition={GENTLE_SPRING}
                    type="submit"
                    disabled={submitting}
                    className="w-full mt-2 py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-70 text-amber-400 text-xs font-bold uppercase tracking-wider transition-colors duration-200 shadow-lg shadow-slate-900/20 flex items-center justify-center gap-2 overflow-hidden"
                  >
                    <AnimatePresence mode="wait">
                      {submitting ? (
                        <motion.span
                          key="loading"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.15 }}
                          className="inline-flex items-center gap-2"
                        >
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Verifying Session...
                        </motion.span>
                      ) : (
                        <motion.span
                          key="idle"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.15 }}
                          className="inline-flex items-center gap-2"
                        >
                          Access ERP Portal <ArrowRight className="w-4 h-4" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                </StaggerItem>
              </form>
            </StaggerGrid>
          </motion.div>

          <div className="mt-6 text-center text-xs text-slate-500">
            Total Office Center Management ERP &bull; Version 2.1 (Bangladesh)
          </div>
        </div>
      </PageTransition>
    </div>
  );
}
