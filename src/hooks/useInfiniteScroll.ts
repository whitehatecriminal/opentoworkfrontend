"use client";

import { useEffect, useRef, useCallback, useState } from "react";

export interface UseInfiniteScrollOptions {
  /**
   * Callback fired when scroll reaches or exceeds the threshold.
   * Can be synchronous (e.g. query.fetchNextPage()) or return a Promise.
   */
  onLoadMore: () => void | Promise<unknown>;

  /**
   * Whether more pages/items exist to be fetched.
   */
  hasMore: boolean;

  /**
   * Loading state. Prevents firing onLoadMore while already fetching.
   */
  isLoading?: boolean;

  /**
   * Fraction of scroll depth that triggers onLoadMore (0.0 to 1.0).
   * 0.8 means when user sees 80% of the total scroll height, onLoadMore is called.
   * Default: 0.8 (80%)
   */
  threshold?: number;

  /**
   * Optional ref to a scrollable container element.
   * If omitted, window/document scroll is used.
   */
  targetRef?: React.RefObject<HTMLElement | null>;

  /**
   * Whether infinite scrolling is disabled (e.g., when a full-screen modal is open).
   * Default: false
   */
  disabled?: boolean;

  /**
   * Minimum delay (in ms) between consecutive trigger calls.
   * Default: 250ms
   */
  throttleMs?: number;

  /**
   * Whether to check if initial content already exceeds the threshold on mount or update.
   * Default: true
   */
  checkOnMount?: boolean;
}

export interface UseInfiniteScrollReturn {
  /**
   * Ref for an optional sentinel element (companion observer).
   */
  sentinelRef: (node: HTMLElement | null) => void;

  /**
   * Ref that can be attached to a scrollable container element if targetRef is not passed.
   */
  containerRef: React.RefObject<HTMLDivElement | null>;

  /**
   * Boolean indicating if the current scroll position is at or beyond the threshold.
   */
  isAtThreshold: boolean;

  /**
   * Manually re-check the scroll position. Useful when items change dynamically.
   */
  checkScroll: () => void;
}

/**
 * Global reusable hook for infinite scrolling.
 * Automatically triggers onLoadMore when the user scrolls to 80% (or custom threshold)
 * of the document or a scrollable container.
 *
 * @example
 * ```tsx
 * const { fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery(...);
 *
 * const { sentinelRef } = useInfiniteScroll({
 *   onLoadMore: fetchNextPage,
 *   hasMore: Boolean(hasNextPage),
 *   isLoading: isFetchingNextPage,
 *   threshold: 0.8, // 80% scroll depth
 * });
 * ```
 */
