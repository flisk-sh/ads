// A maker's products, the discount code of each person who shares one, and what each code sold (docs/adr/0015).
import { createContext, useCallback, useContext, useEffect, useId, useState } from 'react';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { Code } from '@astryxdesign/core/Code';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Link } from '@astryxdesign/core/Link';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Page } from '../../kit/Page.tsx';
import { Failed, LoadingRows } from '../../kit/states.tsx';
import { go, useLeaveGuard, useRoute } from '../../kit/router.ts';
import { wordsOf } from '../../kit/session.tsx';
import { LIMITS } from '../../worker/rules.js';
import { DONE } from '../../worker/words.js';
import { send, useLoad, useOnce, type Code as Sold, type Product, type Products } from '../api.ts';

type Reload = () => Promise<unknown>;

/** Sends one form, loads the list again and says what happened. False when it did not work, with the words to show. */
function useForm(reload: Reload) {
  const [error, setError] = useState('');
  const submit = async (path: string, fields: Record<string, string>) => {
    setError('');
    // What an earlier action said goes, so it does not stand beside the answer to this one.
    go('/affiliates', { replace: true });
    try {
      const { to } = await send(path, fields);
      await reload();
      go(to, { replace: true });
      return true;
    } catch (e) {
      setError(wordsOf(e));
      return false;
    }
  };
  return { error, submit };
}

/** Each form says whether something typed in it is not saved, and the page asks before it is left. */
const Unsaved = createContext<(form: string, is: boolean) => void>(() => {});
function useUnsaved(is: boolean) {
  const mark = useContext(Unsaved);
  const form = useId();
  useEffect(() => { mark(form, is); return () => mark(form, false); }, [mark, form, is]);
}

const cut = (text: string, max: number) => [...text].slice(0, max).join('');

function ProductForm({ product, reload }: { product?: Product; reload: Reload }) {
  const [name, setName] = useState(product?.name ?? '');
  const [url, setUrl] = useState(product?.url ?? '');
  const [reward, setReward] = useState(product?.reward ?? '');
  const { error, submit } = useForm(reload);
  // What was last saved here. The server tidies what it gets, so this is compared with what was typed, not with what came back.
  const [saved, setSaved] = useState({ name, url, reward });
  useUnsaved(name !== saved.name || url !== saved.url || reward !== saved.reward);
  const save = useOnce(async () => {
    const ok = await submit(product ? `/api/products/${product.id}` : '/api/products', { name, url, reward });
    if (ok && product) setSaved({ name, url, reward });
    if (ok && !product) { setName(''); setUrl(''); setReward(''); }
  });
  return (
    <VStack gap={4}>
      <TextInput label="Name of the product" isRequired value={name} onChange={(v) => setName(cut(v, LIMITS.product))} onEnter={() => void save()} />
      <TextInput label="Its address" isRequired inputMode="url" autoCapitalize="none" hasSpellCheck={false} placeholder="https://your-product.com/" value={url} onChange={(v) => setUrl(cut(v, 500))} onEnter={() => void save()} />
      <TextInput label="The reward" isRequired description="What a person gets for sharing it, in your words. For example: 30% of each sale, paid monthly." value={reward} onChange={(v) => setReward(cut(v, LIMITS.reward))} onEnter={() => void save()} />
      {error && <Banner status="error" title={error} />}
      <HStack><Button variant="primary" label={product ? 'Save product' : 'Add product'} clickAction={save} /></HStack>
    </VStack>
  );
}

function CodeRow({ product, sold, reload }: { product: Product; sold: Sold; reload: Reload }) {
  const [sales, setSales] = useState(String(sold.sales));
  const [isAsked, setAsked] = useState(false);
  // A number saved in another tab arrives with the next load: the field follows it, so Save does not write the old one back.
  const [seen, setSeen] = useState(sold.sales);
  if (seen !== sold.sales) { setSeen(sold.sales); setSales(String(sold.sales)); }
  const { error, submit } = useForm(reload);
  const at = `/api/products/${product.id}/codes/${sold.id}`;
  useUnsaved(sales !== String(sold.sales));
  // " 07 " is saved as 7: the field shows that, so it does not look unsaved.
  const save = useOnce(async () => { if (await submit(`${at}/sales`, { sales })) setSales((now) => (now === sales ? String(Number(sales)) : now)); });
  return (
    <VStack gap={2} role="listitem">
      <HStack gap={3} wrap="wrap" vAlign="end">
        <VStack gap={1}><Code>{sold.code}</Code><Text type="supporting">{sold.label}</Text></VStack>
        <TextInput label={`Sales with ${sold.code}`} inputMode="numeric" width={160} value={sales} onChange={setSales} onEnter={() => void save()} />
        <Button label="Save" clickAction={save} />
        <Button variant="ghost" label="Delete code" onClick={() => setAsked(true)} />
      </HStack>
      {error && <Banner status="error" title={error} />}
      <AlertDialog isOpen={isAsked} onOpenChange={setAsked} title={`Delete the code ${sold.code}?`} description="Its sales number is deleted too. The code stays in your checkout until you remove it there."
        actionLabel="Delete code" actionVariant="destructive" onAction={async () => { await submit(`${at}/delete`, {}); setAsked(false); }} />
    </VStack>
  );
}

