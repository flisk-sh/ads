// A partner's cards: how many are live or wait, and one row for each site.
import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Grid } from '@astryxdesign/core/Grid';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Table, type TableColumn } from '@astryxdesign/core/Table';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Thumbnail } from '@astryxdesign/core/Thumbnail';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { Page } from '../../kit/Page.tsx';
import { Failed, LoadingRows } from '../../kit/states.tsx';
import { useRoute } from '../../kit/router.ts';
import { wordsOf } from '../../kit/session.tsx';
import { AddSite } from '../AddSite.tsx';
import { day, send, useLoad, type Site } from '../api.ts';
import { DONE } from '../../worker/words.js';

const onPage = (s: Site) => (!s.proved ? 'Not found yet' : s.misses ? `Missing for ${s.misses} ${s.misses === 1 ? 'day' : 'days'}` : 'Found');
const where = (s: Site) => s.places.map((p) => p.replace('Flisk ', '')).join(', ') || 'No place yet';
// A status is words and a dot: a long one wraps, where a badge would be cut.
const status = (s: Site) => <HStack gap={2} vAlign="center"><StatusDot variant={s.tone} label={s.stateText} /><Text>{s.stateText}</Text></HStack>;
const picture = (s: Site) => <Thumbnail src={s.card?.image ?? '/empty.svg'} alt="" label={s.name} />;

type Row = Site & Record<string, unknown>;
const columns: TableColumn<Row>[] = [
  { key: 'card', header: 'Your ad', renderCell: (s) => (
    <HStack gap={3} vAlign="center">
      {picture(s)}
      <VStack gap={0}><Link href={`/sites/${s.id}`} weight="semibold">{s.card?.title ?? 'No ad of yours yet'}</Link><Text type="supporting">{s.name}</Text></VStack>
    </HStack>
  ) },
  { key: 'state', header: 'Status', renderCell: status },
  { key: 'places', header: 'Shows on', renderCell: where },
  { key: 'proved', header: 'Our ad on your page', renderCell: (s) => <VStack gap={0}><Text>{onPage(s)}</Text>{s.checked && <Text type="supporting">{day(s.checked)}</Text>}</VStack> },
  { key: 'keywords', header: 'Keywords', renderCell: (s) => s.keywords.join(', ') || 'None' },
];

function Leave() {
  const [sure, setSure] = useState(false);
  const [error, setError] = useState('');
  const forget = async () => {
    try {
      await send('/api/forget', { sure: sure ? 'yes' : '' });
      location.assign('/?done=forgotten');
    } catch (e) {
      setError(wordsOf(e));
    }
  };
  return (
    <Collapsible trigger="Leave Flisk Partners" defaultIsOpen={false}>
      <VStack gap={3} hAlign="start">
        <Text>Deletes your sites, your ads, your products and codes in Affiliates, your ad costs, your offers to pay and email, your API key, and the reports you sent.</Text>
        <CheckboxInput label="Yes, delete everything about me here" value={sure} onChange={setSure} />
        {error && <Banner status="error" title={error} />}
        <Button variant="destructive" label="Delete everything" clickAction={forget} />
      </VStack>
    </Collapsible>
  );
}

export default function Cards() {
  const { data, error, load } = useLoad<{ sites: Site[]; most: number; menu?: { waiting?: number } }>('/api/sites');
  const checks = data?.menu?.waiting ?? 0;
  const isPhone = useMediaQuery('(max-width: 768px)');
  const done = useRoute().query.get('done');
  const sites = data?.sites ?? [];
  const count = (...states: string[]) => sites.filter((s) => states.includes(s.state)).length;
  const full = data ? sites.length >= data.most : false;
  return (
    <Page title="Cross-promotion" width="wide" about={data ? `You show our ad on your site, we show yours on ours. ${sites.length ? `${sites.length} of ${data.most} sites.` : 'You have no site here yet.'}` : undefined}
      // Beside the menu there is the button already; on a phone the menu is closed.
      actions={isPhone && sites.length && !full ? <Button variant="primary" label="Add your site" href="/new" /> : undefined}>
      <VStack gap={6}>
        {done && done in DONE && <Banner status="success" title={DONE[done as keyof typeof DONE]} />}
        {checks > 0 && <Banner status="info" title={`Partners are waiting for you: ${checks} to check.`} endContent={<Link href="/review">Open Review</Link>} />}
        {!data && (error ? <Failed message={error} onRetry={() => void load()} /> : <LoadingRows />)}
        {data && !sites.length && (
          <Card maxWidth={640} padding={6}>
            <VStack gap={4}><Heading level={2}>Add your first site</Heading><Text>Your site shows our ad, and our sites show yours.</Text><AddSite /></VStack>
          </Card>
        )}
        {sites.length > 0 && (
          <>
            <Grid columns={3} gap={3}>
              {([['Live', count('live')], ['Waiting for us', count('waiting', 'category')], ['Waiting for you', count('card', 'snippet', 'no', 'stopped', 'held')]] as const).map(([label, n]) => (
                <Card key={label}><VStack gap={1}><Text type="display-2" hasTabularNumbers>{n}</Text><Text type="supporting">{label}</Text></VStack></Card>
              ))}
            </Grid>
            {isPhone
              ? (
                <List hasDividers>
                  {sites.map((s) => (
                    <ListItem key={s.id} href={`/sites/${s.id}`} align="start" startContent={picture(s)} label={s.card?.title ?? 'No ad of yours yet'}
                      description={<VStack gap={1} hAlign="start"><Text type="supporting">{s.name}</Text>{status(s)}<Text type="supporting">{`Our ad: ${onPage(s)}. Shows on: ${where(s)}.`}</Text></VStack>} />
                  ))}
                </List>
              )
              : <Table<Row> data={sites as Row[]} columns={columns} idKey="id" hasHover />}
            {full && <Text>{`You have ${data?.most} sites, the most one person can have. Delete one to add another.`}</Text>}
          </>
        )}
        {data && <Leave />}
      </VStack>
    </Page>
  );
}
