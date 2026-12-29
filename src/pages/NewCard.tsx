// Where an invitation lands (docs/adr/0017). A person who is not signed in first reads what the swap is.
import { Button } from '@astryxdesign/core/Button';
import { List, ListItem } from '@astryxdesign/core/List';
import { Heading, Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/Stack';
import { Page } from '../../kit/Page.tsx';
import { LoadingRows } from '../../kit/states.tsx';
import { signInUrl, useSession } from '../../kit/session.tsx';
import { AddSite } from '../AddSite.tsx';
import { OURS, Preview } from '../Preview.tsx';

const STEPS = [
  ['1. You put our ad on your site', 'It is for our free course.'],
  ['2. You make your ad here', 'A title, one line of text and a picture.'],
  ['3. We check both', 'Then Flisk Games, Videos, Voto or Ranker show your ad, for as long as yours shows ours.'],
] as const;

export default function NewCard() {
  const { who } = useSession();
  return (
    <Page title="Add your site" width="text" trail={[{ label: 'Cross-promotion', to: '/' }]} about="A free swap of ads: your site shows our ad, and our sites show yours. No money either way. Would you pay instead of showing our ad? Add your site here, then open Advertise.">
      {who === undefined ? <LoadingRows /> : who ? <VStack gap={4}><Heading level={2}>Your site</Heading><AddSite hasAutoFocus /></VStack> : (
        <VStack gap={5}>
          <List header="How it works">{STEPS.map(([label, about]) => <ListItem key={label} label={label} description={<Text type="supporting" display="block">{about}</Text>} />)}</List>
          <Preview title="Our ad" looks={['card']} card={{ ...OURS, label: 'Partner' }} />
          <Button variant="primary" size="lg" label="Sign in with GitHub to start" href={signInUrl()} />
          <Text type="supporting">You need a free GitHub account. We see your name there, never your password or email.</Text>
        </VStack>
      )}
    </Page>
  );
}
