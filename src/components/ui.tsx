import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Info, ShieldAlert, Sprout, X } from 'lucide-react';
import { FrostRiskLevel, LanguageCode } from '../types/app';
import { LANGUAGE_LABELS } from '../lib/i18n';

export function PasswordInput({
  className = '',
  wrapperClassName = '',
  disabled,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  wrapperClassName?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={`relative ${wrapperClassName}`}>
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        disabled={disabled}
        className={`${className} pr-11`}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 px-3 flex items-center justify-center text-[#5A6A60] hover:text-[#143D32] focus:outline-none focus:text-[#143D32] disabled:opacity-50 cursor-pointer"
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#EAECE2] text-[#143D32] ${className}`}
      >
        <Sprout className="w-8 h-8 mb-2 opacity-70" />
        {fallbackLabel && <span className="text-xs font-medium text-[#56665C]">{fallbackLabel}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function RiskIndicator({
  level,
  label,
}: {
  level: FrostRiskLevel;
  label?: string;
}) {
  const map: Record<FrostRiskLevel, { text: string; color: string; bg: string; icon: React.ReactNode }> = {
    GREEN: {
      text: label || 'Lower Risk',
      color: 'text-[#15803D]',
      bg: 'bg-[#ECFDF3] border-[#BBF7D0]',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
    YELLOW: {
      text: label || 'Attention Needed',
      color: 'text-[#B45309]',
      bg: 'bg-[#FFFBEB] border-[#FDE68A]',
      icon: <AlertTriangle className="w-3.5 h-3.5 shrink-0" />,
    },
    RED: {
      text: label || 'High Risk',
      color: 'text-[#B91C1C]',
      bg: 'bg-[#FEF2F2] border-[#FECACA]',
      icon: <ShieldAlert className="w-3.5 h-3.5 shrink-0" />,
    },
  };
  const cfg = map[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border rounded-md whitespace-nowrap ${cfg.bg} ${cfg.color}`}
    >
      {cfg.icon}
      {cfg.text}
    </span>
  );
}

export function LanguageSwitcher({
  value,
  onChange,
  dark = false,
}: {
  value: LanguageCode;
  onChange: (lang: LanguageCode) => void;
  dark?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label="Language selector"
      className={`inline-flex items-center p-0.5 rounded-lg border ${
        dark ? 'bg-[#1A2D26] border-[#2C473C]' : 'bg-[#EFEFE6] border-[#E2E3D9]'
      }`}
    >
      {(['en', 'hi', 'mr'] as LanguageCode[]).map((code) => {
        const active = value === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => onChange(code)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? dark
                  ? 'bg-[#B8E36B] text-[#101C18]'
                  : 'bg-[#FFFFFF] text-[#143D32]'
                : dark
                  ? 'text-[#C6D1CA] hover:text-white'
                  : 'text-[#56665C] hover:text-[#143D32]'
            }`}
          >
            {LANGUAGE_LABELS[code]}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-white border border-[#E2E3D9] rounded-xl surface-card">
      <div className="w-11 h-11 rounded-lg bg-[#F0EFE6] text-[#143D32] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-display text-xl font-semibold text-[#101C18] mb-2">{title}</h3>
      <p className="text-sm text-[#56665C] max-w-md mb-6 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-5 py-2.5 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] btn-depth whitespace-nowrap shrink-0 cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function SkeletonRow({ className = 'h-16' }: { className?: string }) {
  return <div className={`w-full rounded-lg bg-[#ECECE2] animate-pulse ${className}`} />;
}

export function PageHeader({
  kicker,
  title,
  description,
  action,
}: {
  kicker?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2E3D9] mb-8">
      <div className="min-w-0">
        {kicker && <p className="text-xs font-medium text-[#56665C] mb-1.5">{kicker}</p>}
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#101C18] tracking-tight">
          {title}
        </h1>
        {description && <p className="text-sm text-[#56665C] mt-2 max-w-2xl leading-relaxed">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="w-full">
      {label && (
        <div className="flex items-center justify-between text-xs text-[#56665C] mb-1.5">
          <span>{label}</span>
          <span className="font-mono tabular-nums text-[#143D32] font-medium">{clamped}%</span>
        </div>
      )}
      <div className="h-1.5 w-full bg-[#E5E6DC] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#143D32] rounded-full transition-all duration-300"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function ToastBanner({
  toast,
  onClose,
}: {
  toast: { type: 'success' | 'info' | 'error'; message: string } | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 3800);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const styles = {
    success: 'bg-[#143D32] text-white border-[#245B45]',
    info: 'bg-white text-[#101C18] border-[#D4D6CA]',
    error: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
  }[toast.type];

  const icon =
    toast.type === 'success' ? (
      <CheckCircle2 className="w-4 h-4 text-[#B8E36B] shrink-0" />
    ) : toast.type === 'error' ? (
      <AlertTriangle className="w-4 h-4 text-[#B91C1C] shrink-0" />
    ) : (
      <Info className="w-4 h-4 text-[#143D32] shrink-0" />
    );

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 max-w-sm page-enter" role="status" aria-live="polite">
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border shadow-sm text-sm ${styles}`}>
        {icon}
        <span className="leading-snug">{toast.message}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="ml-1 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
