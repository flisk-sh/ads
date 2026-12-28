// The menu says how the partner's cards are doing. Only what the Worker answered.
import { useEffect, useMemo, useState } from 'react';
import { CheckCircleIcon, HomeIcon, MegaphoneIcon, RectangleStackIcon, TicketIcon } from '@heroicons/react/24/outline';
import { CheckCircleIcon as CheckCircleSolid, HomeIcon as HomeSolid, MegaphoneIcon as MegaphoneSolid, RectangleStackIcon as RectangleStackSolid, TicketIcon as TicketSolid } from '@heroicons/react/24/solid';
import type { Live, MenuItem, Signal } from '../kit/config.ts';
import { useRoute } from '../kit/router.ts';
import { useSession } from '../kit/session.tsx';
import { CHANGED, readSites, type Site } from './api.ts';

export interface Known { sites?: Site[]; products?: number; waiting?: number }
const pathOf = (s: Site) => `/sites/${encodeURIComponent(s.id)}`;
const titleOf = (s: Site) => s.card?.title ?? (s.host || s.name);
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Next to "Cross-promotion": first what needs the partner, then what runs. */
export function cardsSignal(sites?: Site[]): Signal | undefined {
  if (!sites?.length) return undefined;
  const count = (tone: Site['tone']) => sites.filter((s) => s.tone === tone).length;
  if (count('error')) return { text: `${count('error')} to fix`, tone: 'bad' };
  if (count('success')) return { text: `${count('success')} live`, tone: 'good' };
  return count('warning') ? { text: `${count('warning')} not live yet`, tone: 'warn' } : undefined;
}

export function liveOf({ isSignedIn, isReviewer, known: { sites = [], products, waiting }, path }: { isSignedIn: boolean; isReviewer: boolean; known: Known; path: string }): Live {
  const now = sites.find((s) => pathOf(s) === path);
  const broken = sites.find((s) => s.tone === 'error');
  // What each one costs stands at the end of its row, until there is something of the person's own to say there.
  const tag = (text: string): Signal => ({ text, tone: 'quiet' });
  const advertise: MenuItem = { label: 'Advertise', to: '/advertise', icon: MegaphoneIcon, selectedIcon: MegaphoneSolid, picture: 'websites', signal: tag('paid') };
  const sections = isSignedIn ? [
    { title: 'Get visitors', items: [
      { label: 'Cross-promotion', to: '/', icon: RectangleStackIcon, selectedIcon: RectangleStackSolid, picture: 'stack', signal: cardsSignal(sites) ?? tag('free') },
      advertise,
    ] },
    { title: 'Get sales', items: [
      { label: 'Affiliates', to: '/affiliates', icon: TicketIcon, selectedIcon: TicketSolid, picture: 'business', signal: products ? tag(plural(products, 'product')) : tag('pay per sale') },
    ] },
    ...(isReviewer ? [{ title: 'Flisk', isTitleHidden: true, items: [{ label: 'Review', to: '/review', icon: CheckCircleIcon, selectedIcon: CheckCircleSolid, picture: 'checks', signal: waiting === undefined ? undefined : waiting ? { text: `${waiting} waiting`, tone: 'warn' as const } : { text: 'All done', tone: 'good' as const } }] }] : []),
  ] : [{ title: 'Flisk Partners', isTitleHidden: true, items: [{ label: 'Start', to: '/', icon: HomeIcon, selectedIcon: HomeSolid, picture: 'websites' }, advertise] }];
  return {
    scope: sites.length ? {
      label: 'Your sites', placeholder: 'Choose a site', now: now && pathOf(now), all: { label: 'All your sites', to: '/' },
      options: sites.map((s) => ({ label: titleOf(s), to: pathOf(s), about: s.name, status: { variant: s.tone, label: s.stateText } })),
    } : undefined,
    first: sections,
    // On the page of that ad the way to put it right is already open.
    alert: broken && broken !== now ? { title: titleOf(broken), detail: broken.stateText, action: 'Put it right', to: pathOf(broken) } : undefined,
  };
}

async function read(): Promise<Known> {
  // A call that failed leaves the rows without words.
  const answer = await readSites().catch(() => undefined);
  return { sites: answer?.sites, ...answer?.menu };
}

/** The menu follows who is signed in. The Worker checks a reviewer again for every answer. */
export function useLive(): Live {
  const { who } = useSession();
  const { path } = useRoute();
  const [known, setKnown] = useState<Known>({});
  const login = who?.login, isReviewer = Boolean(who?.marks?.includes('reviewer'));
  useEffect(() => {
    if (!login) return;
    let isOn = true;
    const ask = () => { void read().then((k) => { if (isOn) setKnown(k); }); };
    ask();
    addEventListener(CHANGED, ask);
    return () => { isOn = false; removeEventListener(CHANGED, ask); };
  }, [login]);
  return useMemo(() => liveOf({ isSignedIn: Boolean(login), isReviewer, known: login ? known : {}, path }), [login, isReviewer, known, path]);
}
