"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Centralized scroll container for the whole app:
//  - hidden scrollbar via the clip-gutter trick (parent clips; scroller is 24px wider with matching pr),
//  - native WebView momentum is kept for normal in-range scrolling (we never hijack it),
//  - iOS-like rubber-band bounce ONLY at the top/bottom edges, using Apple's UIScrollView resistance
//    curve: progressive drag that eases toward a limit, then a spring-back on release.
// Dependency-free. Tune the feel with RESIST (higher = looser pull) and the spring-back transition.
export default function ScrollArea({ children }: { children: ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const s = scroller.current;
    const c = content.current;
    if (!s || !c) return;

    const RESIST = 0.55; // Apple's rubber-band constant (higher = looser pull)
    const SPRING = "transform 420ms cubic-bezier(0.17, 0.89, 0.32, 1.1)"; // slight overshoot = springy settle
    let startY = 0;
    let dir = 0; // 1 = can bounce at top, -1 = can bounce at bottom, 0 = normal scroll
    let pulling = 0;

    // Apple UIScrollView rubber-band: offset = (1 - 1/(x*c/d + 1)) * d
    const rubber = (x: number, dim: number) => (1 - 1 / ((x * RESIST) / dim + 1)) * dim;

    const onStart = (e: TouchEvent) => {
      startY = e.touches[0].clientY;
      pulling = 0;
      const atTop = s.scrollTop <= 0;
      const atBottom = s.scrollTop + s.clientHeight >= s.scrollHeight - 1;
      dir = atTop ? 1 : atBottom ? -1 : 0;
      c.style.transition = "";
    };

    const onMove = (e: TouchEvent) => {
      if (!dir) return; // in-range: let the WebView scroll natively (keeps momentum)
      const dy = e.touches[0].clientY - startY;
      if ((dir === 1 && dy <= 0) || (dir === -1 && dy >= 0)) return; // scrolling back into content
      e.preventDefault();
      const dim = s.clientHeight || 600;
      const dist = Math.sign(dy) * rubber(Math.abs(dy), dim);
      pulling = dist;
      c.style.transform = `translate3d(0, ${dist}px, 0)`;
    };

    const onEnd = () => {
      if (pulling !== 0) {
        c.style.transition = SPRING;
        c.style.transform = "translate3d(0, 0, 0)";
        pulling = 0;
      }
      dir = 0;
    };

    // touchmove must be non-passive so preventDefault works during an edge pull.
    s.addEventListener("touchstart", onStart, { passive: true });
    s.addEventListener("touchmove", onMove, { passive: false });
    s.addEventListener("touchend", onEnd, { passive: true });
    s.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      s.removeEventListener("touchstart", onStart);
      s.removeEventListener("touchmove", onMove);
      s.removeEventListener("touchend", onEnd);
      s.removeEventListener("touchcancel", onEnd);
    };
  }, []);

  return (
    <div className="h-full overflow-hidden">
      <div
        ref={scroller}
        className="h-full overflow-y-auto overflow-x-hidden no-scrollbar pr-6 [width:calc(100%+24px)]"
      >
        <div ref={content} className="min-h-full pb-24 lg:pb-0 will-change-transform">
          {children}
        </div>
      </div>
    </div>
  );
}
