import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../icons/Icon';

const MAX_W = 260;
const MARGIN = 8;

// Tooltip rendered in a portal and clamped to the viewport (never causes page overflow).
export default function InfoTip({ text, size = 13 }) {
  const btn = useRef(null);
  const tip = useRef(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ left: -9999, top: -9999 });

  useLayoutEffect(() => {
    if (!open || !btn.current || !tip.current) return;
    const b = btn.current.getBoundingClientRect();
    const t = tip.current.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    let left = b.left + b.width / 2 - t.width / 2;
    left = Math.max(MARGIN, Math.min(left, vw - t.width - MARGIN));
    let top = b.top - t.height - 8;
    if (top < MARGIN) top = b.bottom + 8;
    setPos({ left, top });
  }, [open]);

  if (!text) return null;
  const show = () => setOpen(true);
  const hide = () => { setOpen(false); setPos({ left: -9999, top: -9999 }); };

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-label="More information"
        className="text-fg-3 hover:text-fg-2 transition-colors inline-flex"
        onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}
      >
        <Icon name="info" size={size} />
      </button>
      {open && createPortal(
        <div
          ref={tip}
          role="tooltip"
          className="fixed z-[90] px-2.5 py-2 rounded-md border border-line-strong text-[11.5px] leading-[1.45] text-fg-2 shadow-xl pointer-events-none"
          style={{ left: pos.left, top: pos.top, maxWidth: MAX_W, background: 'var(--elevated)' }}
        >
          {text}
        </div>,
        document.body,
      )}
    </>
  );
}
