import { useId } from 'react';

/** Per-instance SVG id: web ids are global in the DOM, so two instances must not share one. */
export function useSvgId(name: string): string {
  return `${name}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
}
