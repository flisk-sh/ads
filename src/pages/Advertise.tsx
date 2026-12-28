// Pay to be shown: the same ad, on our sites, without putting ours up (docs/adr/0023). No payment happens on this page.
import { useState, type ReactNode } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { List, ListItem } from '@astryxdesign/core/List';
import { HStack, StackItem, VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Page } from '../../kit/Page.tsx';
import { Failed, LoadingRows } from '../../kit/states.tsx';
import { useRoute } from '../../kit/router.ts';
import { signInUrl, useSession } from '../../kit/session.tsx';
import { LIMITS } from '../../worker/rules.js';
import { DONE } from '../../worker/words.js';
import { Preview } from '../Preview.tsx';
import { cut, Unsaved, useForm, useUnsaved, type Reload } from '../forms.tsx';
import { useLoad, useOnce, type Advertising } from '../api.ts';

const HOW = [
  ['1. Make your ad', 'Add your site and make your ad: a title, one line of text and a picture.'],
  ['2. Say what you would pay', 'For one month, in euros, and where we can email you. We never charge you again by ourselves.'],
  ['3. We write to you', 'If we agree, we email you an invoice: a bill that says how to pay. Nothing is paid on this website.'],
  ['4. Your ad shows', 'Marked "Sponsored", on Flisk Games, Videos, Voto and Ranker, until the date you paid for.'],
] as const;

type One = Advertising['sites'][number];
const PRICES = ['5', '20', '50'];
/** How public/preview.js calls each of our sites. */
const LOOKS: Record<string, string> = { 'Flisk Games': 'games-list', 'Flisk Videos': 'videos-home', Voto: 'voto-board', 'Flisk Ranker': 'ranker-side' };

/** One numbered part of the form. */
function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <Card padding={5}>
      <VStack gap={4}>
        <HStack gap={3} vAlign="center"><Badge variant="yellow" label={String(n)} /><Heading level={2}>{title}</Heading></HStack>
        {children}
      </VStack>
    </Card>
  );
}

/** One per site, all of them kept, so what was typed for one is still there after a look at another. */
function Offer({ site, reload, isShown }: { site: One; reload: Reload; isShown: boolean }) {
  const first = String(site.offer ?? '20');
  const [amount, setAmount] = useState(first);
  const [isOther, setIsOther] = useState(!PRICES.includes(first));
  const [email, setEmail] = useState(site.contact ?? '');
  const { error, submit } = useForm(reload, '/advertise');
  const isNarrow = useMediaQuery('(max-width: 1100px)');
  useUnsaved(amount !== first || email !== (site.contact ?? ''));
  const send = useOnce(async () => {
    // The server trims what it gets: the fields show the same, so they do not look unsaved.
    if (await submit(`/api/sites/${site.id}/offer`, { amount, email })) { setAmount(String(Number(amount))); setEmail(email.trim()); }
  });
  const takeBack = async () => { if (await submit(`/api/sites/${site.id}/withdraw`, {})) { setAmount('20'); setIsOther(false); setEmail(''); } };
  const pick = (v: string) => { setIsOther(v === 'other'); setAmount(v === 'other' ? '' : v); };

  const where = new Intl.ListFormat('en-GB').format(site.places);
  const card = { title: site.title ?? site.host, text: site.text ?? '', image: site.image ?? '/empty.svg', by: site.host, label: 'Sponsored' };

  if (!isShown) return null;

  const steps = (
    <VStack gap={4}>
      <Step n={1} title="Your price for one month">
        <SegmentedControl label="Price for one month" value={isOther ? 'other' : amount} onChange={pick} layout="fill">
          {PRICES.map((p) => <SegmentedControlItem key={p} value={p} label={`€${p}`} />)}
          <SegmentedControlItem value="other" label="Other" />
        </SegmentedControl>
        {isOther && <NumberInput label="Your price" units="€" isIntegerOnly min={LIMITS.amountMin} max={LIMITS.amountMax} value={amount === '' ? null : Number(amount)} onChange={(v) => setAmount(Number.isFinite(v) ? String(v) : '')} onEnter={() => void send()} />}
      </Step>
      <Step n={2} title="Where we answer you">
        <TextInput label="Your email address" size="lg" inputMode="email" autoCapitalize="none" hasSpellCheck={false} placeholder="you@example.com" description="Only the people who check ads see it." value={email} onChange={(v) => setEmail(cut(v, 254))} onEnter={() => void send()} />
      </Step>
      <Step n={3} title="Where your ad shows">
        <Preview title={`Your ad on ${where}`} looks={site.places.flatMap((p) => LOOKS[p] ?? [])} card={card} />
      </Step>
    </VStack>
  );

  const ad = <Preview title="Your ad" looks={['card']} card={card} />;
  const pay = (
    <VStack gap={3}>
      <Card padding={5}>
        <VStack gap={4}>
          <HStack vAlign="center"><StackItem size="fill"><Text color="secondary">One month</Text></StackItem><Heading level={2}>{amount ? `€${amount}` : '€…'}</Heading></HStack>
          {error && <Banner status="error" title={error} />}
          <Button variant="primary" size="lg" label={site.offer === null ? 'Send my offer' : 'Change my offer'} clickAction={send} />
          <Text type="supporting" justify="center" display="block">Nothing is paid on this website.</Text>
        </VStack>
      </Card>
      {site.offer !== null && (
        <VStack gap={2} hAlign="start">
          <Button variant="ghost" label="Delete my offer and email" clickAction={takeBack} />
          {site.paidUntil && <Text type="supporting">This does not stop an ad you paid for. About money back, answer our email.</Text>}
        </VStack>
      )}
    </VStack>
  );

  return (
    <VStack gap={4}>
      {site.paidUntil && <Banner status="success" title={site.accepted ? `Paid. Your ad shows on our sites until ${site.paidUntil}.` : `Paid until ${site.paidUntil}. Your ad starts when we say yes to it.`} />}
      {site.offer !== null && !site.paidUntil && <Banner status="info" title={`You offered €${site.offer} a month. We will write to ${site.contact}.`} />}
      {!site.hasAd || !site.places.length ? (
        <Card padding={5}>
          <VStack gap={4} hAlign="start">
            <Heading level={2}>{site.title ?? site.host}</Heading>
            <Text display="block">{site.hasAd ? 'No site of ours shows its category yet.' : 'This site has no ad yet.'}</Text>
            {!site.hasAd && <Button variant="primary" label="Make your ad" href={`/sites/${site.id}`} />}
            {error && <Banner status="error" title={error} />}
            {site.offer !== null && <Button variant="ghost" label="Delete my offer and email" clickAction={takeBack} />}
          </VStack>
        </Card>
      ) : isNarrow ? <VStack gap={4}>{ad}{steps}{pay}</VStack> : (
        <HStack gap={5} vAlign="start"><StackItem size="fill">{steps}</StackItem><VStack width={320} gap={3}>{ad}{pay}</VStack></HStack>
      )}
    </VStack>
  );
}

