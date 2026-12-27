// The address "/": a visitor sees what this is, a partner sees their cards.
import { useSession } from '../../kit/session.tsx';
import Cards from './Cards.tsx';
import Landing from './Landing.tsx';

export default function Start() {
  return useSession().who ? <Cards /> : <Landing />;
}
