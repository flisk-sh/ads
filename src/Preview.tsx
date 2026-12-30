// An ad as our sites show it, drawn by public/preview.html in a frame (docs/adr/0012).
import { OwnPage } from '../kit/Window.tsx';
import { useLook } from '../kit/look.tsx';

export interface Shown { title: string; text: string; image: string; by: string; label?: string }

export const OURS: Shown = { title: 'Build and ship your own app', text: 'A free course in Node and React. Finish it and get a certificate.', image: '/course.png', by: 'learn.flisk.si', label: 'From Flisk' };

export const SHIP_AD: Shown = { title: 'Deploy in one click', text: 'Pick a GitHub repo and Flisk Ship puts it online, with a link to share.', image: '/ship.png', by: 'ship.flisk.si', label: 'From Flisk' };

/** `looks`: places of worker/places.js, or "card" for the ad alone. */
export function Preview({ title, looks, card }: { title: string; looks: string[]; card: Shown }) {
  const { mode } = useLook();
  return <OwnPage title={title} src="/preview.html" tell={{ type: 'ads:show', looks, card, scheme: mode === 'system' ? 'light dark' : mode }} />;
}
