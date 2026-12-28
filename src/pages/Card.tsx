// One site: where it stands, the ad, ours to paste, and how the ad looks on our sites.
import { useEffect, useMemo, useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { CodeBlock } from '@astryxdesign/core/CodeBlock';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { FileInput } from '@astryxdesign/core/FileInput';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { HStack, VStack } from '@astryxdesign/core/Stack';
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
const cut = (text: string, max: number) => [...text].slice(0, max).join('');
// A name that is too long ends at a word.
const short = (text: string, max: number) => {
  if ([...text].length <= max) return text;
  const head = cut(text, max + 1);
  const space = head.lastIndexOf(' ');
  return space > 0 ? head.slice(0, space) : cut(text, max);
};
/** The three things between a new site and a live ad, and where each stands. */
const todo = (s: Detail) => [
  ['1. You put our ad on your site', s.paidUntil ? 'Not needed, paid' : s.proved && !s.misses ? 'Done' : s.asked ? 'We are checking' : 'To do'],
  ['2. You make your ad here', s.card ? 'Done' : 'To do'],
  ['3. We say yes to your ad', s.state === 'held' ? 'On hold' : s.card?.state === 'yes' ? 'Done' : s.card?.state === 'no' ? 'Not accepted' : s.card ? 'We are checking' : 'Later'],
] as const;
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
      <Preview title="How your ad looks" looks={[at]} card={shown} />
      <Text type="supporting">{sites.length ? `This is how your ad will look on ${sites.length > 1 ? 'each of these sites of ours' : 'our site'}.` : 'No site shows this category yet. A person picks a place for it.'}</Text>
    </VStack>
  );
}

/** Our ad for an ad manager (docs/adr/0022): each field to copy, each picture to download, then the page that shows it. */
function Materials({ of, page, onPage, onCheck }: { of: NonNullable<Detail['materials']>; page: string; onPage: (v: string) => void; onCheck: () => Promise<void> }) {
  return (
    <VStack gap={4}>
      <Text display="block">Copy these into your tool for ads. Use one of the pictures, and show the ad where visitors can see it.</Text>
      <CodeBlock code={of.title} title="Title" isWrapped width="100%" />
      <CodeBlock code={of.button} title="Button text" isWrapped width="100%" />
      <CodeBlock code={of.link} title="Link" isWrapped width="100%" />
      <VStack gap={2} hAlign="start">
        <Text weight="semibold">Our pictures</Text>
        {of.pictures.map((p) => <Link key={p.path} href={p.path} download={`flisk-${p.width}x${p.height}.png`} hasUnderline>{`Download picture ${p.width} × ${p.height}`}</Link>)}
      </VStack>
      <Preview title="Our ad" looks={['card']} card={{ ...OURS, label: 'Partner' }} />
      <TextInput label="The page that shows our ad" htmlName="page" inputMode="url" autoCapitalize="none" hasSpellCheck={false} value={page} onChange={onPage} />
      <HStack><Button variant="primary" label="Our ad is on my page, check it" clickAction={onCheck} /></HStack>
    </VStack>
  );
}

