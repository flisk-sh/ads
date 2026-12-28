// What the pages with several small forms share: send one, say what happened, and ask before unsaved words are left.
import { createContext, useCallback, useContext, useEffect, useId, useState, type ReactNode } from 'react';
import { go, useLeaveGuard } from '../kit/router.ts';
import { wordsOf } from '../kit/session.tsx';
import { send } from './api.ts';

export type Reload = () => Promise<unknown>;

/** Sends one form, loads the list again and says what happened. False when it did not work, with the words to show. */
export function useForm(reload: Reload, page: string) {
  const [error, setError] = useState('');
  const submit = async (path: string, fields: Record<string, string>) => {
    setError('');
    // What an earlier action said goes, so it does not stand beside the answer to this one.
    go(page, { replace: true });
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

const Mark = createContext<(form: string, is: boolean) => void>(() => {});
/** Each form says whether something typed in it is not saved. */
export function useUnsaved(is: boolean) {
  const mark = useContext(Mark);
  const form = useId();
  useEffect(() => { mark(form, is); return () => mark(form, false); }, [mark, form, is]);
}
export function Unsaved({ children }: { children: ReactNode }) {
  const [unsaved, setUnsaved] = useState<ReadonlySet<string>>(new Set());
  const mark = useCallback((form: string, is: boolean) => setUnsaved((old) => {
    if (old.has(form) === is) return old;
    const next = new Set(old);
    if (is) next.add(form); else next.delete(form);
    return next;
  }), []);
  useLeaveGuard(unsaved.size > 0);
  return <Mark.Provider value={mark}>{children}</Mark.Provider>;
}

export const cut = (text: string, max: number) => [...text].slice(0, max).join('');
