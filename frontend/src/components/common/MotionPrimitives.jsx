import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, animate } from 'framer-motion';
import {
  EASE_SMOOTH,
  GENTLE_SPRING,
  PAGE_TRANSITION,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
  MODAL_BACKDROP,
  MODAL_PANEL,
} from '../../utils/motionConfig';

/**
 * Silky Page & Panel Transition Wrapper
 */
export function PageTransition({ children, className = '' }) {
  return (
    <motion.div
      initial={PAGE_TRANSITION.initial}
      animate={PAGE_TRANSITION.animate}
      exit={PAGE_TRANSITION.exit}
      transition={PAGE_TRANSITION.transition}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export const staggerContainerVariants = STAGGER_CONTAINER;
export const staggerItemVariants = STAGGER_ITEM;

/**
 * Graceful Staggered Container (Water-ripple cadence)
 */
export function StaggerGrid({ children, className = '' }) {
  return (
    <motion.div
      variants={STAGGER_CONTAINER}
      initial="hidden"
      animate="show"
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '' }) {
  return (
    <motion.div variants={STAGGER_ITEM} className={className}>
      {children}
    </motion.div>
  );
}

/**
 * Interactive Card with gentle hover elevation, shadow bloom & subtle inner top highlight
 */
export function HoverCard({ children, className = '', onClick }) {
  return (
    <motion.div
      variants={STAGGER_ITEM}
      whileHover={{ y: -4 }}
      transition={GENTLE_SPRING}
      onClick={onClick}
      className={`group relative transition-all duration-300 ease-out hover:shadow-xl hover:shadow-slate-900/[0.06] hover:border-amber-400/55 ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/0 to-transparent group-hover:via-amber-400/60 transition-all duration-300 print:hidden"
      />
      {children}
    </motion.div>
  );
}

/**
 * Tactile Button with calm spring response
 */
export function MotionButton({ children, className = '', ...props }) {
  return (
    <motion.button
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.98 }}
      transition={GENTLE_SPRING}
      className={className}
      {...props}
    >
      {children}
    </motion.button>
  );
}

/**
 * Animated Numeric Counter with smooth deceleration
 */
export function AnimatedNumber({ value = 0, formatter, duration = 0.75 }) {
  const numericTarget = Number(value) || 0;
  const [displayValue, setDisplayValue] = useState(numericTarget);

  useEffect(() => {
    const controls = animate(displayValue, numericTarget, {
      duration,
      ease: EASE_SMOOTH,
      onUpdate: (latest) => setDisplayValue(latest),
    });
    return () => controls.stop();
  }, [numericTarget]);

  if (formatter) {
    return <>{formatter(displayValue)}</>;
  }
  return <>{Math.round(displayValue).toLocaleString('en-BD')}</>;
}

/**
 * Smooth Animated Tab Pill Bar using shared layoutId
 */
export function AnimatedTabs({
  tabs = [],
  activeId,
  onChange,
  layoutId = 'activeFilterTabPill',
  className = '',
  variant = 'dark',
}) {
  const isLight = variant === 'light';

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1.5 ${
        isLight ? 'p-1 bg-slate-200/90 rounded-xl' : ''
      } ${className}`}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeId === tab.id;

        return (
          <motion.button
            key={tab.id || 'all'}
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={GENTLE_SPRING}
            onClick={() => onChange(tab.id)}
            className={`relative inline-flex items-center gap-1.5 ${
              isLight ? 'px-3 py-1.5 rounded-lg' : 'px-3.5 py-2 rounded-xl'
            } text-xs font-bold transition-colors duration-200 whitespace-nowrap ${
              isLight
                ? isActive
                  ? 'text-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
                : isActive
                ? 'text-amber-400'
                : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={GENTLE_SPRING}
                className={`absolute inset-0 ${
                  isLight
                    ? 'bg-white rounded-lg shadow-sm'
                    : 'bg-slate-900 rounded-xl shadow-sm'
                }`}
              />
            )}
            {Icon && <Icon className="relative z-10 w-3.5 h-3.5 shrink-0 transition-colors duration-200" />}
            <span className="relative z-10">{tab.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

/**
 * Silky Modal Wrapper (Soft blur backdrop + Smooth scale & fade)
 */
export function MotionModal({
  isOpen,
  onClose,
  children,
  maxWidthClass = 'max-w-lg',
  printSheet = false,
}) {
  const effectiveMaxWidth = printSheet ? 'max-w-[780px]' : maxWidthClass;

  const modalTree = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="motion-modal-backdrop"
          initial={MODAL_BACKDROP.initial}
          animate={MODAL_BACKDROP.animate}
          exit={MODAL_BACKDROP.exit}
          transition={MODAL_BACKDROP.transition}
          onClick={(e) => {
            if (e.target === e.currentTarget && onClose) onClose();
          }}
          className={`fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 overflow-hidden ${
            printSheet
              ? 'print-modal-portal print:static print:inset-auto print:bg-white print:p-0 print:overflow-visible print:block'
              : 'print:hidden'
          }`}
        >
          <motion.div
            key="motion-modal-card"
            initial={MODAL_PANEL.initial}
            animate={MODAL_PANEL.animate}
            exit={MODAL_PANEL.exit}
            transition={MODAL_PANEL.transition}
            className={`${
              printSheet ? 'printable-modal-sheet' : ''
            } relative w-full ${effectiveMaxWidth} max-h-[92vh] flex flex-col bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden print:max-h-none print:h-auto print:overflow-visible print:block print:border-none print:shadow-none print:rounded-none`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (printSheet && typeof document !== 'undefined') {
    return createPortal(modalTree, document.body);
  }

  return modalTree;
}
