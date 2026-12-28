// Everything the exchange keeps, in the SQLite of one Durable Object. `sql(query, ...values)` gives rows, so the tests run it on Bun's SQLite.
import { ahead, LIMITS, Problem, sameSite, ADDED_BEFORE } from './rules.js';
import { PLACES } from './places.js';
import { isTopic } from './topics.js';

const HOUR = 3600_000;
const DAY = 24 * HOUR;
export const SEEN = 30 * 24 * 3600_000; // how long a person's look at a page counts (docs/adr/0022)
const EARLY = 5 * 24 * 3600_000; // the next look is asked for this long before
export const MISSES = 2; // days in a row without our ad, after which theirs stops
const GIVE_UP = 30; // days in a row after which we stop opening the page by ourselves

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS setting (name TEXT PRIMARY KEY, value TEXT NOT NULL)',
  `CREATE TABLE IF NOT EXISTS site (
    id TEXT PRIMARY KEY, owner INTEGER NOT NULL, login TEXT NOT NULL, url TEXT NOT NULL, category TEXT NOT NULL, code TEXT NOT NULL UNIQUE,
    created INTEGER NOT NULL, proved INTEGER, checked INTEGER, misses INTEGER NOT NULL DEFAULT 0, held TEXT)`,
  'CREATE INDEX IF NOT EXISTS site_owner ON site (owner)',
  `CREATE TABLE IF NOT EXISTS card (
    id INTEGER PRIMARY KEY AUTOINCREMENT, site TEXT NOT NULL, title TEXT NOT NULL, text TEXT NOT NULL, link TEXT NOT NULL, image TEXT NOT NULL,
    state TEXT NOT NULL, reason TEXT, decided_by TEXT, decided INTEGER, created INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS card_site ON card (site, id)',
  'CREATE TABLE IF NOT EXISTS image (id TEXT PRIMARY KEY, type TEXT NOT NULL, bytes BLOB NOT NULL)',
  'CREATE TABLE IF NOT EXISTS look (id INTEGER PRIMARY KEY AUTOINCREMENT, site TEXT NOT NULL, at INTEGER NOT NULL, ok INTEGER NOT NULL, note TEXT NOT NULL, asked INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS look_site ON look (site, id)',
  'CREATE TABLE IF NOT EXISTS report (site TEXT NOT NULL, by INTEGER NOT NULL, reason TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (site, by))',
  // Affiliates (docs/adr/0015): a maker's products, and the codes they made in their own checkout. Nothing about a buyer.
  'CREATE TABLE IF NOT EXISTS product (id TEXT PRIMARY KEY, owner INTEGER NOT NULL, name TEXT NOT NULL, url TEXT NOT NULL, reward TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS product_owner ON product (owner)',
  'CREATE TABLE IF NOT EXISTS code (id TEXT PRIMARY KEY, product TEXT NOT NULL, code TEXT NOT NULL, label TEXT NOT NULL, sales INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS code_product ON code (product)',
  // Media buying (docs/adr/0023): what a person wrote down about an ad they paid for somewhere. Money in cents.
  'CREATE TABLE IF NOT EXISTS buy (id TEXT PRIMARY KEY, owner INTEGER NOT NULL, place TEXT NOT NULL, cost INTEGER NOT NULL, visitors INTEGER NOT NULL, sales INTEGER NOT NULL, created INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS buy_owner ON buy (owner)',
  // API keys (docs/adr/0021): one for a person, and only its hash. `day` and `used` count today's calls.
  'CREATE TABLE IF NOT EXISTS apikey (owner INTEGER PRIMARY KEY, login TEXT NOT NULL, hash TEXT NOT NULL UNIQUE, created INTEGER NOT NULL, day INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0)',
];

const random = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export class Store {
  constructor(sql, now = Date.now) {
    this.sql = sql;
    this.now = now;
    for (const q of SCHEMA) sql(q);
    if (!sql('PRAGMA table_info(card)').some((c) => c.name === 'topics')) sql("ALTER TABLE card ADD COLUMN topics TEXT NOT NULL DEFAULT '[]'");
    // A partner with its own ad manager (docs/adr/0022): the page that shows our ad, and when a person last saw it there.
    const columns = sql('PRAGMA table_info(site)').map((c) => c.name);
    for (const [name, type] of [['manager', 'INTEGER NOT NULL DEFAULT 0'], ['page', 'TEXT'], ['confirmed', 'INTEGER'], ['offer', 'INTEGER'], ['contact', 'TEXT'], ['paid_until', 'INTEGER']]) if (!columns.includes(name)) sql(`ALTER TABLE site ADD COLUMN ${name} ${type}`);
  }
  one(q, ...v) { return this.sql(q, ...v)[0] ?? null; }

  /** The key for the session cookies, made once. */
  secret() {
    this.sql('INSERT OR IGNORE INTO setting (name, value) VALUES (?, ?)', 'session', hex(crypto.getRandomValues(new Uint8Array(32))));
    return this.one('SELECT value FROM setting WHERE name = ?', 'session').value;
  }

  addSite({ owner, login, url, category, manager = false }) {
    if (this.one('SELECT count(*) n FROM site WHERE owner = ?', owner).n >= LIMITS.sites) throw new Problem(`You can have ${LIMITS.sites} sites. Delete one first.`);
    if (this.one('SELECT count(*) n FROM site').n >= LIMITS.allSites) throw new Problem('The exchange is full for now. Please come back later.');
    if (this.sql('SELECT url FROM site WHERE owner = ?', owner).some((s) => sameSite(s.url, url))) throw new Problem(ADDED_BEFORE);
    const id = random(10);
    this.sql('INSERT INTO site (id, owner, login, url, category, code, created, manager) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', id, owner, login, url, category, `x-${random(10)}`, this.now(), manager ? 1 : 0);
    return { id };
  }

  /** The site when it belongs to this person, else null. */
  mine({ id, owner }) {
    const site = this.one('SELECT * FROM site WHERE id = ? AND owner = ?', id, owner);
    if (!site) return null;
    return { ...site, paid: site.paid_until > this.now(), live: this.live(id), last: this.one('SELECT * FROM card WHERE site = ? ORDER BY id DESC LIMIT 1', id), looks: this.sql('SELECT at, ok, note FROM look WHERE site = ? ORDER BY id DESC LIMIT 5', id) };
  }
  live(site) { return this.one("SELECT * FROM card WHERE site = ? AND state = 'yes' ORDER BY id DESC LIMIT 1", site); }
  sitesOf({ owner }) { return this.sql('SELECT id FROM site WHERE owner = ? ORDER BY created', owner).map((s) => this.mine({ id: s.id, owner })); }

  async saveCard({ id, owner, title, text, link, image, topics = [] }) {
    if (!this.one('SELECT 1 x FROM site WHERE id = ? AND owner = ?', id, owner)) return null;
    let picture = this.one('SELECT image FROM card WHERE site = ? ORDER BY id DESC LIMIT 1', id)?.image;
    if (image) {
      const bytes = Uint8Array.from(atob(image.base64), (c) => c.charCodeAt(0));
      picture = hex(await crypto.subtle.digest('SHA-256', bytes)).slice(0, 32);
      this.sql('INSERT OR IGNORE INTO image (id, type, bytes) VALUES (?, ?, ?)', picture, image.type, bytes.buffer);
    }
    if (!picture) throw new Problem('Choose a picture.');
    // Only the newest version waits. The one that was accepted keeps showing until a person has said yes to the new one.
    this.sql("DELETE FROM card WHERE site = ? AND state = 'waiting'", id);
    this.sql("INSERT INTO card (site, title, text, link, image, state, created, topics) VALUES (?, ?, ?, ?, ?, 'waiting', ?, ?)", id, title, text, link, picture, this.now(), JSON.stringify(topics));
    this.dropImages();
    return { ok: true };
  }
  dropImages() { this.sql('DELETE FROM image WHERE id NOT IN (SELECT image FROM card)'); }

  /** May this person press Check now? Counts the press. */
  mayCheck({ id, owner }) {
    const site = this.one('SELECT id, url, code, manager, page, proved, misses, confirmed FROM site WHERE id = ? AND owner = ?', id, owner);
    if (!site) return null;
    const n = this.one('SELECT count(*) n FROM look WHERE site = ? AND asked = 1 AND at > ?', id, this.now() - HOUR).n;
    if (n >= LIMITS.checksAnHour) throw new Problem(`You can check ${LIMITS.checksAnHour} times an hour. Please wait a little.`, 429, 3600);
    return site;
  }

  /** The page that shows our ad, for a partner with its own ad manager. Another page has to be proved again. */
  setPage({ id, owner, page }) {
    const site = this.one('SELECT url, page FROM site WHERE id = ? AND owner = ? AND manager = 1', id, owner);
    if (!site) return null;
    if (site.page !== null && site.page !== page) this.sql('UPDATE site SET proved = NULL, checked = NULL, misses = 0, confirmed = NULL WHERE id = ?', id);
    this.sql('UPDATE site SET page = ? WHERE id = ?', page, id);
    return { ok: true };
  }

  /** The owner opened `page`. There: it counts for SEEN. Not there: the partner is told, and nobody is asked again until they are. */
  seen({ id, page, there }) {
    if (!this.one('SELECT 1 x FROM site WHERE id = ? AND manager = 1 AND page = ?', id, page)) throw new Problem('The partner changed the page. Reload and look again.');
    if (there) {
      this.sql('UPDATE site SET confirmed = ? WHERE id = ?', this.now(), id);
      return this.looked({ id, ok: true, note: 'A person at Flisk saw our ad on your page.' });
    }
    this.looked({ id, ok: false, note: `A person at Flisk did not see our ad, with our link, on ${page}. Put it there and press the button again.`, asked: true });
    this.sql('UPDATE site SET page = NULL, proved = NULL, checked = NULL, misses = 0, confirmed = NULL WHERE id = ?', id);
    return { ok: true };
  }

  /** Pages that the daily look cannot read: never seen by a person, or the look is about to end. */
  unseen() {
    return this.sql(`SELECT id, login, page, code, url FROM site WHERE manager = 1 AND page IS NOT NULL AND (proved IS NULL OR misses > 0 OR confirmed IS NOT NULL)
      AND (confirmed IS NULL OR confirmed <= ?) ORDER BY confirmed, created LIMIT 50`, this.now() - SEEN + EARLY);
  }

  looked({ id, ok, note, asked = false }) {
    const site = this.one('SELECT * FROM site WHERE id = ?', id);
    if (!site) return null;
    const now = this.now();
    // Scripts draw the ad on some pages, so a look that misses says nothing while a person saw it lately (docs/adr/0022).
    if (!ok && site.manager && site.confirmed > now - SEEN) { ok = true; note = 'A person at Flisk saw our ad on your page.'; }
    this.sql('INSERT INTO look (site, at, ok, note, asked) VALUES (?, ?, ?, ?, ?)', id, now, ok ? 1 : 0, note, asked ? 1 : 0);
    this.sql('DELETE FROM look WHERE site = ? AND id NOT IN (SELECT id FROM look WHERE site = ? ORDER BY id DESC LIMIT 30)', id, id);
    if (ok) this.sql('UPDATE site SET proved = coalesce(proved, ?), checked = ?, misses = 0 WHERE id = ?', now, now, id);
    // A press on Check that fails is no missed day: only the daily look counts.
    else if (!asked) this.sql('UPDATE site SET checked = ?, misses = misses + 1 WHERE id = ?', now, id);
    // What counted, which is not always what the look found.
    return { ok, note };
  }

  /** Sites whose daily look is due, and when the next one is. */
  due({ limit }) {
    const before = this.now() - DAY;
    const where = 'proved IS NOT NULL AND misses < ?';
    return {
      sites: this.sql(`SELECT id, coalesce(page, url) url, code FROM site WHERE ${where} AND checked <= ? ORDER BY checked LIMIT ?`, GIVE_UP, before, limit),
      next: (this.one(`SELECT min(checked) t FROM site WHERE ${where}`, GIVE_UP).t ?? null),
    };
  }

  waiting() {
    return this.sql(`SELECT card.*, site.url, site.category, site.login, site.proved, site.misses, site.held, site.offer, site.paid_until FROM card JOIN site ON site.id = card.site
      WHERE card.state = 'waiting' ORDER BY (site.proved IS NULL AND site.offer IS NULL AND site.paid_until IS NULL), card.id LIMIT 50`)
      .map((c) => ({ ...c, paid: c.paid_until > this.now() }));
  }
  /** How much waits for the owner. Numbers only: this answer is public. An ad counts once its partner has put ours up. */
  todo() {
    return {
      cards: this.one("SELECT count(*) n FROM card JOIN site ON site.id = card.site WHERE card.state = 'waiting' AND (site.proved IS NOT NULL OR site.offer IS NOT NULL OR site.paid_until > ?)", this.now()).n + this.unseen().length,
      offers: this.one('SELECT count(*) n FROM site WHERE offer IS NOT NULL AND (paid_until IS NULL OR paid_until <= ?)', this.now()).n,
      reported: this.one('SELECT count(DISTINCT site) n FROM report').n,
    };
  }
  running() {
    return this.sql('SELECT id, url, category, login, proved, misses, held, paid_until FROM site WHERE proved IS NOT NULL OR paid_until > ? ORDER BY (held IS NULL), created DESC LIMIT 200', this.now())
      .map((s) => ({ ...s, paid: s.paid_until > this.now(), card: this.live(s.id), reports: this.sql('SELECT reason, at FROM report WHERE site = ?', s.id) })).filter((s) => s.card);
  }

  decide({ card, yes, reason, by, category }) {
    const row = this.one("SELECT id, site FROM card WHERE id = ? AND state = 'waiting'", card);
    if (!row) throw new Problem('That ad is not waiting any more. Its owner may have changed it.');
    if (!yes && !reason) throw new Problem('Say why, so the partner knows what to change.');
    this.sql('UPDATE card SET state = ?, reason = ?, decided_by = ?, decided = ? WHERE id = ?', yes ? 'yes' : 'no', reason || null, by, this.now(), card);
    if (category) this.sql('UPDATE site SET category = ? WHERE id = ?', category, row.site);
    // A yes means that it shows. So it also ends a stop, and the reports that were the reason for it.
    if (yes) { this.sql('UPDATE site SET held = NULL WHERE id = ?', row.site); this.sql('DELETE FROM report WHERE site = ?', row.site); }
    // Older versions go. The last accepted one stays, because it is the one that shows after a no.
    const live = this.live(row.site)?.id ?? 0;
    this.sql('DELETE FROM card WHERE site = ? AND id NOT IN (?, ?)', row.site, card, live);
    this.dropImages();
    return { ok: true };
  }

  /** A person stops an ad that runs, or lets it run again. Its reports are settled with that. */
  hold({ id, reason }) {
    this.sql('UPDATE site SET held = ? WHERE id = ?', reason || null, id);
    this.sql('DELETE FROM report WHERE site = ?', id);
    return { ok: true };
  }

  report({ id, by, reason }) {
    if (!this.one('SELECT 1 x FROM site WHERE id = ?', id)) return null;
    this.sql('INSERT OR REPLACE INTO report (site, by, reason, at) VALUES (?, ?, ?, ?)', id, by, reason, this.now());
    if (this.one('SELECT count(*) n FROM report WHERE site = ?', id).n >= 3) this.sql('UPDATE site SET held = coalesce(held, ?) WHERE id = ?', 'Three people reported this ad. A person will look at it.', id);
    return { ok: true };
  }

  /** Up to 20 cards for a place, in an order that changes each day, so that everybody has the same chance.
   * Each comes with its keywords. The site chooses: among the ads that match what it shows, or among all when none does (docs/adr/0008). */
  cards({ place }) {
    const takes = PLACES[place].takes;
    const day = Math.floor(this.now() / DAY);
    const rank = (id) => { let h = day; for (const c of id) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return Math.imul(h, 2654435761) >>> 0; };
    return this.sql(`SELECT id, url, category, paid_until FROM site WHERE ((proved IS NOT NULL AND misses < ?) OR paid_until > ?) AND held IS NULL AND category IN (${takes.map(() => '?').join(',')})`, MISSES, this.now(), ...takes)
      .map((s) => ({ ...s, paid: s.paid_until > this.now(), card: this.live(s.id) })).filter((s) => s.card)
      .sort((a, b) => rank(a.id) - rank(b.id)).slice(0, 20)
      .map(({ id, url, paid, card }) => ({ id, paid, title: card.title, text: card.text, link: card.link, image: card.image, by: new URL(url).hostname, topics: JSON.parse(card.topics || '[]').filter(isTopic) }));
  }

  picture({ id }) {
    const row = this.one('SELECT type, bytes FROM image WHERE id = ?', id);
    if (!row) return null;
    let s = '';
    for (const b of new Uint8Array(row.bytes)) s += String.fromCharCode(b);
    return { type: row.type, base64: btoa(s) };
  }

  remove({ id, owner }) {
    if (!this.one('SELECT 1 x FROM site WHERE id = ? AND owner = ?', id, owner)) return null;
    for (const t of ['card', 'look', 'report']) this.sql(`DELETE FROM ${t} WHERE site = ?`, id);
    this.sql('DELETE FROM site WHERE id = ?', id);
    this.dropImages();
    return { ok: true };
  }
  addProduct({ owner, name, url, reward }) {
    if (this.one('SELECT count(*) n FROM product WHERE owner = ?', owner).n >= LIMITS.products) throw new Problem(`You can have ${LIMITS.products} products. Delete one first.`);
    if (this.one('SELECT count(*) n FROM product').n >= LIMITS.allProducts) throw new Problem('Affiliates is full for now. Please come back later.');
    const id = random(10);
    this.sql('INSERT INTO product (id, owner, name, url, reward, created) VALUES (?, ?, ?, ?, ?, ?)', id, owner, name, url, reward, this.now());
    return { id };
  }
  /** Is this product this person's? */
  owns(id, owner) { return Boolean(this.one('SELECT 1 x FROM product WHERE id = ? AND owner = ?', id, owner)); }
  productsOf({ owner }) {
    return this.sql('SELECT id, name, url, reward FROM product WHERE owner = ? ORDER BY created, rowid', owner)
      .map((p) => ({ ...p, codes: this.sql('SELECT id, code, label, sales FROM code WHERE product = ? ORDER BY created, rowid', p.id) }));
  }
  editProduct({ id, owner, name, url, reward }) {
    if (!this.owns(id, owner)) return null;
    this.sql('UPDATE product SET name = ?, url = ?, reward = ? WHERE id = ?', name, url, reward, id);
    return { ok: true };
  }
  removeProduct({ id, owner }) {
    if (!this.owns(id, owner)) return null;
    this.sql('DELETE FROM code WHERE product = ?', id);
    this.sql('DELETE FROM product WHERE id = ?', id);
    return { ok: true };
  }
  addCode({ id, owner, code, label }) {
    if (!this.owns(id, owner)) return null;
    const codes = this.sql('SELECT code FROM code WHERE product = ?', id);
    if (codes.length >= LIMITS.productCodes) throw new Problem(`A product can have ${LIMITS.productCodes} codes. Delete one first.`);
    // Checkouts read a code the same in small and capital letters.
    if (codes.some((c) => c.code.toLowerCase() === code.toLowerCase())) throw new Problem('This product has that code already.');
    this.sql('INSERT INTO code (id, product, code, label, created) VALUES (?, ?, ?, ?, ?)', random(10), id, code, label, this.now());
    return { ok: true };
  }
  setSales({ id, owner, code, sales }) {
    if (!this.owns(id, owner) || !this.one('SELECT 1 x FROM code WHERE id = ? AND product = ?', code, id)) return null;
    this.sql('UPDATE code SET sales = ? WHERE id = ?', sales, code);
    return { ok: true };
  }
  removeCode({ id, owner, code }) {
    if (!this.owns(id, owner) || !this.one('SELECT 1 x FROM code WHERE id = ? AND product = ?', code, id)) return null;
    this.sql('DELETE FROM code WHERE id = ?', code);
    return { ok: true };
  }
  // Pay to be shown (docs/adr/0023). No money passes through here: a person at Flisk sends an invoice and writes the date it is paid to.
  offer({ id, owner, amount, email }) {
    const site = this.mine({ id, owner });
    if (!site) return null;
    if (!site.last) throw new Problem('Make your ad first, on the page of your site.');
    this.sql('UPDATE site SET offer = ?, contact = ? WHERE id = ?', amount, email, id);
    return { ok: true };
  }
  withdraw({ id, owner }) {
    if (!this.one('SELECT 1 x FROM site WHERE id = ? AND owner = ?', id, owner)) return null;
    // A paid time that runs stays: it is paid for.
    this.sql('UPDATE site SET offer = NULL, contact = NULL WHERE id = ?', id);
    return { ok: true };
  }
  offers() {
    return this.sql('SELECT id, url, category, login, offer, contact, paid_until FROM site WHERE offer IS NOT NULL OR paid_until > ? ORDER BY (paid_until IS NOT NULL), created LIMIT 100', this.now())
      .map((s) => ({ ...s, paid: s.paid_until > this.now(), card: this.one('SELECT * FROM card WHERE site = ? ORDER BY id DESC LIMIT 1', s.id), live: Boolean(this.live(s.id)) }));
  }
  /** A person at Flisk will not take the offer. The email goes with it. */
  decline({ id }) {
    if (!this.one('SELECT 1 x FROM site WHERE id = ?', id)) return null;
    this.sql('UPDATE site SET offer = NULL, contact = NULL WHERE id = ?', id);
    return { ok: true };
  }
  /** `until`: the last moment that is paid, or null to end it. */
  setPaid({ id, until }) {
    if (!this.one('SELECT 1 x FROM site WHERE id = ?', id)) return null;
    if (until !== null) ahead(until, this.now());
    this.sql('UPDATE site SET paid_until = ? WHERE id = ?', until, id);
    return { ok: true };
  }

  // Ads you paid for (docs/adr/0023).
  buysOf({ owner }) { return this.sql('SELECT id, place, cost, visitors, sales FROM buy WHERE owner = ? ORDER BY created, rowid', owner); }
  addBuy({ owner, place, cost, visitors, sales }) {
    if (this.one('SELECT count(*) n FROM buy WHERE owner = ?', owner).n >= LIMITS.buys) throw new Problem(`You can keep ${LIMITS.buys} ads here. Delete one first.`);
    if (this.one('SELECT count(*) n FROM buy').n >= LIMITS.allBuys) throw new Problem('This page is full for now. Please come back later.');
    this.sql('INSERT INTO buy (id, owner, place, cost, visitors, sales, created) VALUES (?, ?, ?, ?, ?, ?, ?)', random(10), owner, place, cost, visitors, sales, this.now());
    return { ok: true };
  }
  editBuy({ id, owner, place, cost, visitors, sales }) {
    if (!this.one('SELECT 1 x FROM buy WHERE id = ? AND owner = ?', id, owner)) return null;
    this.sql('UPDATE buy SET place = ?, cost = ?, visitors = ?, sales = ? WHERE id = ?', place, cost, visitors, sales, id);
    return { ok: true };
  }
  removeBuy({ id, owner }) {
    if (!this.one('SELECT 1 x FROM buy WHERE id = ? AND owner = ?', id, owner)) return null;
    this.sql('DELETE FROM buy WHERE id = ?', id);
    return { ok: true };
  }

  makeKey({ owner, login, hash }) {
    const old = this.one('SELECT day, used FROM apikey WHERE owner = ?', owner);
    if (!old && this.one('SELECT count(*) n FROM apikey').n >= LIMITS.keys) throw new Problem('No more keys for now. Please come back later.');
    // A new key does not start the day's count again.
    this.sql('INSERT OR REPLACE INTO apikey (owner, login, hash, created, day, used) VALUES (?, ?, ?, ?, ?, ?)', owner, login, hash, this.now(), old?.day ?? 0, old?.used ?? 0);
    return { ok: true };
  }
  keyOf({ owner }) {
    const k = this.one('SELECT created, day, used FROM apikey WHERE owner = ?', owner);
    return { made: k?.created ?? null, usedToday: k && k.day === Math.floor(this.now() / DAY) ? k.used : 0 };
  }
  removeKey({ owner }) {
    this.sql('DELETE FROM apikey WHERE owner = ?', owner);
    return { ok: true };
  }
  /** Who holds this key, and counts the call: each key has a day's limit, and all keys together have one. */
  useKey({ hash }) {
    const k = this.one('SELECT owner, login, day, used FROM apikey WHERE hash = ?', hash);
    if (!k) return null;
    const day = Math.floor(this.now() / DAY);
    const wait = Math.ceil(((day + 1) * DAY - this.now()) / 1000);
    const used = k.day === day ? k.used : 0;
    if (used >= LIMITS.keyCallsADay) throw new Problem(`This key has made ${LIMITS.keyCallsADay} calls today. It can call again tomorrow (UTC).`, 429, wait);
    const [on, all] = (this.one("SELECT value FROM setting WHERE name = 'api_day'")?.value ?? '0:0').split(':').map(Number);
    const total = on === day ? all : 0;
    if (total >= LIMITS.allCallsADay) throw new Problem('The API is at its limit for today. It opens again tomorrow (UTC).', 429, wait);
    this.sql('UPDATE apikey SET day = ?, used = ? WHERE owner = ?', day, used + 1, k.owner);
    this.sql("INSERT OR REPLACE INTO setting (name, value) VALUES ('api_day', ?)", `${day}:${total + 1}`);
    return { owner: k.owner, login: k.login };
  }

  /** How many people have a product, for the 30 days in docs/adr/0015. */
  makers() { return this.one('SELECT count(DISTINCT owner) n FROM product').n; }

  /** Everything about a person: their sites, their products, and the reports they sent. */
  forget({ owner }) {
    for (const s of this.sql('SELECT id FROM site WHERE owner = ?', owner)) this.remove({ id: s.id, owner });
    for (const p of this.sql('SELECT id FROM product WHERE owner = ?', owner)) this.removeProduct({ id: p.id, owner });
    this.sql('DELETE FROM report WHERE by = ?', owner);
    this.sql('DELETE FROM buy WHERE owner = ?', owner);
    this.removeKey({ owner });
    return { ok: true };
  }
}
