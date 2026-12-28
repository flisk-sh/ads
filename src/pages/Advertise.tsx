// Pay to be shown: the same ad, on our sites, without putting ours up (docs/adr/0023). No payment happens on this page.
import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { List, ListItem } from '@astryxdesign/core/List';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Page } from '../../kit/Page.tsx';
import { Failed, LoadingRows } from '../../kit/states.tsx';
import { useRoute } from '../../kit/router.ts';
import { signInUrl, useSession } from '../../kit/session.tsx';
import { LIMITS } from '../../worker/rules.js';
import { DONE } from '../../worker/words.js';
import { cut, Unsaved, useForm, useUnsaved, type Reload } from '../forms.tsx';
import { useLoad, useOnce, type Advertising } from '../api.ts';

const HOW = [
  ['1. Make your ad', 'Add your site and make your ad: a title, one line of text and a picture.'],
  ['2. Say what you would pay', 'For one month, in euros, and where we can email you. We never charge you again by ourselves.'],
  ['3. We write to you', 'If we agree, we email you an invoice: a bill that says how to pay. Nothing is paid on this website.'],
  ['4. Your ad shows', 'Marked "Sponsored", on Flisk Games, Videos, Voto and Ranker, until the date you paid for.'],
] as const;

type One = Advertising['sites'][number];

function Offer({ site, reload }: { site: One; reload: Reload }) {
  const [amount, setAmount] = useState(String(site.offer ?? ''));
  const [email, setEmail] = useState(site.contact ?? '');
  const { error, submit } = useForm(reload, '/advertise');
  useUnsaved(amount !== String(site.offer ?? '') || email !== (site.contact ?? ''));
  const send = useOnce(async () => {
    // The server trims what it gets: the fields show the same, so they do not look unsaved.
    if (await submit(`/api/sites/${site.id}/offer`, { amount, email })) { setAmount(String(Number(amount))); setEmail(email.trim()); }
  });
  const takeBack = async () => { if (await submit(`/api/sites/${site.id}/withdraw`, {})) { setAmount(''); setEmail(''); } };
  const where = new Intl.ListFormat('en-GB').format(site.places);
  return (
    <Card padding={5}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2}>{site.title ?? site.host}</Heading>
          <Text type="supporting">{site.places.length ? `${site.name}. It would show on ${where}.` : `${site.name}. No site of ours shows its category yet.`}</Text>
        </VStack>
        {site.paidUntil && <Banner status="success" title={site.accepted ? `Paid. Your ad shows on our sites until ${site.paidUntil}.` : `Paid until ${site.paidUntil}. Your ad starts when we say yes to it.`} />}
        {!site.hasAd && <><Text display="block">This site has no ad yet.</Text><HStack><Button variant="primary" label="Make your ad" href={`/sites/${site.id}`} /></HStack></>}
        {site.hasAd && site.places.length > 0 && (
          <VStack gap={3}>
            {site.offer !== null && !site.paidUntil && <Banner status="info" title={`You offered €${site.offer} a month. We will write to ${site.contact}.`} />}
            <TextInput label="Price for one month, in euros" isRequired inputMode="numeric" value={amount} onChange={(v) => setAmount(cut(v, 5))} onEnter={() => void send()} />
            <TextInput label="Your email address" isRequired inputMode="email" autoCapitalize="none" hasSpellCheck={false} description="Only the people who check ads see it." value={email} onChange={(v) => setEmail(cut(v, 254))} onEnter={() => void send()} />
            {error && <Banner status="error" title={error} />}
            <HStack gap={2} wrap="wrap">
              <Button variant="primary" label={site.offer === null ? 'Send my offer' : 'Change my offer'} clickAction={send} />
            </HStack>
          </VStack>
        )}
        {site.offer !== null && (
          <VStack gap={2} hAlign="start">
            <Button variant="ghost" label="Delete my offer and email" clickAction={takeBack} />
            {site.paidUntil && <Text type="supporting">This does not stop an ad you paid for. About money back, answer our email.</Text>}
          </VStack>
        )}
      </VStack>
    </Card>
  );
}

function Yours() {
  const { data, error, load } = useLoad<Advertising>('/api/advertise');
  if (!data) return error ? <Failed message={error} onRetry={() => void load()} /> : <LoadingRows />;
  return (
    <Unsaved>
      <VStack gap={4}>
        {error && <Banner status="error" title={error} />}
        {data.sites.map((s) => <Offer key={s.id} site={s} reload={load} />)}
        {!data.sites.length && <VStack gap={3}><Text display="block">First add the site you want people to visit.</Text><HStack><Button variant="primary" label="Add your site" href="/new" /></HStack></VStack>}
      </VStack>
    </Unsaved>
  );
}

export default function Advertise() {
  const { who } = useSession();
  const done = useRoute().query.get('done');
  return (
    <Page title="Pay to be shown" width="text" about={`You pay us, and your ad shows on Flisk sites. You do not have to put our ad on your site. The free way stays: show our ad, and we show yours.`}>
      <VStack gap={6}>
        {done && done in DONE && <Banner status="success" title={DONE[done as keyof typeof DONE]} />}
        <List header="How it works">{HOW.map(([label, text]) => <ListItem key={label} label={label} description={<Text type="supporting" display="block">{text}</Text>} />)}</List>
        <Text display="block">{`A person checks every ad, paid or not. You pay so that you do not need our ad on your site. A paid ad gets the same chance to show as every other ad, not a better place. We do not count who sees an ad, so we cannot promise a number of visitors. The smallest offer is €${LIMITS.amountMin} a month.`}</Text>
        {who ? <Yours /> : <HStack><Button variant="primary" label="Start with GitHub" href={signInUrl('/advertise')} /></HStack>}
      </VStack>
    </Page>
  );
}
