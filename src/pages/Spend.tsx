// Ads a person paid for somewhere else: what each one cost and brought, and so what one sale cost (docs/adr/0023).
import { useState } from 'react';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Page } from '../../kit/Page.tsx';
import { Failed, LoadingRows } from '../../kit/states.tsx';
import { useRoute } from '../../kit/router.ts';
import { LIMITS } from '../../worker/rules.js';
import { DONE } from '../../worker/words.js';
import { cut, Unsaved, useForm, useUnsaved, type Reload } from '../forms.tsx';
import { useLoad, useOnce, type Buy, type Spend as Data } from '../api.ts';

function BuyForm({ buy, reload }: { buy?: Buy; reload: Reload }) {
  const first = { place: buy?.place ?? '', cost: buy?.cost ?? '', visitors: String(buy?.visitors ?? ''), sales: String(buy?.sales ?? '') };
  const [values, setValues] = useState(first);
  const [saved, setSaved] = useState(first);
  // Numbers saved in another tab arrive with the next load: the fields follow them, so Save does not write old ones back.
  const [seen, setSeen] = useState(JSON.stringify(first));
  if (seen !== JSON.stringify(first)) { setSeen(JSON.stringify(first)); setValues(first); setSaved(first); }
  const { error, submit } = useForm(reload, '/spend');
  useUnsaved(JSON.stringify(values) !== JSON.stringify(saved));
  const set = (more: Partial<typeof values>) => setValues((v) => ({ ...v, ...more }));
  const save = useOnce(async () => {
    if (!(await submit(buy ? `/api/spend/${buy.id}` : '/api/spend', values))) return;
    if (buy) setSaved(values);
    else setValues({ place: '', cost: '', visitors: '', sales: '' });
  });
  const enter = () => void save();
  return (
    <VStack gap={3}>
      <TextInput label="Where you paid" isRequired placeholder="For example: Reddit" value={values.place} onChange={(v) => set({ place: cut(v, LIMITS.place) })} onEnter={enter} />
      <Grid columns={{ minWidth: 160, max: 3 }} gap={3}>
        <TextInput label="Money paid, in euros" isRequired inputMode="decimal" value={values.cost} onChange={(v) => set({ cost: cut(v, 12) })} onEnter={enter} />
        <TextInput label="Visitors it brought" isRequired inputMode="numeric" value={values.visitors} onChange={(v) => set({ visitors: cut(v, 7) })} onEnter={enter} />
        <TextInput label="Sales it brought" isRequired placeholder="0 if none" inputMode="numeric" value={values.sales} onChange={(v) => set({ sales: cut(v, 7) })} onEnter={enter} />
      </Grid>
      {error && <Banner status="error" title={error} />}
      <HStack><Button variant={buy ? 'secondary' : 'primary'} label={buy ? 'Save numbers' : 'Write it down'} clickAction={save} /></HStack>
    </VStack>
  );
}

function BuyCard({ buy, reload }: { buy: Buy; reload: Reload }) {
  const [isAsked, setAsked] = useState(false);
  const { error, submit } = useForm(reload, '/spend');
  return (
    <Card padding={5}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2}>{buy.place}</Heading>
          <Text type="large" display="block">{buy.says}</Text>
        </VStack>
        <BuyForm buy={buy} reload={reload} />
        {error && <Banner status="error" title={error} />}
        <HStack><Button variant="ghost" label="Delete" onClick={() => setAsked(true)} /></HStack>
        <AlertDialog isOpen={isAsked} onOpenChange={setAsked} title={`Delete ${buy.place}?`} description="Its numbers are deleted too."
          actionLabel="Delete" actionVariant="destructive" onAction={async () => { await submit(`/api/spend/${buy.id}/delete`, {}); setAsked(false); }} />
      </VStack>
    </Card>
  );
}

export default function Spend() {
  const { data, error, load } = useLoad<Data>('/api/spend');
  const done = useRoute().query.get('done');
  return (
    <Page title="Ads you paid for" width="text" about="Did you pay another company to show your ad, for example Google, Facebook or Reddit? Write down what you paid and what you got. We work out what one visitor and one sale cost, so you see which ad is worth paying for again.">
      <Unsaved>
        <VStack gap={6}>
          {done && done in DONE && <Banner status="success" title={DONE[done as keyof typeof DONE]} />}
          {error && data && <Banner status="error" title={error} />}
          {!data && (error ? <Failed message={error} onRetry={() => void load()} /> : <LoadingRows />)}
          {data && (
            <>
              <Text display="block">You buy the ad at that company, not here. No money goes through Flisk and we do not connect to your ad account. Find the numbers there and type them in. Only you see them.</Text>
              {data.best && <Banner status="info" title={data.best} />}
              {data.buys.map((b) => <BuyCard key={b.id} buy={b} reload={load} />)}
              {data.buys.length < data.most
                ? <Card padding={5}><VStack gap={4}><Heading level={2}>{data.buys.length ? 'Add another ad' : 'Add your first ad'}</Heading><BuyForm reload={load} /></VStack></Card>
                : <Text>{`You have ${data.most} ads here, the most one person can keep. Delete one to add another.`}</Text>}
            </>
          )}
        </VStack>
      </Unsaved>
    </Page>
  );
}
