"use client";

import React from "react";

export interface InfiniteScrollFooterProps {
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  isError?: boolean;
  onRetry?: () => void;
  sentinelRef?: (node: HTMLElement | null) => void;
  totalLoaded?: number;
  endMessage?: React.ReactNode;
}

export default function InfiniteScrollFooter({
  isFetchingNextPage,
  hasNextPage,
  isError = false,
  onRetry,
  sentinelRef,
  totalLoaded,
  endMessage,
}: InfiniteScrollFooterProps) {
  return (
    <div ref={sentinelRef} className="w-full py-8 flex flex-col items-center justify-center">
      {/* Loading state */}
      {isFetchingNextPage && (
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-orange-500/20 border-t-orange-600 rounded-full animate-spin" />
          <p className="text-xs sm:text-sm font-semibold text-stone-600">
            Loading next page...
          </p>
        </div>
      )}

      {/* Error state with retry */}
      {isError && !isFetchingNextPage && (
        <div className="flex flex-col items-center gap-3 bg-red-50 border border-red-200 px-6 py-4 rounded-2xl max-w-md text-center">
          <p className="text-xs sm:text-sm font-medium text-red-600">
            Failed to load more items.
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              Try Again
            </button>
          )}
        </div>
      )}

      {/* End of list reached */}
      {!hasNextPage && !isFetchingNextPage && !isError && (
        <div className="text-center">
          {endMessage ? (
            endMessage
          ) : (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-stone-100/90 text-stone-600 text-xs font-medium border border-stone-200/60">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>
                You&apos;ve reached the end
                {totalLoaded !== undefined && totalLoaded > 0 ? ` (${totalLoaded} items loaded)` : ""}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

