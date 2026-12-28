// The API and the MCP server for programs and agents, and the one key a person makes for them (docs/adr/0021).
import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { CodeBlock } from '@astryxdesign/core/CodeBlock';
import { Link } from '@astryxdesign/core/Link';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Page } from '../../kit/Page.tsx';
import { Failed, LoadingRows } from '../../kit/states.tsx';
import { go, useRoute } from '../../kit/router.ts';
import { call, signInUrl, useSession, wordsOf } from '../../kit/session.tsx';
import { LIMITS } from '../../worker/rules.js';
import { DONE } from '../../worker/words.js';
import { day, send, useLoad } from '../api.ts';

const ORIGIN = 'https://partners.flisk.si';
const CURL = `curl ${ORIGIN}/v1/sites -H "Authorization: Bearer $PARTNERS_KEY"`;
const ADD = `curl ${ORIGIN}/v1/sites -H "Authorization: Bearer $PARTNERS_KEY" \\
  -d '{"url":"https://your-site.com/","category":"developer-tools"}'`;
const MCP = `{ "mcpServers": { "flisk-partners": { "url": "${ORIGIN}/mcp",
  "headers": { "Authorization": "Bearer YOUR_KEY" } } } }`;

function Key() {
  const { data, error, load } = useLoad<{ made: number | null; usedToday: number }>('/api/key');
  const [key, setKey] = useState('');
  const [said, setSaid] = useState('');
  const done = useRoute().query.get('done');
  const make = async () => {
    setSaid('');
    try {
      setKey((await call<{ key: string }>('/api/key', { method: 'POST' })).key);
      go('/developers', { replace: true });
      await load();
    } catch (e) {
      setSaid(wordsOf(e));
    }
  };
  const remove = async () => {
    setSaid('');
    try {
      const { to } = await send('/api/key/delete', {});
      setKey('');
      await load();
      go(to, { replace: true });
    } catch (e) {
      setSaid(wordsOf(e));
    }
  };
  if (!data) return error ? <Failed message={error} onRetry={() => void load()} /> : <LoadingRows rows={2} />;
  return (
    <VStack gap={3}>
      {done === 'unkeyed' && <Banner status="success" title={DONE.unkeyed} />}
      {said && <Banner status="error" title={said} />}
      {key && (
        <VStack gap={2}>
          <Banner status="warning" title="Copy the key now. We show it only this once." />
          <CodeBlock code={key} title="Your API key" isWrapped width="100%" />
        </VStack>
      )}
      <Text display="block">{data.made ? `You have a key, made ${day(data.made)}. Calls today: ${data.usedToday} of ${LIMITS.keyCallsADay}.` : 'You have no key yet.'}</Text>
      <HStack gap={3} wrap="wrap">
        <Button variant="primary" label={data.made ? 'Make a new key' : 'Make a key'} clickAction={make} />
        {data.made !== null && <Button variant="destructive" label="Delete key" clickAction={remove} />}
      </HStack>
      <Text type="supporting">A new key stops the old one. Whoever has the key can change your cards, so keep it on your own computer or server.</Text>
    </VStack>
  );
}

export default function Developers() {
  const { who } = useSession();
  return (
    <Page title="API" width="text" about="A program or an agent can add your site and make your card.">
      <VStack gap={8}>
        <VStack gap={3}>
          <Heading level={2}>Your key</Heading>
          {who ? <Key /> : <HStack><Button variant="primary" label="Sign in to make a key" href={signInUrl('/developers')} /></HStack>}
        </VStack>
        <VStack gap={3}>
          <Heading level={2}>API</Heading>
          <CodeBlock code={CURL} title="Your sites" isWrapped width="100%" />
          <CodeBlock code={ADD} title="Add a site" isWrapped width="100%" />
          <Text display="block">Every call is described in <Link href="/openapi.json" isExternalLink>openapi.json</Link>. A new card still waits for a yes from a person.</Text>
        </VStack>
        <VStack gap={3}>
          <Heading level={2}>MCP</Heading>
          <CodeBlock code={MCP} title="For an agent" isWrapped width="100%" />
        </VStack>
      </VStack>
    </Page>
  );
}
