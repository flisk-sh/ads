// What partners.flisk.si keeps. The address /privacy goes to Flisk's own page (public/_redirects).
import { Code } from '@astryxdesign/core/Code';
import { Link } from '@astryxdesign/core/Link';
import { VStack } from '@astryxdesign/core/Stack';
import { Table } from '@astryxdesign/core/Table';
import { Heading, Text } from '@astryxdesign/core/Text';
import type { ReactNode } from 'react';
import { Page } from '../../kit/Page.tsx';

const Part = ({ title, children }: { title: string; children: ReactNode }) => <VStack gap={3}><Heading level={2}>{title}</Heading>{children}</VStack>;
const KEPT = [
  ['Your GitHub name and number', 'Until you delete your last site, product, ad cost entry and API key'], ['Your sites, their categories, your ads and pictures', 'Until you delete the site. Of older ads only the last accepted one is kept'],
  ['The keywords of your ad (up to 3, from our list)', 'As long as the ad'], ['The results of the last 30 looks at your page', 'Until you delete the site'], ['Who said yes or no to your ad, when and why', 'Until you delete the site'],
  ['Your products in Affiliates: name, address and reward', 'Until you delete the product'], ['Their codes, the label of each code and the sales you wrote', 'Until you delete the code or the product'],
  ['Ad cost tracker: where you bought an ad, the money, visitors and sales you wrote', 'Until you delete the entry'],
  ['Advertise: the amount you offered and your email address', 'Until you take the offer back or delete the site'],
  ['An API key, only as a hash, and how many calls it made today', 'Until you delete the key'],
  ['With an own ad manager: the page that shows our ad, and when a person saw it there', 'Until you delete the site'],
].map(([what, long]) => ({ what: what!, long: long! }));
const COOKIES = [
  { name: '__Host-flisk_ads', holds: 'Your GitHub name and number, and a signature. It keeps you signed in', long: '7 days' },
  { name: '__Host-flisk_ads_who', holds: 'Your GitHub name and number, so that the page knows what to show', long: '7 days' },
  { name: '__Host-flisk_ads_state', holds: 'A random value that protects the sign-in', long: '10 minutes' },
];

export default function Data() {
  return (
    <Page title="What Partners keeps" width="mixed" about="What partners.flisk.si keeps, and who can see it.">
      <VStack gap={8}>
        <Part title="When you see an ad"><Text display="block">Nothing about you is kept. Every visitor of a page gets the same list of cards. We do not count who saw one. Cloudflare, which runs this site, gets your IP address to send you the picture. Flisk Analytics counts clicks on Flisk sites, without cookies.</Text></Part>
        <Part title="When you are a partner">
          <Table data={KEPT} columns={[{ key: 'what', header: 'What' }, { key: 'long', header: 'How long' }]} idKey="what" />
          <Text display="block">Everybody can see your ad and the name of your site. Only you and the people who check ads see the rest about your sites. The people who check ads see your offer and email address. What you write in the ad cost tracker is shown to nobody else. Your products and codes are shown to nobody else; the people who check ads see only how many people have a product.</Text>
        </Part>
        <Part title="When you report an ad"><Text display="block">We keep your GitHub number and what you wrote until a person has settled the report, or until you press Delete everything on <Link href="/">Cross-promotion</Link>.</Text></Part>
        <Part title="When a page breaks"><Text display="block">If a script of one of our pages fails in your browser, it tells partners.flisk.si, which writes a row to traces.flisk.si: the type of the error, a fixed sentence about its kind, the script and line, and the first part of the page’s path. It never holds words of the error message, your name or IP address or anything you typed, and it is deleted after 14 days.</Text></Part>
        <Part title="Cookies">
          <Table data={COOKIES} columns={[{ key: 'name', header: 'Cookie', renderCell: (c) => <Code>{c.name}</Code> }, { key: 'holds', header: 'What it holds' }, { key: 'long', header: 'How long' }]} idKey="name" />
          <Text display="block">The Flisk bar at the top sets its own cookies for all flisk.si sites, for the look and the products you opened. Flisk Analytics keeps a random visit id in <Code>sessionStorage</Code> until you close the tab.</Text>
        </Part>
        <Part title="Who else gets something"><Text display="block">When you open one of your sites here, we read a public file of <Link href="https://trends.flisk.si/">Flisk Trends</Link> (at most once a day, kept by Cloudflare). We send nothing to it about you or your visitors. login.flisk.si signs you in with GitHub. The typeface loads from raw.githubusercontent.com. Once a day we open the page you gave us, as <Code>flisk-ads/1.0</Code>.</Text></Part>
        <Text display="block">Questions: <Link href="https://github.com/flisk-sh/ads/issues">open an issue</Link>. Issues are public.</Text>
      </VStack>
    </Page>
  );
}
