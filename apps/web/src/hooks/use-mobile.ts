import { createSignal, onCleanup } from 'solid-js';

const MOBILE_BREAKPOINT = 768;

export function useIsMobile() {
  const [isMobile, setIsMobile] = createSignal(
    window.innerWidth < MOBILE_BREAKPOINT
  );

  const handleResize = () => {
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
  };

  window.addEventListener('resize', handleResize);
  onCleanup(() => window.removeEventListener('resize', handleResize));

  return isMobile;
}
