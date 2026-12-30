// Yes or no to each ad that waits, and what runs. The reason is in no form, so Enter in it never says yes.
import { useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { CodeBlock } from '@astryxdesign/core/CodeBlock';
import { Grid } from '@astryxdesign/core/Grid';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Selector } from '@astryxdesign/core/Selector';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Thumbnail } from '@astryxdesign/core/Thumbnail';
import { CheckCircleIcon, MegaphoneIcon } from '@heroicons/react/24/outline';
import { Page } from '../../kit/Page.tsx';
import { Empty, Failed, LoadingRows } from '../../kit/states.tsx';
import { wordsOf } from '../../kit/session.tsx';
import { LIMITS } from '../../worker/rules.js';
import { day, send, useLoad, type Offer, type PageToSee, type Reviews, type Running, type Waiting } from '../api.ts';
import { OURS, Preview, SHIP_AD } from '../Preview.tsx';

function Ask({ item, categories, onDone }: { item: Waiting; categories: Reviews['categories']; onDone: () => Promise<unknown> }) {
  const [category, setCategory] = useState(item.category);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setBusy] = useState(false);
  const decide = async (answer: 'yes' | 'no') => {
    setError('');
    setBusy(true);
    try {
      await send('/api/review', { card: String(item.id), answer, category, reason });
      await onDone();
    } catch (e) {
      setError(wordsOf(e));
    }
    setBusy(false);
  };
  const { card } = item;
  return (
    <Card padding={5}>
      <Grid columns={{ minWidth: 280, max: 2 }} gap={6}>
        <Preview title={`The ad of ${card.by}`} looks={['card']} card={{ ...card, label: 'Partner' }} />
        <VStack gap={4}>
          <MetadataList>
            <MetadataListItem label="A click opens"><Link href={card.link} isExternalLink rel="noopener noreferrer nofollow">{card.link}</Link></MetadataListItem>
            <MetadataListItem label="From">{`${item.login}, ${day(item.created)}`}</MetadataListItem>
            <MetadataListItem label="Our ad">{item.paid ? 'Paid ad, so ours is not needed' : item.proved ? 'On their page' : item.wantsToPay ? 'Not on their page. They offered to pay: if you say yes, their ad starts when you write the date it is paid to.' : 'Not on their page yet. If you say yes, their ad starts when ours is there.'}</MetadataListItem>
            {item.look.length > 0 && <MetadataListItem label="Look twice"><Badge variant="error" label={item.look.join(', ')} /></MetadataListItem>}
            {item.held && <MetadataListItem label="On hold">{`${item.held} A yes lets the ad run again.`}</MetadataListItem>}
            {item.keywords.length > 0 && <MetadataListItem label="Keywords">{`${item.keywords.join(', ')}. Say no if these do not fit the ad.`}</MetadataListItem>}
          </MetadataList>
          <Selector label="Category" value={category} onChange={(v) => setCategory(v ?? item.category)} options={Object.entries(categories).map(([value, label]) => ({ value, label }))} />
          <TextInput label="Reason, for a no" htmlName="reason" placeholder="What the partner should change" value={reason} onChange={(v) => setReason([...v].slice(0, LIMITS.reason).join(''))} />
          {error && <Banner status="error" title={error} />}
          <Text weight="semibold">Is this ad, and the site behind it, fine for a child to see?</Text>
          <HStack gap={2} wrap="wrap">
            <Button variant="primary" label="Yes, show it" isDisabled={isBusy} clickAction={() => decide('yes')} />
            <Button variant="destructive" label="No" isDisabled={isBusy} clickAction={() => decide('no')} />
          </HStack>
        </VStack>
      </Grid>
    </Card>
  );
}

function Runs({ item, onDone }: { item: Running; onDone: () => Promise<unknown> }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const hold = async (words: string) => {
    setError('');
    try {
      await send('/api/review/hold', { site: item.id, reason: words });
      await onDone();
    } catch (e) {
      setError(wordsOf(e));
    }
  };
  return (
    <Card padding={5}>
      <VStack gap={4}>
        <HStack gap={3} vAlign="center">
          <Thumbnail src={item.card.image} alt="" label={item.card.title} />
          <VStack gap={0}><Text weight="semibold">{item.card.title}</Text><Text type="supporting">{`${item.card.text} · ${item.card.by}`}</Text></VStack>
        </HStack>
        <MetadataList>
          <MetadataListItem label="Category">{item.category}</MetadataListItem>
          <MetadataListItem label="From">{item.login}</MetadataListItem>
          <MetadataListItem label="Keywords">{item.keywords.join(', ') || 'None'}</MetadataListItem>
          <MetadataListItem label="Our ad">{item.paid ? 'Paid ad, so ours is not needed' : !item.proved ? 'Not on their page' : item.misses ? `Missing for ${item.misses} ${item.misses === 1 ? 'day' : 'days'}` : 'On their page'}</MetadataListItem>
          {item.held && <MetadataListItem label="On hold">{item.held}</MetadataListItem>}
        </MetadataList>
        {item.reports.length > 0 && <List header={<Badge variant="error" label="Reports" />}>{item.reports.map((r, i) => <ListItem key={i} label={<Text>{r}</Text>} />)}</List>}
        {error && <Banner status="error" title={error} />}
        {item.held
          ? <HStack><Button label="Let it run again" clickAction={() => hold('')} /></HStack>
          : (
            <HStack gap={2} wrap="wrap" vAlign="end">
              <TextInput label="Reason" value={reason} onChange={(v) => setReason([...v].slice(0, LIMITS.reason).join(''))} />
              <Button variant="destructive" label="Stop this ad" isDisabled={!reason.trim()} clickAction={() => hold(reason)} />
            </HStack>
          )}
      </VStack>
    </Card>
  );
}

