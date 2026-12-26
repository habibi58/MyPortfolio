// The ID card for phones and tablets. Drag it with a finger, let go and it swings; tap it to see the back.
import { useEffect, useRef } from 'react';
import cardBack from '../../assets/textures/badge-back.webp';
import cardFront from '../../assets/textures/badge-front.webp';
import strapPicture from '../../assets/textures/lanyard-jason.webp';
import { createSwing } from './swingBadge';

/** Fingers that move less than this many pixels are tapping, not dragging. */
const TAP_DISTANCE = 7;
/** Holding still for this many milliseconds grabs the card for any direction. */
const HOLD_TIME = 130;

export const SwingingBadge = () => {
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const strap = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = root.current!;
    const handle = card.current!;
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const swing = createSwing({ card: handle, strap: strap.current!, strapPicture, isStill });
    swing.resize();
    const sizes = new ResizeObserver(swing.resize);
    sizes.observe(box);

    const view = new IntersectionObserver((changes) => {
      // A busy phone reports several changes at once. Only the newest one is still true.
      const { isIntersecting, intersectionRatio } = changes[changes.length - 1];
      if (!isIntersecting) return swing.stop();
      // The first swing waits until most of the card can be seen.
      if (intersectionRatio > 0.45) box.dataset.shown = 'true';
      if (box.dataset.shown) swing.start();
    }, { threshold: [0, 0.5] });
    view.observe(box);

    let start = { x: 0, y: 0 };
    let farthest = 0;
    let state: 'free' | 'waiting' | 'held' = 'free';
    let timer = 0;

    const press = (x: number, y: number) => {
      start = { x, y };
      farthest = 0;
    };
    const hold = () => {
      clearTimeout(timer);
      state = 'held';
      box.dataset.held = 'true';
      swing.grab(start.x, start.y);
    };
    const pull = (x: number, y: number) => {
      farthest = Math.max(farthest, Math.hypot(x - start.x, y - start.y));
      swing.pull(x, y);
    };
    const letGo = (isTap: boolean) => {
      clearTimeout(timer);
      if (state === 'held') swing.letGo();
      if (state !== 'free' && isTap && farthest < TAP_DISTANCE) swing.flip();
      state = 'free';
      delete box.dataset.held;
    };

    const touchStart = ({ touches }: TouchEvent) => {
      if (touches.length > 1) return letGo(false);
      press(touches[0].clientX, touches[0].clientY);
      state = 'waiting';
      timer = window.setTimeout(hold, HOLD_TIME);
    };
    const touchMove = (event: TouchEvent) => {
      const { clientX, clientY } = event.touches[0];
      if (state === 'waiting') {
        const aside = Math.abs(clientX - start.x);
        const up = start.y - clientY;
        if (Math.hypot(aside, up) < 3) return;
        // A finger that swipes up wants to read on, so the page scrolls. Every other way moves the card.
        if (up > aside) {
          clearTimeout(timer);
          state = 'free';
          return;
        }
        hold();
      }
      if (state !== 'held') return;
      if (event.cancelable) event.preventDefault();
      pull(clientX, clientY);
    };
    const touchEnd = () => letGo(true);
    const touchCancel = () => letGo(false);

    // For a mouse in a narrow window.
    const mouseDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || event.button !== 0) return;
      handle.setPointerCapture(event.pointerId);
      press(event.clientX, event.clientY);
      hold();
    };
    const mouseMove = (event: PointerEvent) => event.pointerType !== 'touch' && state === 'held' && pull(event.clientX, event.clientY);
    const mouseUp = (event: PointerEvent) => event.pointerType !== 'touch' && letGo(event.type === 'pointerup');
    /** A long press would open the phone's menu for pictures. */
    const noMenu = (event: Event) => event.preventDefault();

    handle.addEventListener('touchstart', touchStart, { passive: true });
    handle.addEventListener('touchmove', touchMove, { passive: false });
    handle.addEventListener('touchend', touchEnd);
    handle.addEventListener('touchcancel', touchCancel);
    handle.addEventListener('pointerdown', mouseDown);
    handle.addEventListener('pointermove', mouseMove);
    handle.addEventListener('pointerup', mouseUp);
    handle.addEventListener('pointercancel', mouseUp);
    handle.addEventListener('contextmenu', noMenu);
    return () => {
      clearTimeout(timer);
      swing.stop();
      sizes.disconnect();
      view.disconnect();
      handle.removeEventListener('touchstart', touchStart);
      handle.removeEventListener('touchmove', touchMove);
      handle.removeEventListener('touchend', touchEnd);
      handle.removeEventListener('touchcancel', touchCancel);
      handle.removeEventListener('pointerdown', mouseDown);
      handle.removeEventListener('pointermove', mouseMove);
      handle.removeEventListener('pointerup', mouseUp);
      handle.removeEventListener('pointercancel', mouseUp);
      handle.removeEventListener('contextmenu', noMenu);
    };
  }, []);

  return (
    <div ref={root} className="about-badge">
      <div ref={card} className="badge-card">
        <img
          src={cardFront}
          alt="Glossy ID card on a blue strap, with a photo of Jason by the sea. Jason Celoza, Data and AI Engineer, Binangonan, Philippines"
          width={760}
          height={1304}
          fetchPriority="low"
          draggable={false}
        />
        <img className="is-back" src={cardBack} alt="" width={760} height={1304} fetchPriority="low" draggable={false} />
        <span className="badge-glare" />
      </div>
      <canvas ref={strap} className="badge-strap" aria-hidden="true" />
    </div>
  );
};
