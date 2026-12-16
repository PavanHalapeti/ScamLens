import React from 'react';
import { AlertTriangle } from 'lucide-react';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  danger = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#18181B] p-6 shadow-xl dark:shadow-none">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
              danger
                ? 'border-red-200 bg-red-50 text-red-600 dark:border-[#F87171]/30 dark:bg-[#F87171]/12 dark:text-[#F87171]'
                : 'border-violet-200 bg-violet-50 text-violet-600 dark:border-[#8B5CF6]/30 dark:bg-[#8B5CF6]/12 dark:text-[#8B5CF6]'
            }`}
          >
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 id="confirm-dialog-title" className="text-base font-semibold text-slate-900 dark:text-[#FAFAFA]">
              {title}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-[#A1A1AA]">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 dark:border-[#27272A] bg-white dark:bg-[#09090B] px-4 py-2 text-sm font-medium text-slate-700 dark:text-[#FAFAFA] hover:bg-slate-50 dark:hover:bg-[#27272A] transition-colors whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              danger
                ? 'bg-red-600 text-white hover:bg-red-700 dark:bg-[#F87171]/15 dark:border dark:border-[#F87171]/40 dark:text-[#F87171] dark:hover:bg-[#F87171]/25'
                : 'bg-[#8B5CF6] text-[#FAFAFA] hover:bg-[#7C3AED]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
