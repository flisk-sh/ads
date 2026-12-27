// Up to three keywords from the fixed list (docs/adr/0008 and 0009). The Worker says what each one does and what people opened.
import { useState } from 'react';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Grid } from '@astryxdesign/core/Grid';
import { Icon } from '@astryxdesign/core/Icon';
import { CheckIcon, PlusIcon } from '@heroicons/react/24/outline';
import { Link } from '@astryxdesign/core/Link';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import type { Picker, Topic } from './api.ts';

const noteOf = (note: Topic['note']) => (note === 'unused' ? 'Not used yet' : note ? `${note.people} people ${note.move}`.trim() : 'Not enough people yet');

export function KeywordPicker({ picker, chosen, onChange }: { picker: Picker; chosen: string[]; onChange: (ids: string[]) => void }) {
  const [find, setFind] = useState('');
  const full = chosen.length >= picker.most;
  const names = new Map(picker.groups.flatMap((g) => g.topics.map((t) => [t.id, t.label] as const)));
  const set = (id: string, on: boolean) => { if (!on) onChange(chosen.filter((c) => c !== id)); else if (!full && !chosen.includes(id)) onChange([...chosen, id]); };
  const want = find.trim().toLowerCase();
  const groups = picker.groups
    .map((g) => ({ ...g, topics: g.label.toLowerCase().includes(want) ? g.topics : g.topics.filter((t) => t.label.toLowerCase().includes(want)) }))
    .filter((g) => g.topics.length);
  const trends = picker.status.startsWith('Numbers from');
  return (
    <VStack gap={2}>
      <Text type="label">{`Keywords (up to ${picker.most}, optional)`}</Text>
      <Collapsible defaultIsOpen={false} trigger={`Choose keywords: ${chosen.map((id) => names.get(id) ?? id).join(', ') || 'None picked'}`}>
        <VStack gap={3}>
          <Text type="supporting">{picker.intro.map(([stands, rest], i) => <Text key={i} type="supporting">{stands && <Text type="supporting" weight="bold">{`${stands} `}</Text>}{`${rest} `}</Text>)}A keyword is never about the visitor. A person looks at your keywords with your card.</Text>
          {picker.rising.length > 0 && (
            <HStack gap={2} wrap="wrap" vAlign="center">
              <Text type="label">Up this week</Text>
              {picker.rising.map((r) => (
                <ToggleButton key={r.id} size="sm" label={`${r.label} ${r.people}`} isPressed={chosen.includes(r.id)} isDisabled={full && !chosen.includes(r.id)} icon={<Icon icon={PlusIcon} size="sm" />} pressedIcon={<Icon icon={CheckIcon} size="sm" />} onPressedChange={(on) => set(r.id, on)} />
              ))}
            </HStack>
          )}
          <TextInput type="search" label="Search keywords" isLabelHidden placeholder="Search keywords" value={find} onChange={setFind} hasClear />
          {groups.map((g) => {
            const picked = g.topics.filter((t) => chosen.includes(t.id)).length;
            return (
              // Built anew when a search starts or ends, so a search opens what it found.
              <Collapsible key={`${g.id} ${want ? 'found' : 'all'}`} defaultIsOpen={Boolean(want) || picked > 0}
                trigger={`${g.label} · ${picked ? `${picked} picked` : `${g.topics.length} ${g.topics.length === 1 ? 'topic' : 'topics'}`}`}>
                <Grid columns={{ minWidth: 180 }} gap={2}>
                  {g.topics.map((t) => (
                    <CheckboxInput key={t.id} label={t.label} description={noteOf(t.note)} value={chosen.includes(t.id)} isDisabled={full && !chosen.includes(t.id)} onChange={(on) => set(t.id, on)} />
                  ))}
                </Grid>
              </Collapsible>
            );
          })}
          <Text type="supporting">{picker.status} A busy topic is a hint, not a promise of views.{trends && <> <Link type="supporting" href="https://trends.flisk.si/" isExternalLink>Flisk Trends</Link></>}</Text>
        </VStack>
      </Collapsible>
    </VStack>
  );
}
