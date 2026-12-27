// A card to try before signing in. What is typed, and the picture, stay in the browser.
import { useEffect, useMemo, useState } from 'react';
import { FileInput } from '@astryxdesign/core/FileInput';
import { Grid } from '@astryxdesign/core/Grid';
import { VStack } from '@astryxdesign/core/Stack';
import { TextInput } from '@astryxdesign/core/TextInput';
import { PLACES } from '../worker/places.js';
import { LIMITS } from '../worker/rules.js';
import { Preview } from './Preview.tsx';
import { shrink } from './shrink.ts';

const cut = (text: string, max: number) => [...text].slice(0, max).join('');

export function TryCard() {
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [site, setSite] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isBad, setBad] = useState(false);
  const image = useMemo(() => (file ? URL.createObjectURL(file) : ''), [file]);
  useEffect(() => () => { if (image) URL.revokeObjectURL(image); }, [image]);
  const choose = async (picked: File | File[] | null) => {
    const one = Array.isArray(picked) ? picked[0] : picked;
    setBad(false);
    if (!one) { setFile(null); return; }
    try { setFile(await shrink(one)); } catch { setBad(true); }
  };
  const by = site.trim().replace(/^[a-z]+:\/\//i, '').split(/[/?#]/)[0] || 'your-site.com';
  return (
    <VStack gap={6}>
      <Grid columns={{ minWidth: 260, max: 2 }} gap={3}>
        <TextInput label="Title" htmlName="try-title" placeholder="Your title here" value={title} onChange={(v) => setTitle(cut(v, LIMITS.title))} />
        <TextInput label="Text" htmlName="try-text" placeholder="One line that says why to open it" value={text} onChange={(v) => setText(cut(v, LIMITS.text))} />
        <TextInput label="Your site" htmlName="try-site" placeholder="your-site.com" autoCapitalize="none" hasSpellCheck={false} value={site} onChange={(v) => setSite(cut(v, 100))} />
        <FileInput label="Picture" accept="image/png,image/jpeg,image/webp" value={file} onChange={(f) => void choose(f)}
          status={isBad ? { type: 'error', message: 'This file is not a picture that your browser can open.' } : undefined} />
      </Grid>
      <Preview title="Your card on the four sites" looks={Object.keys(PLACES)} card={{ title: title.trim() || 'Your title here', text: text.trim() || 'One line that says why to open it', image: image || '/empty.svg', by }} />
    </VStack>
  );
}
