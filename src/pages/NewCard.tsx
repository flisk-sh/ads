import { Heading } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/Stack';
import { Page } from '../../kit/Page.tsx';
import { AddSite } from '../AddSite.tsx';

export default function NewCard() {
  return (
    <Page title="New card" width="text" trail={[{ label: 'Cards', to: '/' }]}>
      <VStack gap={4}><Heading level={2}>Which site is it for?</Heading><AddSite /></VStack>
    </Page>
  );
}
