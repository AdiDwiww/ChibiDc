import type { ReactNode } from 'react';

interface ModalShellProps {
  title: ReactNode;
  subtitle?: ReactNode;
  ariaLabel: string;
  maxWidth?: number;
  className?: string;
  hideClose?: boolean;
  onClose?: () => void;
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * Wrapper modal seragam (Cozy Pixel-Modern):
 * - max-width: min(94vw, maxWidth)
 * - max-height: 88dvh (anti-terpotong di HP landscape 844x390 & laptop kecil 800x500)
 * - Header tetap (tombol ✕ min 36x36px) + Body scrollable + Footer sticky selalu terlihat.
 */
export function ModalShell({
  title,
  subtitle,
  ariaLabel,
  maxWidth = 680,
  className = '',
  hideClose = false,
  onClose,
  footer,
  children,
}: ModalShellProps) {
  return (
    <div
      className="modal-backdrop"
      onClick={hideClose ? undefined : onClose}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        className={`modal-shell ${className}`.trim()}
        style={{ ['--modal-max-w' as string]: `${maxWidth}px` }}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <header className="modal-shell-header">
          <div className="modal-shell-heading">
            <h2 className="modal-shell-title">{title}</h2>
            {subtitle && <p className="modal-shell-subtitle">{subtitle}</p>}
          </div>
          {!hideClose && onClose && (
            <button
              type="button"
              className="ui-btn ui-btn-ghost modal-close-btn"
              onClick={onClose}
              aria-label="Tutup modal"
            >
              ✕
            </button>
          )}
        </header>

        <div className="modal-shell-body">{children}</div>

        {footer && <footer className="modal-shell-footer">{footer}</footer>}
      </div>
    </div>
  );
}
