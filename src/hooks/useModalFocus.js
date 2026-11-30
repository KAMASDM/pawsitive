import { useEffect, useRef } from 'react';

// For established portalled editors that cannot yet use the shared native Sheet.
export default function useModalFocus(open, element, onClose, busy = false) {
  const close = useRef(onClose);
  const blocked = useRef(busy);
  close.current = onClose; blocked.current = busy;
  useEffect(() => {
    if (!open || !element.current) return;
    const root = element.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const controls = () => [...root.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]')].filter(item => item.getClientRects().length && item.tabIndex >= 0);
    (root.querySelector('input:not([type=hidden])') || controls()[0])?.focus({ preventScroll: true });
    const keydown = event => {
      if (!root.contains(document.activeElement)) return;
      if (event.key === 'Escape' && !blocked.current) { event.preventDefault(); event.stopPropagation(); close.current(); }
      if (event.key === 'Tab') {
        const list = controls(); if (!list.length) { event.preventDefault(); return; }
        const first = list[0], last = list[list.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    root.addEventListener('keydown', keydown);
    return () => { root.removeEventListener('keydown', keydown); document.body.style.overflow = overflow; if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [open, element]);
}
