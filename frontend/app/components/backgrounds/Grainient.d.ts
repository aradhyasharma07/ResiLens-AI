import type { CSSProperties, HTMLAttributes } from "react";

export interface GrainientProps extends HTMLAttributes<HTMLDivElement> {
  colors?: string[];
  type?: "linear" | "radial" | "conic" | "diamond";
  angle?: number;
  bands?: number;
  speed?: number;
  flow?: number;
  scale?: number;
  softness?: number;
  silk?: number;
  grainAmount?: number;
  grainSize?: number;
  grainAnimated?: boolean;
  contrast?: number;
  saturation?: number;
  variation?: number;
  interactive?: boolean;
  stir?: number;
  clickSwirl?: boolean;
  intro?: boolean;
  lightMode?: boolean;
  paused?: boolean;
  dpr?: number;
  onFallback?: () => void;
  className?: string;
  style?: CSSProperties;
}

declare const Grainient: React.FC<GrainientProps>;
export default Grainient;
