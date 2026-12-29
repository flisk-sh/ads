// The first step: the page that will show our ad, and what it is about.
import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Link } from '@astryxdesign/core/Link';
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList';
import { Selector } from '@astryxdesign/core/Selector';
import { VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { go, useRoute } from '../kit/router.ts';
import { wordsOf } from '../kit/session.tsx';
import { CATEGORIES } from '../worker/places.js';
import { send, useOnce } from './api.ts';
import { ADDED_BEFORE } from '../worker/rules.js';

export function AddSite({ hasAutoFocus }: { hasAutoFocus?: boolean }) {
  // An invitation fills this in: /new?url=…&name=… (docs/adr/0017), and more for a swap: category, manager, text, link (0022). Nothing is sent until the person presses the button.
  const { query } = useRoute();
  const [url, setUrl] = useState(() => query.get('url') ?? '');
  const carried = ['name', 'text', 'link', 'picture'].flatMap((k) => (query.get(k) ? [[k, query.get(k)!]] : []));
  const [category, setCategory] = useState(() => (Object.hasOwn(CATEGORIES, query.get('category') ?? '') ? query.get('category')! : ''));
  // A partner with its own ad manager takes our materials instead of the HTML (docs/adr/0022). A link can choose it: ?manager=1.
  const [how, setHow] = useState(() => (query.get('manager') ? 'manager' : 'html'));
  const [error, setError] = useState('');
  const add = useOnce(async () => {
    setError('');
    try {
      const { to } = await send('/api/sites', { url, category, manager: how === 'manager' ? 'yes' : null });
      // The words go on to the ad, where they are typed already.
      go(carried.length ? `${to}?${new URLSearchParams(carried)}` : to);
    } catch (e) {
      setError(wordsOf(e));
    }
  });
  return (
    <VStack gap={4}>
      <TextInput label="The page that will show our ad" htmlName="url" hasAutoFocus={hasAutoFocus} inputMode="url" autoCapitalize="none" autoComplete="url" hasSpellCheck={false}
        value={url} onChange={setUrl} onEnter={() => void add()} placeholder="https://your-site.com/" isRequired
        description="Your home page is the best one. We open this page to check." />
      <Selector label="What it is about" placeholder="Choose" isRequired value={category} onChange={(v) => setCategory(v ?? '')}
        options={Object.entries(CATEGORIES).map(([value, label]) => ({ value, label }))}
        description={'It decides where your ad can show. "Something else" shows nowhere until we find a place for it.'} />
      <Text type="supporting"><Link href="/rules" type="supporting">See which of our sites would show your ad</Link></Text>
      <RadioList label="How will you show our ad?" value={how} onChange={setHow}>
        <RadioListItem value="html" label="Copy and paste our code (easiest)" description="A few lines of HTML that you put into your page." />
        <RadioListItem value="manager" label="My site already has a tool for ads" description="You get our words, link and pictures, and put them into that tool." />
      </RadioList>
      {error && <Banner status="error" title={error} endContent={error === ADDED_BEFORE ? <Link href="/">Open your sites</Link> : undefined} />}
      <Button variant="primary" label="Add site" clickAction={add} />
    </VStack>
  );
}
