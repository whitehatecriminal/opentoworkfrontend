"use client";

import Link from "next/link";

/**
 * @param {Object} props
 * @param {string} [props.title]
 * @param {string} [props.message]
 * @param {string} [props.email]
 * @param {string} [props.actionLabel]
 * @param {string} [props.actionHref]
 * @param {() => void} [props.onAction]
 * @param {string} [props.secondaryLabel]
 * @param {() => void} [props.onSecondary]
 */
export default function SuccessfullMSG({
  title = "Success",
  message = "Your request has been completed successfully.",
  email = "",
  actionLabel = "Back to Sign In",
  actionHref = "",
  onAction,
  secondaryLabel = "",
  onSecondary,
}) {
  return (
    <div className="text-center py-2 px-1">
      {/* Animated Success Icon */}
      <div className="mx-auto mb-5 w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-600 shadow-xs">
        <svg
          className="w-8 h-8"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </div>

      {/* Heading */}
      <h3 className="text-xl sm:text-2xl font-bold text-[#1C1917] font-[family-name:var(--font-playfair)] tracking-tight">
        {title}
      </h3>

      {/* Description Message */}
      <p className="mt-2.5 text-sm text-stone-600 leading-relaxed font-[family-name:var(--font-jakarta)]">
        {message}
      </p>

      {/* Optional Email Pill */}
      {email && (
        <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E5DDD0] text-xs font-medium text-stone-700">
          <svg
            className="w-3.5 h-3.5 text-[#EA580C]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
          <span className="truncate max-w-[240px]">{email}</span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
        {actionHref ? (
          <Link
            href={actionHref}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#1e2329] hover:bg-slate-900 !text-white font-semibold text-sm shadow-sm hover:shadow transition-all no-underline"
          >
            <span>{actionLabel}</span>
            <svg
              className="w-4 h-4 text-orange-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M14 5l7 7m0 0l-7 7m7-7H3"
              />
            </svg>
          </Link>
        ) : onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#1e2329] hover:bg-slate-900 text-white font-semibold text-sm shadow-sm hover:shadow transition-all cursor-pointer border border-slate-800"
          >
            <span>{actionLabel}</span>
          </button>
        ) : null}

        {secondaryLabel && onSecondary && (
          <button
            type="button"
            onClick={onSecondary}
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-transparent hover:bg-stone-100 text-stone-600 font-medium text-sm transition-colors cursor-pointer"
          >
            {secondaryLabel}
          </button>
        )}
      </div>
    </div>
  );
}
