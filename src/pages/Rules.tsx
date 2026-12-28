import { Code } from '@astryxdesign/core/Code';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { VStack } from '@astryxdesign/core/Stack';
import { Table, type TableColumn } from '@astryxdesign/core/Table';
import { Heading, Text } from '@astryxdesign/core/Text';
import type { ReactNode } from 'react';
import { Page } from '../../kit/Page.tsx';
import { CATEGORIES, PLACES } from '../../worker/places.js';
import { keywordsToday } from '../../worker/words.js';

type Row = { id: string; name: string } & Record<string, unknown>;
const columns: TableColumn<Row>[] = [
  { key: 'name', header: 'Category' },
  ...Object.entries(PLACES).map(([key, p]) => ({ key, header: p.site, renderCell: (r: Row) => ((p.takes as string[]).includes(r.id) ? 'Yes' : 'No') })),
];
const rows: Row[] = Object.entries(CATEGORIES).map(([id, name]) => ({ id, name }));
export const Points = ({ items }: { items: ReactNode[] }) => <List listStyle="disc" density="compact">{items.map((item, i) => <ListItem key={i} label={<Text>{item}</Text>} />)}</List>;

const NEVER = [
  'Gambling, also with play money. Alcohol, tobacco, drugs, weapons.', 'Anything sexual, cruel or hateful.', 'Coins, trading, loans and "get rich" offers.', 'Medicine and health promises. Politics and elections.',
  'Downloads that install something, fake buttons and fake warnings.', 'Sites with pop-ups or redirects, and sites that copy the work of others.', 'Anything for people over 12 only.',
];

export default function Rules() {
  return (
    <Page title="Rules" width="mixed" about="Your card shows on our sites while our card shows on your page. Every partner gets the same share, big or small.">
      <VStack gap={8}>
        <VStack gap={3}><Heading level={2}>Where each category shows</Heading><Table<Row> data={rows} columns={columns} idKey="id" /></VStack>
        <VStack gap={3}><Heading level={2}>What we do not show</Heading><Points items={NEVER} /></VStack>
        <VStack gap={3}>
          <Heading level={2}>Keywords</Heading>
          <Points items={[
            <>Pick up to 3 from our list, which follows <Link href="https://trends.flisk.si/">Flisk Trends</Link>. You cannot type your own.</>,
            keywordsToday(undefined).map(([stands, rest]) => `${stands} ${rest}`.trim()).join(' '),
            'A keyword never gives you a place that your category does not have.',
            'The rules above still apply. A person looks at the keywords with the card, and a no is a no to the whole card.',
          ]} />
        </VStack>
        <VStack gap={3}>
          <Heading level={2}>Our card on your page</Heading>
          <Points items={[
            <>Leave it as it is, with the word "Partner" and with <Code>rel="sponsored"</Code>. Search engines ask for that on exchanged links.</>,
            'Put it where people see it. Do not ask anybody to click it, and do not click it yourself to help us.',
          ]} />
        </VStack>
        <Text display="block">We can stop a card that breaks a rule. We say why on your page here. <Link href="/data">What Partners keeps</Link> · <Link href="https://flisk.si/privacy/">Privacy</Link></Text>
      </VStack>
    </Page>
  );
}