function CardScreen({ site, reload, stale }: { site: Detail; reload: () => Promise<Detail | undefined>; stale: string }) {
  const [saved, setSaved] = useState(() => valuesOf(site));
  const { query } = useRoute();
  // A first ad can come with words from an invitation. They are typed for the person, not saved.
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
  const save = site.card ? 'Save changes' : 'Save your ad';

  const local = useMemo(() => (file ? URL.createObjectURL(file) : ''), [file]);
  useEffect(() => () => { if (local) URL.revokeObjectURL(local); }, [local]);
  const shown = { title: values.title || 'Your title', text: values.text || 'Your text', image: local || site.card?.image || '/empty.svg', by: site.host, label: site.paidUntil ? 'Sponsored' : 'Partner' };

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
  // An invitation can name the picture too. It is fetched once and chosen, as if from this computer; nothing is saved.
  const invited = site.card ? null : query.get('picture');
  const [noPicture, setNoPicture] = useState(false);
  const [isFilled, setFilled] = useState(false);
  const first = !site.card;
  useEffect(() => {
    if (!first) return;
    let isOn = true;
    const fetched = async (path: string, isLogo: boolean) => {
      const res = await fetch(path).catch(() => null);
      const blob = res?.ok ? await res.blob() : null;
      return blob ? shrink(new File([blob], 'picture', { type: blob.type }), isLogo).catch(() => null) : null;
    };
    const take = (small: File, name: string) => {
      // A picture the person chose while this one was on its way stays.
      setFile((chosen) => chosen ?? small);
      setPicture((old) => old || name);
    };
    void (async () => {
      if (invited) {
        const small = await fetched(`/api/sites/${site.id}/picture?url=${encodeURIComponent(invited)}`, false);
        if (!isOn) return;
        if (small) take(small, invited.split('/').pop() || 'Your picture');
        else setNoPicture(true);
      }
      // What their own page says fills what is still empty (docs/adr/0023). Nothing is saved until they press the button.
      const res = await fetch(`/api/sites/${site.id}/about`).catch(() => null);
      const found: { name: string; text: string; picture: string | null; isLogo: boolean } | null = res?.ok ? await res.json() : null;
      if (!isOn || !found) return;
      setValues((v) => ({ ...v, title: v.title || found.name, text: v.text || found.text }));
      if (found.name || found.text) setFilled(true);
      if (invited || !found.picture) return;
      const small = await fetched(`/api/sites/${site.id}/picture`, found.isLogo);
      if (!isOn || !small) return;
      take(small, 'The picture from your page');
      setFilled(true);
    })();
    return () => { isOn = false; };
  }, [first, invited, site.id]);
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
      setChecked({ status: to.endsWith('missing') ? 'error' : 'success', title: dirty ? `${found} Your ad in step 2 is not saved yet: press ${save}.` : found });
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

  const left = (name: 'title' | 'text') => `${[...values[name]].length}/${LIMITS[name]}`;
  const look = <Look site={site} shown={shown} />;
  return (
    <Page title={site.card?.title ?? 'Your site'} isThing width="mixed" trail={[{ label: 'Cross-promotion', to: '/' }]} mark={<Badge variant={site.tone} label={site.stateText} />}
      actions={!isNarrow && !isPanelOpen ? <Button label="Show preview" onClick={() => setPanelOpen(true)} /> : undefined}
      panel={isNarrow ? undefined : { title: 'Your ad on our sites', isOpen: isPanelOpen, onClose: () => setPanelOpen(false), children: look }}>
      <VStack gap={8}>
        {stale && <Banner status="error" title={stale} />}
        {done === 'saved' && !formSaid && <Banner status="success" title={DONE.saved} />}
        <VStack gap={4}>
          <Text type="large" display="block">{site.says}</Text>
          <List header="What has to happen" density="compact">
            {todo(site).map(([label, is]) => <ListItem key={label} label={label} endContent={<Badge variant={is === 'Done' ? 'success' : 'neutral'} label={is} />} />)}
          </List>
        </VStack>

        <VStack gap={4}>
          <Heading level={2}>1. Our ad: put it on your site</Heading>
          <Text display="block">It is one ad, for our free course.</Text>
          {site.materials ? <Materials of={site.materials} page={page} onPage={setPage} onCheck={check} /> : (
            <>
            <Text display="block">Paste this into the HTML of <Link href={site.url} isExternalLink>{site.url}</Link>, where people see it. It has no script and sets no cookie.</Text>
            <CodeBlock code={site.snippet} title="Code to copy" isWrapped maxHeight={240} width="100%" />
            <Preview title="Our ad" looks={['card']} card={{ ...OURS, label: 'Partner' }} />
            <Text type="supporting">The picture comes from partners.flisk.si, so Cloudflare, which runs it, gets your visitor's IP address, as with any picture from another site.</Text>
            <HStack gap={3} wrap="wrap" vAlign="center">
              <Button label="Check my page" clickAction={check} />
              <Text type="supporting">We open your page now, and then once a day. Missing two days in a row stops your ad until ours is back.</Text>
            </HStack>
            </>
          )}
          {checked && <Banner status={checked.status} title={checked.title} />}
          {!site.paidUntil && <Text type="supporting" display="block">You do not want our ad on your site? <Link href="/advertise">Advertise</Link> instead, and pay.</Text>}
          {site.looks.length > 0 && !site.asked && (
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
          <Heading level={2}>2. Your ad: we show it on our sites</Heading>
          <Text display="block">{`Make the ad for ${site.host} here: a title, one line of text and a picture.`}</Text>
          {isFilled && !site.card && <Banner status="success" title={`We filled this in from ${site.host}. Change what you like, then press ${save}.`} />}
          <TextInput label="Title" htmlName="title" isRequired description={left('title')} value={values.title} onChange={(v) => set({ title: cut(v, LIMITS.title) })} placeholder="What it is called" />
          <TextInput label="Text" htmlName="text" isRequired description={left('text')} value={values.text} onChange={(v) => set({ text: cut(v, LIMITS.text) })} placeholder="One line that says why to open it" />
          <FileInput label={site.card ? 'New picture' : 'Picture'} mode="dropzone" accept="image/png,image/jpeg,image/webp" isRequired={!site.card}
            value={file} onChange={(f) => void choose(f)} placeholder={site.card ? 'Drop a new picture here, or choose one' : 'Drop a picture here, or choose one'}
            description={file ? `${picture} is ready. Drop another to change it.` : noPicture ? 'We could not get your picture from the link. Choose it from your computer.' : 'A wide picture works best (16:9). We crop it and make it smaller for you. No GIFs or video.'}
            status={isBadPicture ? { type: 'error', message: 'This file is not a picture that your browser can open.' } : undefined} />
          <TextInput label="Link" htmlName="link" isRequired inputMode="url" autoCapitalize="none" hasSpellCheck={false} description={`Where a click goes: a page on ${site.host}`} value={values.link} onChange={(v) => set({ link: cut(v, 500) })} />
          <KeywordPicker picker={site.picker} chosen={values.topics} onChange={(topics) => set({ topics })} />
          {formSaid && <Banner status={formSaid.status} title={formSaid.title} />}
          <HStack><Button variant="primary" label={save} clickAction={press} /></HStack>
        </VStack>

        {isNarrow && <VStack gap={3}><Heading level={2}>Your ad on our sites</Heading>{look}</VStack>}

        <Collapsible trigger="Delete this site" defaultIsOpen={false}>
          <VStack gap={3} hAlign="start">
            <Text>Your ad goes from our sites within about two hours. You can take our ad off your page.</Text>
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
  return <Page title="Your site" trail={[{ label: 'Cross-promotion', to: '/' }]}>{error ? <Failed message={error} onRetry={() => void load()} /> : <LoadingRows />}</Page>;
}
