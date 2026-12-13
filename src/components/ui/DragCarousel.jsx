import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../utils/motion.js';

const DRAG_THRESHOLD_PX = 7;

/**
 * Reusable drag-to-explore horizontal carousel:
 * - Mouse drag with velocity momentum & snap restoration
 * - Native touch swipe on touch devices (zero scroll hijacking)
 * - Prevents accidental link navigation when dragging
 * - Dynamic left/right edge fade cues indicating additional content
 */
export const DragCarousel = forwardRef(function DragCarousel(
  {
    children,
    ariaLabel = 'Scrollable gallery',
    className = '',
    fadeColorClass = 'from-[var(--bg-canvas)]',
    onScrollStateChange,
  },
  ref
) {
  const scrollerRef = useRef(null);
  const dragStateRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startScrollLeft: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    didDrag: false,
    momentumRaf: 0,
  });

  const [isDragging, setIsDragging] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollEdges = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) {
      return;
    }
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const nextLeft = el.scrollLeft > 8;
    const nextRight = el.scrollLeft < maxScroll - 8;
    setCanScrollLeft(nextLeft);
    setCanScrollRight(nextRight);
    onScrollStateChange?.({ canScrollLeft: nextLeft, canScrollRight: nextRight });
  }, [onScrollStateChange]);

  const stopMomentum = useCallback(() => {
    if (dragStateRef.current.momentumRaf) {
      window.cancelAnimationFrame(dragStateRef.current.momentumRaf);
      dragStateRef.current.momentumRaf = 0;
    }
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      scrollByStep(direction) {
        const el = scrollerRef.current;
        if (!el) {
          return;
        }
        stopMomentum();
        const distance = Math.max(el.clientWidth * 0.74, 280);
        el.scrollBy({
          left: direction * distance,
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
      },
      getElement() {
        return scrollerRef.current;
      },
    }),
    [stopMomentum]
  );

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) {
      return undefined;
    }

    updateScrollEdges();
    const handleScroll = () => updateScrollEdges();
    el.addEventListener('scroll', handleScroll, { passive: true });

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updateScrollEdges);
      resizeObserver.observe(el);
    } else {
      window.addEventListener('resize', updateScrollEdges);
    }

    return () => {
      stopMomentum();
      el.removeEventListener('scroll', handleScroll);
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener('resize', updateScrollEdges);
      }
    };
  }, [updateScrollEdges, stopMomentum]);

  const handlePointerDown = (event) => {
    // Let native touch scrolling handle touch pointers for native momentum/inertia
    if (event.pointerType === 'touch' || event.button !== 0) {
      return;
    }
    const el = scrollerRef.current;
    if (!el) {
      return;
    }

    stopMomentum();
    const state = dragStateRef.current;
    state.active = true;
    state.pointerId = event.pointerId;
    state.startX = event.clientX;
    state.startScrollLeft = el.scrollLeft;
    state.lastX = event.clientX;
    state.lastTime = performance.now();
    state.velocity = 0;
    state.didDrag = false;
  };

  const handlePointerMove = (event) => {
    const state = dragStateRef.current;
    if (!state.active || event.pointerType === 'touch') {
      return;
    }
    const el = scrollerRef.current;
    if (!el) {
      return;
    }

    const dx = event.clientX - state.startX;
    if (!state.didDrag && Math.abs(dx) > DRAG_THRESHOLD_PX) {
      state.didDrag = true;
      setIsDragging(true);
      try {
        el.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
    }

    if (state.didDrag) {
      event.preventDefault();
      const now = performance.now();
      const dt = Math.max(now - state.lastTime, 8);
      const stepX = event.clientX - state.lastX;
      state.velocity = (stepX / dt) * 16;
      state.lastX = event.clientX;
      state.lastTime = now;
      el.scrollLeft = state.startScrollLeft - dx;
    }
  };

  const finishDrag = (event) => {
    const state = dragStateRef.current;
    if (!state.active) {
      return;
    }

    const el = scrollerRef.current;
    const wasDragging = state.didDrag;
    state.active = false;

    if (el && state.pointerId !== null) {
      try {
        if (el.hasPointerCapture?.(state.pointerId)) {
          el.releasePointerCapture(state.pointerId);
        }
      } catch {
        // Ignore
      }
    }
    state.pointerId = null;

    if (wasDragging && el && !prefersReducedMotion() && Math.abs(state.velocity) > 0.6) {
      let velocity = Math.max(Math.min(state.velocity, 38), -38);
      const stepMomentum = () => {
        if (!scrollerRef.current || Math.abs(velocity) < 0.35) {
          state.momentumRaf = 0;
          setIsDragging(false);
          updateScrollEdges();
          return;
        }
        scrollerRef.current.scrollLeft -= velocity;
        velocity *= 0.92;
        state.momentumRaf = window.requestAnimationFrame(stepMomentum);
      };
      state.momentumRaf = window.requestAnimationFrame(stepMomentum);
    } else {
      setIsDragging(false);
    }

    if (wasDragging) {
      // Keep didDrag true for the imminent click event, then clear on next microtask/frame
      window.setTimeout(() => {
        dragStateRef.current.didDrag = false;
      }, 60);
    }

    if (event?.type === 'pointercancel') {
      dragStateRef.current.didDrag = false;
      setIsDragging(false);
    }
  };

  const handleClickCapture = (event) => {
    if (dragStateRef.current.didDrag) {
      event.preventDefault();
      event.stopPropagation();
      dragStateRef.current.didDrag = false;
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollerRef.current?.scrollBy({ left: 260, behavior: 'smooth' });
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollerRef.current?.scrollBy({ left: -260, behavior: 'smooth' });
    }
  };

  return (
    <div className="relative">
      {/* Subtle left edge fade indicating scrollable history */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-12 bg-gradient-to-r ${fadeColorClass} to-transparent transition-opacity duration-300 sm:block ${
          canScrollLeft ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Subtle right edge fade indicating more items ahead */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-16 bg-gradient-to-l ${fadeColorClass} to-transparent transition-opacity duration-300 sm:block ${
          canScrollRight ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div
        ref={scrollerRef}
        role="region"
        aria-label={ariaLabel}
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onPointerLeave={finishDrag}
        onClickCapture={handleClickCapture}
        onKeyDown={handleKeyDown}
        className={`ah-no-scrollbar -mx-4 flex gap-5 overflow-x-auto px-4 pb-2 outline-none sm:mx-0 sm:px-0 ${
          isDragging
            ? 'cursor-grabbing select-none snap-none'
            : 'cursor-grab snap-x snap-mandatory'
        } ${className}`}
      >
        {children}
      </div>
    </div>
  );
});
