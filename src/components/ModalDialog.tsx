import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../i18n';

interface ModalDialogProps {
  open: boolean;
  title: string;
  className?: string;
  headerExtra?: ReactNode;
  bodyRef?: RefObject<HTMLDivElement | null>;
  /** Lorsque true, le contenu enfant gère son propre en-tête et corps (écrans plein écran) */
  customChrome?: boolean;
  ariaLabel?: string;
  /** Retourne true si Échap a été géré en interne (ex. retour sous-page) sans fermer la fenêtre */
  onEscape?: () => boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Boîte de dialogue modale native <dialog> avec showModal(),
 * closedby="any" et repli de fermeture au clic extérieur pour Safari.
 */
export function ModalDialog({
  open,
  title,
  className,
  headerExtra,
  bodyRef,
  customChrome = false,
  ariaLabel,
  onEscape,
  onClose,
  children,
}: ModalDialogProps) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const onEscapeRef = useRef(onEscape);
  onEscapeRef.current = onEscape;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      try {
        window.getSelection()?.removeAllRanges();
      } catch {
        // Ignorer
      }
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e: Event) => {
      if (onEscapeRef.current && onEscapeRef.current()) {
        e.preventDefault();
      }
    };

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);

    // Repli light-dismiss pour les navigateurs sans support natif de closedby="any"
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        pressedOutside = isOutside(e);
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        if (pressedOutside && isOutside(e) && dialog.open) {
          dialog.close();
        }
        pressedOutside = false;
      }
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      className={className ? `serom-dialog ${className}` : 'serom-dialog'}
      aria-labelledby={customChrome ? undefined : titleId}
      aria-label={customChrome ? ariaLabel || title : undefined}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {customChrome ? (
        children
      ) : (
        <>
          <div className="serom-dialog-header">
            <h1 id={titleId} className="serom-dialog-title">
              {title}
            </h1>
            <button
              type="button"
              className="serom-dialog-close"
              onClick={() => dialogRef.current?.close()}
              aria-label={t.common.closeWindow}
            >
              <X size={18} />
            </button>
          </div>
          {headerExtra && (
            <div className="serom-dialog-subheader">{headerExtra}</div>
          )}
          <div ref={bodyRef} className="serom-dialog-body">
            {children}
          </div>
        </>
      )}
    </dialog>
  );
}