export function useInfiniteScroll({
  onLoadMore,
  hasMore,
  isLoading = false,
  threshold = 0.8,
  targetRef,
  disabled = false,
  throttleMs = 250,
  checkOnMount = true,
}: UseInfiniteScrollOptions): UseInfiniteScrollReturn {
  const internalContainerRef = useRef<HTMLDivElement | null>(null);
  const sentinelNodeRef = useRef<HTMLElement | null>(null);
  const [isAtThreshold, setIsAtThreshold] = useState(false);

  // References to keep callbacks and state fresh without resetting event listeners
  const onLoadMoreRef = useRef(onLoadMore);
  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
  }, [onLoadMore]);

  const isLoadingRef = useRef(isLoading);
  useEffect(() => {
    isLoadingRef.current = isLoading;
  }, [isLoading]);

  const prevLoadingRef = useRef(isLoading);
  const isCallingRef = useRef(false);
  const lastCallTimeRef = useRef(0);

  // Get current scroll metrics (container or window)
  const getScrollMetrics = useCallback(() => {
    const container = targetRef?.current || internalContainerRef.current;

    if (container) {
      const { scrollTop, clientHeight, scrollHeight } = container;
      return { scrollTop, clientHeight, scrollHeight };
    }

    if (typeof window === "undefined" || typeof document === "undefined") {
      return { scrollTop: 0, clientHeight: 0, scrollHeight: 0 };
    }

    const scrollTop =
      window.scrollY ||
      document.documentElement.scrollTop ||
      document.body.scrollTop ||
      0;

    const clientHeight =
      window.innerHeight ||
      document.documentElement.clientHeight ||
      0;

    const scrollHeight = Math.max(
      document.documentElement.scrollHeight,
      document.body.scrollHeight,
      document.documentElement.offsetHeight,
      document.body.offsetHeight,
      document.documentElement.clientHeight
    );

    return { scrollTop, clientHeight, scrollHeight };
  }, [targetRef]);

  // Main check & trigger function
  const checkScroll = useCallback(() => {
    if (disabled || !hasMore || isLoadingRef.current || isCallingRef.current) {
      return;
    }

    const { scrollTop, clientHeight, scrollHeight } = getScrollMetrics();
    if (scrollHeight <= 0 || clientHeight <= 0) return;

    // Viewport bottom pixel relative to document top:
    const currentScrollBottom = scrollTop + clientHeight;
    // Trigger threshold pixel (e.g. 80% of total height):
    const triggerThreshold = scrollHeight * threshold;

    const reached = currentScrollBottom >= triggerThreshold;
    setIsAtThreshold(reached);

    if (reached) {
      const now = Date.now();
      if (now - lastCallTimeRef.current < throttleMs) {
        return;
      }

      lastCallTimeRef.current = now;
      isCallingRef.current = true;

      try {
        const result = onLoadMoreRef.current();
        if (result && typeof (result as Promise<unknown>).then === "function") {
          (result as Promise<unknown>)
            .catch((err) => {
              console.error("[useInfiniteScroll] Error in onLoadMore:", err);
            })
            .finally(() => {
              isCallingRef.current = false;
            });
        } else {
          // If synchronous, release call lock after a short interval
          setTimeout(() => {
            if (!isLoadingRef.current) {
              isCallingRef.current = false;
            }
          }, 300);
        }
      } catch (err) {
        console.error("[useInfiniteScroll] Exception during onLoadMore:", err);
        isCallingRef.current = false;
      }
    }
  }, [disabled, hasMore, threshold, throttleMs, getScrollMetrics]);

  // When loading finishes, unlock and re-check scroll position
  useEffect(() => {
    if (prevLoadingRef.current && !isLoading) {
      isCallingRef.current = false;
      const timer = setTimeout(() => {
        checkScroll();
      }, 100);
      return () => clearTimeout(timer);
    }
    prevLoadingRef.current = isLoading;
  }, [isLoading, checkScroll]);

  // Set up scroll & resize listeners
  useEffect(() => {
    if (disabled || !hasMore) return;

    const container = targetRef?.current || internalContainerRef.current;
    const target: (Window & typeof globalThis) | HTMLElement = container || window;

    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        checkScroll();
      });
    };

    target.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    if (checkOnMount) {
      handleScroll();
    }

    return () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      target.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [disabled, hasMore, targetRef, checkScroll, checkOnMount]);

  // Optional companion IntersectionObserver on sentinelRef
  const sentinelRef = useCallback((node: HTMLElement | null) => {
    sentinelNodeRef.current = node;
  }, []);

  useEffect(() => {
    if (disabled || !hasMore || !sentinelNodeRef.current || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry && entry.isIntersecting) {
          checkScroll();
        }
      },
      {
        root: targetRef?.current || null,
        rootMargin: "150px", // pre-fetch before reaching exact boundary
        threshold: 0,
      }
    );

    observer.observe(sentinelNodeRef.current);

    return () => {
      observer.disconnect();
    };
  }, [disabled, hasMore, targetRef, checkScroll]);

  return {
    sentinelRef,
    containerRef: internalContainerRef,
    isAtThreshold,
    checkScroll,
  };
}
