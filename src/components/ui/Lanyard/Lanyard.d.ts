import type { ComponentType } from 'react';

type Vector = [x: number, y: number, z: number];

declare const Lanyard: ComponentType<{
  position?: Vector;
  gravity?: Vector;
  fov?: number;
  isOnScreen?: boolean;
  hasArrived?: boolean;
}>;
export default Lanyard;