function AddCode({ product, reload }: { product: Product; reload: Reload }) {
  const [code, setCode] = useState('');
  const [label, setLabel] = useState('');
  const { error, submit } = useForm(reload);
  useUnsaved(Boolean(code || label));
  const add = useOnce(async () => {
    if (await submit(`/api/products/${product.id}/codes`, { code, label })) { setCode(''); setLabel(''); }
  });
  return (
    <VStack gap={3}>
      <Heading level={3}>Add a code</Heading>
      <TextInput label="Code" isRequired autoCapitalize="none" hasSpellCheck={false} description="The code you made in your checkout. We do not check it there." value={code} onChange={(v) => setCode(cut(v, LIMITS.code))} onEnter={() => void add()} />
      <TextInput label="Label" isRequired description="Where it is shared, not a person's name. For example: newsletter 1." value={label} onChange={(v) => setLabel(cut(v, LIMITS.label))} onEnter={() => void add()} />
      {error && <Banner status="error" title={error} />}
      <HStack><Button label="Add code" clickAction={add} /></HStack>
    </VStack>
  );
}

function ProductCard({ product, most, reload }: { product: Product; most: number; reload: Reload }) {
  const [sure, setSure] = useState(false);
  const { error, submit } = useForm(reload);
  const total = product.codes.reduce((n, c) => n + c.sales, 0);
  return (
    <Card padding={6}>
      <VStack gap={5}>
        <VStack gap={1}>
          <Heading level={2}>{product.name}</Heading>
          <Link href={product.url} isExternalLink>{product.url}</Link>
          <Text display="block">{`Reward: ${product.reward}`}</Text>
          <Text type="supporting">{`${product.codes.length} of ${most} codes. Sales you wrote: ${total}.`}</Text>
        </VStack>
        {product.codes.length > 0 && (
          <VStack gap={4} role="list" aria-label={`Codes of ${product.name}`}>
            {product.codes.map((c) => <CodeRow key={c.id} product={product} sold={c} reload={reload} />)}
          </VStack>
        )}
        {product.codes.length < most && <AddCode product={product} reload={reload} />}
        <Collapsible trigger="Change the product" defaultIsOpen={false}>
          <ProductForm product={product} reload={reload} />
        </Collapsible>
        <Collapsible trigger="Delete the product" defaultIsOpen={false}>
          <VStack gap={3} hAlign="start">
            <CheckboxInput label={`Yes, delete ${product.name}, its codes and their sales`} value={sure} onChange={setSure} />
            {error && <Banner status="error" title={error} />}
            <Button variant="destructive" label="Delete product" clickAction={async () => { await submit(`/api/products/${product.id}/delete`, { sure: sure ? 'yes' : '' }); }} />
          </VStack>
        </Collapsible>
      </VStack>
    </Card>
  );
}

export default function Affiliates() {
  const { data, error, load } = useLoad<Products>('/api/products');
  const done = useRoute().query.get('done');
  const [unsaved, setUnsaved] = useState<ReadonlySet<string>>(new Set());
  const mark = useCallback((form: string, is: boolean) => setUnsaved((old) => {
    if (old.has(form) === is) return old;
    const next = new Set(old);
    if (is) next.add(form); else next.delete(form);
    return next;
  }), []);
  useLeaveGuard(unsaved.size > 0);
  const about = 'Affiliates are people who tell others about your product and get a reward when somebody buys. Each one gets a discount code of their own, and you write down what each code sold.';
  return (
    <Page title="Affiliates" width="text" about={about}>
      <Unsaved.Provider value={mark}>
      <VStack gap={6}>
        {done && done in DONE && <Banner status="success" title={DONE[done as keyof typeof DONE]} />}
        {error && data && <Banner status="error" title={error} />}
        {!data && (error ? <Failed message={error} onRetry={() => void load()} /> : <LoadingRows />)}
        {data && (
          <>
            <Text display="block">You pay the people yourself: no money goes through Flisk. Whoever shares a code must say that they get something for it.</Text>
            {data.products.map((p) => <ProductCard key={p.id} product={p} most={data.most.codes} reload={load} />)}
            {data.products.length < data.most.products
              ? (
                <Card padding={6}>
                  <VStack gap={4}><Heading level={2}>{data.products.length ? 'Add another product' : 'Add your first product'}</Heading><ProductForm reload={load} /></VStack>
                </Card>
              )
              : <Text>{`You have ${data.most.products} products, the most one person can have. Delete one to add another.`}</Text>}
          </>
        )}
      </VStack>
      </Unsaved.Provider>
    </Page>
  );
}
