import { useEffect, type RefObject } from 'react';

interface Options {
  /** keep sliding on its own, in pixels per second (pauses while touched, hovered or dragged) */
  autoplay?: number;
  /**
   * endless belt: the content is the same list twice, side by side, and the
   * position wraps around at the halfway point. Needs a left-to-right container.
   */
  loop?: boolean;
  /** called once the visitor moves the row themselves (drag, swipe, wheel) */
  onUserScroll?: () => void;
}

/**
 * A sideways row that can be dragged with the mouse, swiped with a finger
 * (the browser's own scrolling) and, if asked, slides slowly by itself.
 *
 * A drag never counts as a click, so dragging across a product does not open it.
 */
export function useDragScroll(ref: RefObject<HTMLElement>, { autoplay = 0, loop = false, onUserScroll }: Options = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let down = false;
    let dragging = false;
    let startX = 0;
    let startLeft = 0;
    let pointer = -1;
    let hover = false;
    let pausedUntil = 0;
    let suppressClickUntil = 0;
    let pos = el.scrollLeft; // fractional position for smooth slow sliding
    let writing = false; // our own scroll writes, so they are not taken for the visitor's
    let raf = 0;
    let last = 0;
    let told = false;

    const user = () => {
      pausedUntil = performance.now() + 2500;
      if (!told) {
        told = true;
        onUserScroll?.();
      }
    };

    const setLeft = (x: number) => {
      const before = el.scrollLeft;
      el.scrollLeft = x;
      writing = el.scrollLeft !== before; // a scroll event follows only if it really moved
      pos = x;
    };

    /** endless belt: jump by half the width when an end is reached (both halves look the same) */
    const wrap = () => {
      if (!loop) return 0;
      const half = el.scrollWidth / 2;
      if (half <= el.clientWidth) return 0;
      if (pos >= half) {
        setLeft(pos - half);
        return -half;
      }
      if (pos <= 0) {
        setLeft(pos + half);
        return half;
      }
      return 0;
    };
    if (loop) setLeft(1);

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return; // fingers scroll natively
      down = true;
      dragging = false;
      startX = e.clientX;
      startLeft = el.scrollLeft;
      pointer = e.pointerId;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!down || e.pointerId !== pointer) return;
      const dx = e.clientX - startX;
      if (!dragging) {
        if (Math.abs(dx) < 6) return;
        dragging = true;
        el.setPointerCapture(pointer);
        el.dataset.dragging = '';
        el.style.scrollSnapType = 'none'; // snapping fights a hand drag
        el.style.scrollBehavior = 'auto';
        user();
      }
      e.preventDefault();
      setLeft(startLeft - dx);
      startLeft += wrap();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!down || e.pointerId !== pointer) return;
      down = false;
      if (dragging) {
        suppressClickUntil = performance.now() + 350;
        if (el.hasPointerCapture(pointer)) el.releasePointerCapture(pointer);
        delete el.dataset.dragging;
        el.style.scrollSnapType = '';
        el.style.scrollBehavior = '';
        pausedUntil = performance.now() + 2500;
      }
      dragging = false;
    };

    // a drag that ends on a link must not open it
    const onClick = (e: MouseEvent) => {
      if (performance.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const noGhost = (e: DragEvent) => e.preventDefault();

    const onScroll = () => {
      if (writing) {
        writing = false;
        return;
      }
      // the visitor scrolled (finger, wheel, arrow buttons)
      pos = el.scrollLeft;
      wrap();
      if (!down) user();
    };

    const onEnter = () => (hover = true);
    const onLeave = () => (hover = false);
    const onTouch = () => user();

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);
    el.addEventListener('click', onClick, true);
    el.addEventListener('dragstart', noGhost);
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('mouseenter', onEnter);
    el.addEventListener('mouseleave', onLeave);
    el.addEventListener('touchstart', onTouch, { passive: true });

    if (autoplay && !reduceMotion) {
      const tick = (t: number) => {
        const dt = last ? Math.min(t - last, 64) : 0;
        last = t;
        if (!down && !hover && t > pausedUntil && !document.hidden) {
          setLeft(pos + (autoplay * dt) / 1000);
          wrap();
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerUp);
      el.removeEventListener('click', onClick, true);
      el.removeEventListener('dragstart', noGhost);
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('mouseenter', onEnter);
      el.removeEventListener('mouseleave', onLeave);
      el.removeEventListener('touchstart', onTouch);
    };
  }, [ref, autoplay, loop, onUserScroll]);
}