function Yours() {
  const { data, error, load } = useLoad<Advertising>('/api/advertise');
  const [chosen, setChosen] = useState('');
  if (!data) return error ? <Failed message={error} onRetry={() => void load()} /> : <LoadingRows />;
  const site = data.sites.find((s) => s.id === chosen) ?? data.sites[0];
  if (!site) return <VStack gap={3}><Text display="block">First add the site you want people to visit.</Text><HStack><Button variant="primary" label="Add your site" href="/new" /></HStack></VStack>;
  return (
    <Unsaved>
      <VStack gap={4}>
        {error && <Banner status="error" title={error} />}
        {data.sites.length > 1 && <Selector label="Which site?" value={site.id} onChange={setChosen} options={data.sites.map((s) => ({ value: s.id, label: s.title ?? s.host }))} />}
        {data.sites.map((s) => <Offer key={s.id} site={s} reload={load} isShown={s.id === site.id} />)}
      </VStack>
    </Unsaved>
  );
}

export default function Advertise() {
  const { who } = useSession();
  const done = useRoute().query.get('done');
  return (
    <Page title="Advertise" width="wide" about="You pay for a month, we show your ad on Flisk Games, Videos, Voto and Ranker. Nothing to put on your site.">
      <VStack gap={6}>
        {done && done in DONE && <Banner status="success" title={DONE[done as keyof typeof DONE]} />}
        {!who && <List header="How it works">{HOW.map(([label, text]) => <ListItem key={label} label={label} description={<Text type="supporting" display="block">{text}</Text>} />)}</List>}
        {who ? <Yours /> : <HStack><Button variant="primary" label="Start with GitHub" href={signInUrl('/advertise')} /></HStack>}
        <Text type="supporting" display="block">{`A person checks every ad, paid or not. If we agree to your price, we email you a bill, and we never charge you again by ourselves. You pay so that you do not need our ad on your site. A paid ad gets the same chance to show as every other ad, not a better place. We do not count who sees an ad, so we cannot promise a number of visitors. The smallest offer is €${LIMITS.amountMin} a month.`}</Text>
      </VStack>
    </Page>
  );
}
