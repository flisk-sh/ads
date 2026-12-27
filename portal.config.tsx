// Flisk Ads: its name, its menu and its screens. A new screen is one file in src/pages and one line here.
import { lazy, useMemo } from 'react';
import { CheckCircleIcon, CodeBracketIcon, DocumentTextIcon, HomeIcon, MegaphoneIcon, QuestionMarkCircleIcon, RectangleStackIcon, ScaleIcon, ShieldCheckIcon, TicketIcon } from '@heroicons/react/24/outline';
import { CheckCircleIcon as CheckCircleSolid, HomeIcon as HomeSolid, RectangleStackIcon as RectangleStackSolid, ScaleIcon as ScaleSolid, TicketIcon as TicketSolid } from '@heroicons/react/24/solid';
import { definePortal, type Live } from './kit/config.ts';
import { useSession } from './kit/session.tsx';

/** The menu follows who is signed in. The Worker checks a reviewer again for every answer. */
function useLive(): Live {
  const { who } = useSession();
  return useMemo(() => ({
    first: [{
      title: 'Flisk Ads', isTitleHidden: true, items: who
        ? [{ label: 'Cards', to: '/', icon: RectangleStackIcon, selectedIcon: RectangleStackSolid }, { label: 'Affiliates', to: '/affiliates', icon: TicketIcon, selectedIcon: TicketSolid }, ...(who.marks?.includes('reviewer') ? [{ label: 'Review', to: '/review', icon: CheckCircleIcon, selectedIcon: CheckCircleSolid }] : [])]
        : [{ label: 'Start', to: '/', icon: HomeIcon, selectedIcon: HomeSolid }],
    }],
  }), [who]);
}

export default definePortal({
  name: 'Flisk Ads',
  slug: 'ads',
  icon: MegaphoneIcon,
  color: 'purple',
  whoFromCookie: true,
  create: { label: 'New card', to: '/new', needsSignIn: true },
  menu: [{ title: 'About', isTitleHidden: true, items: [{ label: 'Rules', to: '/rules', icon: ScaleIcon, selectedIcon: ScaleSolid }] }],
  screens: [
    { path: '/', title: 'Cards', page: lazy(() => import('./src/pages/Start.tsx')), words: ['start', 'sites'] },
    { path: '/new', title: 'New card', page: lazy(() => import('./src/pages/NewCard.tsx')), words: ['add', 'create', 'site'], needsSignIn: true },
    { path: '/affiliates', title: 'Affiliates', page: lazy(() => import('./src/pages/Affiliates.tsx')), words: ['discount', 'code', 'sales', 'product'], needsSignIn: true },
    { path: '/sites/:id', title: 'Card', page: lazy(() => import('./src/pages/Card.tsx')), needsSignIn: true, isHidden: true },
    { path: '/rules', title: 'Rules', page: lazy(() => import('./src/pages/Rules.tsx')), words: ['categories', 'keywords', 'forbidden'] },
    { path: '/data', title: 'What Ads keeps', page: lazy(() => import('./src/pages/Data.tsx')), words: ['privacy', 'cookies', 'data'] },
    { path: '/review', title: 'Review', page: lazy(() => import('./src/pages/Review.tsx')), needsSignIn: true, isHidden: true },
    { path: '/report', title: 'Report a card', page: lazy(() => import('./src/pages/Report.tsx')), needsSignIn: true, isHidden: true },
  ],
  links: [
    { label: 'Help', href: 'https://github.com/flisk-sh/ads/issues', icon: QuestionMarkCircleIcon },
    { label: 'Source', href: 'https://github.com/flisk-sh/ads', icon: CodeBracketIcon },
    { label: 'Privacy', href: 'https://flisk.si/privacy/', icon: ShieldCheckIcon },
    { label: 'Terms', href: 'https://flisk.si/terms/', icon: DocumentTextIcon },
  ],
  useLive,
});
