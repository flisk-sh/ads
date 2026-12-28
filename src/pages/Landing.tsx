import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Link } from '@astryxdesign/core/Link';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { signInUrl } from '../../kit/session.tsx';
import { useRoute } from '../../kit/router.ts';
import { Cover, Covers, OpeningPage, Part } from '../../kit/Show.tsx';
import { PLACES } from '../../worker/places.js';
import { DONE } from '../../worker/words.js';
import hero from '../hero.svg';
import { OURS, Preview } from '../Preview.tsx';
import { TryCard } from '../TryCard.tsx';

const STEPS = [
  ['Add your site', 'Its address and what it is about.'], ['Make your ad', 'A title, a line of text and a picture. You see it on each site while you type.'],
  ['Paste our ad', 'One piece of HTML, with no script and no cookie.'], ['A person says yes', 'Then your ad is live. You see it here, and we send no email.'],
] as const;
const SAME = [
  ['No bids, no ranking', 'Nobody can buy a better place. A site picks one ad at random among those that fit, and a paid ad says "Sponsored".'], ['No tracking', 'Every visitor of a page gets the same ads. We do not count who saw one.'],
  ['Looked at by a person', 'Each ad has to be fine for a child to see.'], ['Yours to end', 'Take our ad down, or delete your site here. That is all.'],
] as const;

export default function Landing() {
  const { query } = useRoute();
  const done = query.get('done');
  const failed = query.get('signin') === 'failed';
  return (
    <OpeningPage title="Show our ad. We show yours." picture={hero}
      lead="Put one small ad on your site. Yours shows on Flisk Games, Videos, Voto and Ranker for as long as ours is there."
      notice={failed ? <Banner status="error" title="Sign-in did not work. Please try again." /> : done && done in DONE ? <Banner status="success" title={DONE[done as keyof typeof DONE]} /> : undefined}
      action={(
        <VStack gap={3}>
          <HStack gap={2} wrap="wrap">
            <Button variant="primary" size="lg" label="Start with GitHub" href={signInUrl('/')} />
            <Button size="lg" label="Read the rules" href="/rules" />
          </HStack>
          <Text type="supporting">Swapping ads is free. No tracking.</Text>
          <Text type="supporting">Do not want our ad on your site? <Link href="/advertise">Advertise</Link> and pay instead.</Text>
        </VStack>
      )}>
      <Part title="Where your ad shows" about="Four sites, each in its own look. These are the real layouts, with the ad we show ourselves.">
        <Preview title="Our ad on the four sites" looks={Object.keys(PLACES)} card={OURS} />
        <HStack gap={4} wrap="wrap">{Object.values(PLACES).map((p) => <Link key={p.url} href={p.url} isExternalLink>{p.site}</Link>)}</HStack>
      </Part>
      <Part title="Try your ad" about="See it on each site while you type. This stays in your browser: nothing is sent or saved here.">
        <TryCard />
      </Part>
      <Part title="Live in four steps" about="You do the first three in about five minutes.">
        <Covers columns={4}>{STEPS.map(([title, text], i) => <Cover key={title} title={`${i + 1}. ${title}`}><Text color="secondary">{text}</Text></Cover>)}</Covers>
      </Part>
      <Part title="The same for everybody" about="Every partner gets the same share, big or small.">
        <Grid columns={{ minWidth: 220, max: 4 }} gap={3}>{SAME.map(([title, text]) => <Card key={title}><VStack gap={2}><Heading level={3}>{title}</Heading><Text color="secondary">{text}</Text></VStack></Card>)}</Grid>
      </Part>
      <Part title="Your site for ours" about="You need a GitHub account and a site that is free to use.">
        <HStack><Button variant="primary" size="lg" label="Make your ad" href={signInUrl('/')} /></HStack>
      </Part>
    </OpeningPage>
  );
}
