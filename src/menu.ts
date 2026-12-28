// The menu says how the partner's cards are doing. Only what the Worker answered.
import { useEffect, useMemo, useState } from 'react';
import { BanknotesIcon, CheckCircleIcon, HomeIcon, MegaphoneIcon, RectangleStackIcon, TicketIcon } from '@heroicons/react/24/outline';
import { BanknotesIcon as BanknotesSolid, CheckCircleIcon as CheckCircleSolid, HomeIcon as HomeSolid, MegaphoneIcon as MegaphoneSolid, RectangleStackIcon as RectangleStackSolid, TicketIcon as TicketSolid } from '@heroicons/react/24/solid';
import type { Live, MenuItem, Signal } from '../kit/config.ts';
import { useRoute } from '../kit/router.ts';
import { useSession } from '../kit/session.tsx';
import { CHANGED, readSites, type Site } from './api.ts';

export interface Known { sites?: Site[]; products?: number; waiting?: number }
const pathOf = (s: Site) => `/sites/${encodeURIComponent(s.id)}`;
const titleOf = (s: Site) => s.card?.title ?? (s.host || s.name);
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Next to "Your sites": first what needs the partner, then what runs. */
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
  const items: MenuItem[] = isSignedIn ? [
    { label: 'Your sites', to: '/', icon: RectangleStackIcon, selectedIcon: RectangleStackSolid, picture: 'stack', signal: cardsSignal(sites) },
    { label: 'Affiliates', to: '/affiliates', icon: TicketIcon, selectedIcon: TicketSolid, picture: 'business', signal: products ? { text: plural(products, 'product'), tone: 'quiet' } : undefined },
    { label: 'Ads you paid for', to: '/spend', icon: BanknotesIcon, selectedIcon: BanknotesSolid, picture: 'business' },
    { label: 'Pay to be shown', to: '/advertise', icon: MegaphoneIcon, selectedIcon: MegaphoneSolid, picture: 'websites' },
    ...(isReviewer ? [{ label: 'Review', to: '/review', icon: CheckCircleIcon, selectedIcon: CheckCircleSolid, picture: 'checks', signal: waiting === undefined ? undefined : waiting ? { text: `${waiting} waiting`, tone: 'warn' as const } : { text: 'All done', tone: 'good' as const } }] : []),
  ] : [{ label: 'Start', to: '/', icon: HomeIcon, selectedIcon: HomeSolid, picture: 'websites' }, { label: 'Pay to be shown', to: '/advertise', icon: MegaphoneIcon, selectedIcon: MegaphoneSolid, picture: 'websites' }];
  return {
    scope: sites.length ? {
      label: 'Your sites', placeholder: 'Choose a site', now: now && pathOf(now), all: { label: 'All your sites', to: '/' },
      options: sites.map((s) => ({ label: titleOf(s), to: pathOf(s), about: s.name, status: { variant: s.tone, label: s.stateText } })),
    } : undefined,
    first: [{ title: 'Flisk Partners', isTitleHidden: true, items }],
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
