// A card as our sites show it, drawn by public/preview.html in a frame (docs/adr/0012).
import { OwnPage } from '../kit/Window.tsx';
import { useLook } from '../kit/look.tsx';

export interface Shown { title: string; text: string; image: string; by: string; label?: string }

export const OURS: Shown = { title: 'Build and ship your own app', text: 'A free course in Node and React. Finish it and get a certificate.', image: '/course.png', by: 'learn.flisk.si', label: 'From Flisk' };

/** `looks`: places of worker/places.js, or "card" for the card alone. */
export function Preview({ title, looks, card }: { title: string; looks: string[]; card: Shown }) {
  const { mode } = useLook();
  return <OwnPage title={title} src="/preview.html" tell={{ type: 'ads:show', looks, card, scheme: mode === 'system' ? 'light dark' : mode }} />;
}
