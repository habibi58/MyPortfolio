import { useEffect, useRef } from 'react';
import type { KeyboardEvent, MouseEvent, TouchEvent } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { getLenisInstance } from '../../../hooks/useLenis';
import './Lightbox.css';

export interface LightboxImage {
  src: string;
  caption: string;
}

interface LightboxProps {
  images: LightboxImage[];
  /** Index of the image on show, or null when closed. */
  index: number | null;
  onChange: (index: number) => void;
  onClose: () => void;
}

const SWIPE_DISTANCE = 48;

/** Full-screen image viewer. The native dialog handles Escape, focus trapping and focus return. */
export const Lightbox = ({ images, index, onChange, onClose }: LightboxProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchStartX = useRef<number | null>(null);
  const isOpen = index !== null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;

    const lenis = getLenisInstance();
    const previousOverflow = document.documentElement.style.overflow;
    dialog.showModal();
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';

    return () => {
      dialog.close();
      document.documentElement.style.overflow = previousOverflow;
      lenis?.start();
    };
  }, [isOpen]);

  const image = index === null ? null : images[index];
  const hasMany = images.length > 1;

  const step = (amount: number) => {
    if (index === null || !hasMany) return;
    onChange((index + amount + images.length) % images.length);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') step(-1);
    if (event.key === 'ArrowRight') step(1);
  };

  const handleClick = (event: MouseEvent) => {
    if (event.target === event.currentTarget) onClose();
  };

  const handleTouchEnd = (event: TouchEvent) => {
    if (touchStartX.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(distance) > SWIPE_DISTANCE) step(distance < 0 ? 1 : -1);
  };

  return (
    <dialog
      ref={dialogRef}
      className="lightbox"
      aria-label="Image viewer"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={handleKeyDown}
      onClick={handleClick}
      onTouchStart={(event) => { touchStartX.current = event.touches[0].clientX; }}
      onTouchEnd={handleTouchEnd}
    >
      {image && index !== null && (
        <>
          <button type="button" className="lightbox-btn lightbox-close" onClick={onClose} aria-label="Close">
            <X size={22} aria-hidden="true" />
          </button>
          <figure>
            <img key={image.src} src={image.src} alt={image.caption} />
            <figcaption aria-live="polite">
              {image.caption}
              {hasMany && <span>{index + 1} of {images.length}</span>}
            </figcaption>
          </figure>
          {hasMany && (
            <>
              <button type="button" className="lightbox-btn lightbox-prev" onClick={() => step(-1)} aria-label="Previous photo">
                <ChevronLeft size={24} aria-hidden="true" />
              </button>
              <button type="button" className="lightbox-btn lightbox-next" onClick={() => step(1)} aria-label="Next photo">
                <ChevronRight size={24} aria-hidden="true" />
              </button>
            </>
          )}
        </>
      )}
    </dialog>
  );
};
