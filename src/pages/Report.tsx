import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Page } from '../../kit/Page.tsx';
import { Missing } from '../../kit/states.tsx';
import { go, useLeaveGuard, leaveNow, useRoute } from '../../kit/router.ts';
import { wordsOf } from '../../kit/session.tsx';
import { LIMITS } from '../../worker/rules.js';
import { send, useOnce } from '../api.ts';

export default function Report() {
  const site = useRoute().query.get('card') ?? '';
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  useLeaveGuard(Boolean(reason));
  const report = useOnce(async () => {
    setError('');
    try {
      const { to } = await send('/api/report', { site, reason });
      leaveNow();
      go(to);
    } catch (e) {
      setError(wordsOf(e));
    }
  });
  if (!/^[a-z0-9]{10}$/.test(site)) return <Missing />;
  return (
    <Page title="Report a card" width="text">
      <VStack gap={4}>
        <Text display="block">Tell us what is wrong with it. A person reads it. The partner does not see who wrote it.</Text>
        <TextInput label="What is wrong?" htmlName="reason" isRequired value={reason} onChange={(v) => setReason([...v].slice(0, LIMITS.reason).join(''))} onEnter={() => void report()} />
        {error && <Banner status="error" title={error} />}
        <HStack><Button variant="primary" label="Send report" clickAction={report} /></HStack>
      </VStack>
    </Page>
  );
}
