import LottieModule from 'lottie-react';
import { useReducedMotion } from '../lib/useReducedMotion';

// lottie-react est publié en CommonJS : selon l'outil (Vite en dev, build, tests), l'import par défaut
// donne soit le composant, soit le module entier { default: composant }. On prend le composant dans les deux cas.
const Lottie = ((LottieModule as unknown as { default?: typeof LottieModule }).default ?? LottieModule) as typeof LottieModule;

/** Animation Lottie : figée sur sa première image si l'utilisateur réduit les animations. */
export function LottiePlayer({ data, size, loop = true }: { data: unknown; size: number; loop?: boolean }) {
  const reduced = useReducedMotion();
  return (
    <Lottie
      animationData={data}
      loop={reduced ? false : loop}
      autoplay={!reduced}
      style={{ width: size, height: size, margin: '0 auto' }}
      aria-hidden
    />
  );
}
