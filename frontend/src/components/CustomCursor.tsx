import { useEffect, useRef } from 'react';

export function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    let frameId = 0;
    let pointerX = 0;
    let pointerY = 0;

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        cursor.classList.remove('is-visible', 'is-hovering', 'is-text');
        return;
      }

      pointerX = event.clientX;
      pointerY = event.clientY;
      const target = event.target instanceof Element ? event.target : null;
      cursor.classList.toggle(
        'is-hovering',
        Boolean(target?.closest('a, button, select, [role="button"], input[type="range"]'))
      );
      cursor.classList.toggle(
        'is-text',
        Boolean(
          target?.closest(
            'input:not([type="range"]), textarea, [contenteditable="true"], [role="textbox"]'
          )
        )
      );

      if (frameId) return;
      frameId = window.requestAnimationFrame(() => {
        cursor.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%)`;
        cursor.classList.add('is-visible');
        frameId = 0;
      });
    };

    const hideCursor = () => {
      cursor.classList.remove('is-visible', 'is-hovering', 'is-pressed', 'is-text');
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') cursor.classList.add('is-pressed');
    };
    const handlePointerUp = () => cursor.classList.remove('is-pressed');

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('blur', hideCursor);
    document.documentElement.addEventListener('pointerleave', hideCursor);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('blur', hideCursor);
      document.documentElement.removeEventListener('pointerleave', hideCursor);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <div ref={cursorRef} className="custom-cursor" aria-hidden="true">
      <span className="custom-cursor-dot" />
    </div>
  );
}
