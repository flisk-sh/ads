// Flisk Partners: its name, its menu and its screens. A new screen is one file in src/pages and one line here.
import { lazy } from 'react';
import { CodeBracketIcon, CommandLineIcon, DocumentTextIcon, MegaphoneIcon, QuestionMarkCircleIcon, ScaleIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
import { CommandLineIcon as CommandLineSolid, ScaleIcon as ScaleSolid } from '@heroicons/react/24/solid';
import '@astryxdesign/theme-butter/theme.css';
import { butterTheme } from '@astryxdesign/theme-butter/built';
import { definePortal } from './kit/config.ts';
import { useLive } from './src/menu.ts';

export default definePortal({
  name: 'Flisk Partners',
  slug: 'ads',
  icon: MegaphoneIcon,
  color: 'purple',
  theme: butterTheme,
  whoFromCookie: true,
  create: { label: 'Add your site', to: '/new', needsSignIn: true },
  menu: [{ title: 'About', isTitleHidden: true, items: [{ label: 'Rules', to: '/rules', icon: ScaleIcon, selectedIcon: ScaleSolid, picture: 'doc' }, { label: 'API', to: '/developers', icon: CommandLineIcon, selectedIcon: CommandLineSolid, picture: 'doc' }] }],
  screens: [
    { path: '/', title: 'Cross-promotion', page: lazy(() => import('./src/pages/Start.tsx')), words: ['start', 'sites'] },
    { path: '/new', title: 'Add your site', page: lazy(() => import('./src/pages/NewCard.tsx')), words: ['add', 'create', 'site'] },
    { path: '/affiliates', title: 'Affiliates', page: lazy(() => import('./src/pages/Affiliates.tsx')), words: ['discount', 'code', 'sales', 'product'], needsSignIn: true },
    { path: '/spend', title: 'Ad cost tracker', page: lazy(() => import('./src/pages/Spend.tsx')), words: ['media buying', 'cost', 'google', 'reddit'], needsSignIn: true },
    { path: '/advertise', title: 'Advertise', page: lazy(() => import('./src/pages/Advertise.tsx')), words: ['advertise', 'sponsored', 'paid ad', 'price'] },
    { path: '/sites/:id', title: 'Your site', page: lazy(() => import('./src/pages/Card.tsx')), needsSignIn: true, isHidden: true },
    { path: '/developers', title: 'API', page: lazy(() => import('./src/pages/Developers.tsx')), words: ['key', 'mcp', 'agent', 'program'] },
    { path: '/rules', title: 'Rules', page: lazy(() => import('./src/pages/Rules.tsx')), words: ['categories', 'keywords', 'forbidden'] },
    { path: '/data', title: 'What Partners keeps', page: lazy(() => import('./src/pages/Data.tsx')), words: ['privacy', 'cookies', 'data'] },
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