/** A partner with its own ad manager: open the page, see our ad, say so (docs/adr/0022). */
function See({ item, onDone }: { item: PageToSee; onDone: () => Promise<unknown> }) {
  const [error, setError] = useState('');
  const seen = async (answer: 'yes' | 'no') => {
    setError('');
    try {
      await send('/api/review/seen', { site: item.id, page: item.page, answer });
      await onDone();
    } catch (e) {
      setError(wordsOf(e));
    }
  };
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <Text display="block">{`${item.login} says our ad is on this page:`}</Text>
        <Link href={item.page} isExternalLink rel="noopener noreferrer nofollow">{item.page}</Link>
        <CodeBlock code={item.link} title="Our ad there must lead to this link" isWrapped width="100%" />
        <Preview title="Our ad" looks={['card']} card={{ ...OURS, label: 'Partner' }} />
        {error && <Banner status="error" title={error} />}
        <HStack gap={2} wrap="wrap">
          <Button variant="primary" label="Yes, our ad is there" clickAction={() => seen('yes')} />
          <Button variant="destructive" label="No, it is not there" clickAction={() => seen('no')} />
        </HStack>
        <Text type="supporting">If you press no, they see that on their page and can try again.</Text>
      </VStack>
    </Card>
  );
}

/** Someone who offers to pay (docs/adr/0023). The money is asked for and received outside this site. */
function Pays({ item, onDone }: { item: Offer; onDone: () => Promise<unknown> }) {
  const [until, setUntil] = useState(item.paidUntil ?? '');
  const [error, setError] = useState('');
  const paid = async (day: string) => {
    setError('');
    try {
      await send('/api/review/paid', { site: item.id, until: day });
      setUntil(day);
      await onDone();
    } catch (e) {
      setError(wordsOf(e));
    }
  };
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <Text weight="semibold">{`${item.title || item.name} · ${item.name}`}</Text>
        <MetadataList>
          <MetadataListItem label="From">{item.login}</MetadataListItem>
          <MetadataListItem label="Offers">{item.amount === null ? 'Offer taken back' : `€${item.amount} a month`}</MetadataListItem>
          {item.email && <MetadataListItem label="Email">{item.email}</MetadataListItem>}
          <MetadataListItem label="Their ad">{item.accepted ? 'You said yes' : 'Not accepted yet'}</MetadataListItem>
          <MetadataListItem label="Paid until">{item.paidUntil ?? 'Nothing paid'}</MetadataListItem>
        </MetadataList>
        <TextInput label="Paid until (year-month-day)" description="Write it only when the money has arrived." value={until} onChange={setUntil} />
        {error && <Banner status="error" title={error} />}
        <HStack gap={2} wrap="wrap">
          <Button variant="primary" label="Save date" isDisabled={!until.trim()} clickAction={() => paid(until.trim())} />
          {item.paidUntil && <Button variant="destructive" label="End the paid ad" clickAction={() => paid('')} />}
          {item.amount !== null && <Button variant="ghost" label="Do not take the offer" clickAction={async () => {
            try { await send('/api/review/decline', { site: item.id }); await onDone(); } catch (e) { setError(wordsOf(e)); }
          }} />}
        </HStack>
      </VStack>
    </Card>
  );
}

export default function Review() {
  const { data, error, load } = useLoad<Reviews>('/api/review');
  return (
    <Page title="Review" width="mixed" about="Say yes or no to each new ad. Then open each page below and see if our ad is there." actions={<Button label="The rules" href="/rules" />}>
      {!data ? (error ? <Failed message={error} onRetry={() => void load()} /> : <LoadingRows />) : (
        <VStack gap={8}>
          {error && <Banner status="error" title={error} />}
          <VStack gap={4}>
            <Heading level={2}>{`Ads to say yes or no to (${data.waiting.length})`}</Heading>
            {data.waiting.map((w) => <Ask key={w.id} item={w} categories={data.categories} onDone={load} />)}
            {!data.waiting.length && <Empty icon={CheckCircleIcon} title="No ad is waiting" message="When a partner sends an ad, you say yes or no to it here." />}
          </VStack>
          {data.pages.length > 0 && (
            <VStack gap={4}>
              <Heading level={2}>{`Pages to check (${data.pages.length})`}</Heading>
              {data.pages.map((s) => <See key={s.id} item={s} onDone={load} />)}
            </VStack>
          )}
          {data.offers.length > 0 && (
            <VStack gap={4}>
              <Heading level={2}>{`Offers to pay (${data.offers.length})`}</Heading>
              <Text display="block">Email each one, send an invoice, and write the date once the money has arrived. If you will not take an offer, tell them by email first: pressing the button deletes their address.</Text>
              {data.offers.map((o) => <Pays key={o.id} item={o} onDone={load} />)}
            </VStack>
          )}
          <Text type="supporting">{`People who added a product under Affiliates: ${data.makers}`}</Text>
          <VStack gap={4}>
            <Heading level={2}>{`Running (${data.running.length})`}</Heading>
            {data.running.map((r) => <Runs key={r.id} item={r} onDone={load} />)}
            {!data.running.length && (
              <VStack gap={3}>
                <Empty icon={MegaphoneIcon} title="No partner is live yet" message="Until then, our sites show our own ads:" />
                <Preview title="Flisk Ship" looks={['card']} card={SHIP_AD} />
                <Preview title="Our own ad" looks={['card']} card={OURS} />
              </VStack>
            )}
          </VStack>
        </VStack>
      )}
    </Page>
  );
}
