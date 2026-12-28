import { Heading } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/Stack';
import { Page } from '../../kit/Page.tsx';
import { AddSite } from '../AddSite.tsx';

export default function NewCard() {
  return (
    <Page title="Add your site" width="text" trail={[{ label: 'Your sites', to: '/' }]} about="A swap: your site shows our card, and our sites show yours.">
      <VStack gap={4}><Heading level={2}>Your site</Heading><AddSite /></VStack>
    </Page>
  );
}
