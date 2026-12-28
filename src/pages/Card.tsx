// One site: where it stands, the card, ours to paste, and how the card looks on our sites.
import { useEffect, useMemo, useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { CodeBlock } from '@astryxdesign/core/CodeBlock';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { FileInput } from '@astryxdesign/core/FileInput';
import { Link } from '@astryxdesign/core/Link';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Step, Stepper } from '@astryxdesign/core/Stepper';
import { Heading, Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { Page } from '../../kit/Page.tsx';
import { Failed, LoadingRows } from '../../kit/states.tsx';
import { go, leaveNow, useLeaveGuard, useRoute } from '../../kit/router.ts';
import { wordsOf } from '../../kit/session.tsx';
import { PLACES } from '../../worker/places.js';
import { LIMITS } from '../../worker/rules.js';
import { day, send, useLoad, type Detail } from '../api.ts';
import { DONE } from '../../worker/words.js';
import { KeywordPicker } from '../KeywordPicker.tsx';
import { OURS, Preview, type Shown } from '../Preview.tsx';
import { shrink } from '../shrink.ts';

interface Values { title: string; text: string; link: string; topics: string[] }
const valuesOf = (s: Detail): Values => ({ title: s.card?.title ?? '', text: s.card?.text ?? '', link: s.card?.link ?? s.url, topics: s.picker.chosen });
// Short names: beside the preview there is room for about twelve characters.
const STEPS = [['Our card', 'On your site'], ['Your card', 'On ours'], ['A yes', 'From us'], ['Live', 'While ours is there']] as const;
const cut = (text: string, max: number) => [...text].slice(0, max).join('');
// A name that is too long ends at a word.
const short = (text: string, max: number) => {
  if ([...text].length <= max) return text;
  const head = cut(text, max + 1);
  const space = head.lastIndexOf(' ');
  return space > 0 ? head.slice(0, space) : cut(text, max);
};
type Said = { status: 'success' | 'error'; title: string } | null;

function Look({ site, shown }: { site: Detail; shown: Shown }) {
  const [at, setAt] = useState(site.placeKeys[0] ?? 'card');
  const sites = site.placeKeys.map((k) => ({ key: k, name: PLACES[k as keyof typeof PLACES].site }));
  return (
    <VStack gap={3}>
      {sites.length > 1 && (
        <SegmentedControl label="Where" value={at} onChange={setAt} layout="fill" size="sm">
          {sites.map((s) => <SegmentedControlItem key={s.key} value={s.key} label={s.name.replace('Flisk ', '')} />)}
        </SegmentedControl>
      )}
      <Preview title="How your card looks" looks={[at]} card={shown} />
      <Text type="supporting">{sites.length ? `This is how ${sites.length > 1 ? 'each site shows' : 'the site shows'} it. Their own pages are around it.` : 'No site shows this category yet. A person picks a place for it.'}</Text>
    </VStack>
  );
}

/** Our card for an ad manager (docs/adr/0022): each field to copy, each picture to download, then the page that shows it. */
function Materials({ of, page, onPage, onCheck }: { of: NonNullable<Detail['materials']>; page: string; onPage: (v: string) => void; onCheck: () => Promise<void> }) {
  return (
    <VStack gap={4}>
      <Text display="block">Put these into your ad manager.</Text>
      <CodeBlock code={of.title} title="Title" isWrapped width="100%" />
      <CodeBlock code={of.button} title="Button text" isWrapped width="100%" />
      <CodeBlock code={of.link} title="Link" isWrapped width="100%" />
      <VStack gap={2} hAlign="start">
        <Text weight="semibold">Our pictures</Text>
        {of.pictures.map((p) => <Link key={p.path} href={p.path} download={`flisk-${p.width}x${p.height}.png`}>{`Download ${p.width} × ${p.height}`}</Link>)}
      </VStack>
      <Preview title="Our card" looks={['card']} card={{ ...OURS, label: 'Partner' }} />
      <TextInput label="The page that shows our card" htmlName="page" inputMode="url" autoCapitalize="none" hasSpellCheck={false} value={page} onChange={onPage} />
      <HStack><Button variant="primary" label="It is on this page" clickAction={onCheck} /></HStack>
    </VStack>
  );
}

function CardScreen({ site, reload, stale }: { site: Detail; reload: () => Promise<Detail | undefined>; stale: string }) {
  const [saved, setSaved] = useState(() => valuesOf(site));
  const { query } = useRoute();
  // A first card can come with words from an invitation. They are typed for the person, not saved.
  const [values, setValues] = useState(() => (site.card ? saved : { ...saved, title: short(query.get('name') ?? '', LIMITS.title), text: short(query.get('text') ?? '', LIMITS.text), link: cut(query.get('link') ?? saved.link, 500) }));
  const [file, setFile] = useState<File | null>(null);
  const [picture, setPicture] = useState('');
  const [isBadPicture, setBadPicture] = useState(false);
  const [formSaid, setFormSaid] = useState<Said>(null);
  const [checked, setChecked] = useState<Said>(null);
  const [page, setPage] = useState(site.page ?? '');
  const [sure, setSure] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [isPanelOpen, setPanelOpen] = useState(true);
  const isNarrow = useMediaQuery('(max-width: 1024px)');
  const done = query.get('done');
  const dirty = Boolean(file) || JSON.stringify(values) !== JSON.stringify(saved);
  useLeaveGuard(dirty);
  const set = (more: Partial<Values>) => setValues((v) => ({ ...v, ...more }));
  const save = site.card ? 'Save changes' : 'Save your card';

  const local = useMemo(() => (file ? URL.createObjectURL(file) : ''), [file]);
  useEffect(() => () => { if (local) URL.revokeObjectURL(local); }, [local]);
  const shown = { title: values.title || 'Your title', text: values.text || 'Your text', image: local || site.card?.image || '/empty.svg', by: site.host };

  const choose = async (picked: File | File[] | null) => {
    const one = Array.isArray(picked) ? picked[0] : picked;
    setBadPicture(false);
    if (!one) { setFile(null); setPicture(''); return; }
    try {
      setFile(await shrink(one));
      setPicture(one.name);
    } catch {
      setBadPicture(true);
    }
  };
  const press = async () => {
    setFormSaid(null);
    setChecked(null);
    // What is typed while the answer is on its way stays.
    const sent = values, sentFile = file;
    try {
      await send(`/api/sites/${site.id}/card`, { title: values.title, text: values.text, link: values.link, image: file, topic: values.topics });
    } catch (e) {
      setFormSaid({ status: 'error', title: wordsOf(e) });
      return;
    }
    const fresh = await reload();
    const now = fresh ? valuesOf(fresh) : sent;
    setSaved(now);
    setValues((typed) => (typed === sent ? now : typed));
    setFile((chosen) => (chosen === sentFile ? null : chosen));
    setFormSaid({ status: 'success', title: DONE.saved });
    go(`/sites/${site.id}?done=saved`, { replace: true });
  };
  // Check renews what the Worker knows and leaves the form as it is.
  const check = async () => {
    setChecked(null);
    try {
      const { to } = await send(`/api/sites/${site.id}/check`, site.manager ? { page } : {});
      if (!(await reload())) { setChecked({ status: 'error', title: 'We looked at your page, but the answer did not load. Reload this page.' }); return; }
      go(to, { replace: true });
      const found = to.endsWith('found') ? DONE.found : to.endsWith('asked') ? DONE.asked : DONE.missing;
      setChecked({ status: to.endsWith('missing') ? 'error' : 'success', title: dirty ? `${found} Your card in step 2 is not saved yet: press ${save}.` : found });
    } catch (e) {
      setChecked({ status: 'error', title: wordsOf(e) });
    }
  };
  const remove = async () => {
    try {
      const { to } = await send(`/api/sites/${site.id}/delete`, { sure: sure ? 'yes' : '' });
      leaveNow();
      go(to);
    } catch (e) {
      setDeleteError(wordsOf(e));
    }
  };

  const stops = ['no', 'held', 'stopped'].includes(site.state);
  const left = (name: 'title' | 'text') => `${[...values[name]].length}/${LIMITS[name]}`;
  const look = <Look site={site} shown={shown} />;
  return (
    <Page title={site.name} isThing width="mixed" trail={[{ label: 'Your sites', to: '/' }]} mark={<Badge variant={site.tone} label={site.stateText} />}
      actions={!isNarrow && !isPanelOpen ? <Button label="Show preview" onClick={() => setPanelOpen(true)} /> : undefined}
      panel={isNarrow ? undefined : { title: 'Preview', isOpen: isPanelOpen, onClose: () => setPanelOpen(false), children: look }}>
      <VStack gap={8}>
        {stale && <Banner status="error" title={stale} />}
        {done === 'saved' && !formSaid && <Banner status="success" title={DONE.saved} />}
        <VStack gap={4}>
          <Stepper activeStep={Math.min(site.step - 1, 3)} label="From a card to live">
            {STEPS.map(([label, about], i) => (
              <Step key={label} step={i} label={label} status={stops && i === site.step - 1 ? 'error' : site.step > 4 ? 'success' : undefined}
                description={i < site.step - 1 || site.step > 4 || (i === 1 && site.card && site.step === 1) ? 'Done' : stops && i === site.step - 1 ? 'Needs you' : about} />
            ))}
          </Stepper>
          <Text type="large" display="block">{site.says}</Text>
        </VStack>

        <VStack gap={4}>
          <Heading level={2}>1. Our cards, to show on your site</Heading>
          <Text display="block">There is one today: our free course.</Text>
          {site.materials ? <Materials of={site.materials} page={page} onPage={setPage} onCheck={check} /> : (
            <>
            <Text display="block">Paste this into the HTML of <Link href={site.url} isExternalLink>{site.url}</Link>, where people see it. It has no script and sets no cookie.</Text>
            <CodeBlock code={site.snippet} title="HTML to paste" isWrapped maxHeight={240} width="100%" />
            <Preview title="Our card" looks={['card']} card={{ ...OURS, label: 'Partner' }} />
            <Text type="supporting">The picture comes from partners.flisk.si, so Cloudflare, which runs it, gets your visitor's IP address, as with any picture from another site.</Text>
            <HStack gap={3} wrap="wrap" vAlign="center">
              <Button label="Check my page" clickAction={check} />
              <Text type="supporting">We open your page now, and then once a day. Missing two days in a row stops your card until ours is back.</Text>
            </HStack>
            </>
          )}
          {checked && <Banner status={checked.status} title={checked.title} />}
          {site.looks.length > 0 && (
            <VStack gap={3} role="list" aria-label="What we found">
              {site.looks.map((l) => (
                <VStack key={`${l.at} ${l.note}`} gap={1} hAlign="start" role="listitem">
                  <HStack gap={2} vAlign="center"><Badge variant={l.ok ? 'success' : 'error'} label={l.ok ? 'Found' : 'Not found'} /><Text type="supporting">{day(l.at)}</Text></HStack>
                  <Text type="supporting">{l.note}</Text>
                </VStack>
              ))}
            </VStack>
          )}
        </VStack>

        <VStack gap={4}>
          <Heading level={2}>2. Your card, to show on our sites</Heading>
          <Text display="block">{`The ad for ${site.host}. You make it here, and our sites show it.`}</Text>
          <TextInput label="Title" htmlName="title" isRequired description={left('title')} value={values.title} onChange={(v) => set({ title: cut(v, LIMITS.title) })} placeholder="What it is called" />
          <TextInput label="Text" htmlName="text" isRequired description={left('text')} value={values.text} onChange={(v) => set({ text: cut(v, LIMITS.text) })} placeholder="One line that says why to open it" />
          <FileInput label={site.card ? 'New picture' : 'Picture'} mode="dropzone" accept="image/png,image/jpeg,image/webp" isRequired={!site.card}
            value={file} onChange={(f) => void choose(f)} placeholder={site.card ? 'Drop a new picture here, or choose one' : 'Drop a picture here, or choose one'}
            description={file ? `${picture} is ready. Drop another to change it.` : 'Wide, 16:9. We cut it and make it smaller for you. No moving pictures.'}
            status={isBadPicture ? { type: 'error', message: 'This file is not a picture that your browser can open.' } : undefined} />
          <TextInput label="Link" htmlName="link" isRequired inputMode="url" autoCapitalize="none" hasSpellCheck={false} description={`Where a click goes: a page on ${site.host}`} value={values.link} onChange={(v) => set({ link: cut(v, 500) })} />
          <KeywordPicker picker={site.picker} chosen={values.topics} onChange={(topics) => set({ topics })} />
          {formSaid && <Banner status={formSaid.status} title={formSaid.title} />}
          <HStack><Button variant="primary" label={save} clickAction={press} /></HStack>
        </VStack>

        {isNarrow && <VStack gap={3}><Heading level={2}>Preview</Heading>{look}</VStack>}

        <Collapsible trigger="Delete this site" defaultIsOpen={false}>
          <VStack gap={3} hAlign="start">
            <Text>Your card goes from our sites within about two hours. You can take our card off your page.</Text>
            <CheckboxInput label={`Yes, delete ${site.name}`} value={sure} onChange={setSure} />
            {deleteError && <Banner status="error" title={deleteError} />}
            <Button variant="destructive" label="Delete site" clickAction={remove} />
          </VStack>
        </Collapsible>
      </VStack>
    </Page>
  );
}

export default function Card({ params }: { params: Record<string, string> }) {
  const { data, error, load } = useLoad<Detail>(`/api/sites/${params.id}`);
  if (data && data.id === params.id) return <CardScreen key={data.id} site={data} reload={load} stale={error} />;
  return <Page title="Your site" trail={[{ label: 'Your sites', to: '/' }]}>{error ? <Failed message={error} onRetry={() => void load()} /> : <LoadingRows />}</Page>;
}
