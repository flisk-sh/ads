import { describe, expect, test } from 'bun:test';
import { cardLink, category, lookTwice, picture, siteAddress, words } from '../worker/rules.js';
import { CATEGORIES, PLACES, placesFor } from '../worker/places.js';
import { PNG } from './helpers.js';

const bytes = (...parts) => new Uint8Array(parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p)));

describe('what a partner may send', () => {
  test('a site is a public https page, and not one of ours', () => {
    expect(siteAddress(' https://a.com/play#x ').href).toBe('https://a.com/play');
    // Other people's sites live here: apps on Ship, and pages of Founder.
    expect(siteAddress('https://shop-octo.app.flisk.si/').href).toBe('https://shop-octo.app.flisk.si/');
    expect(() => siteAddress('https://shop.flisk.sh/')).toThrow('long address');
    for (const flisk of ['https://app.flisk.si', 'https://chat.flisk.si', 'https://a.b.app.flisk.si', 'https://xapp.flisk.si', 'https://www.flisk.sh', 'https://flisk.si']) expect(() => siteAddress(flisk)).toThrow("Flisk's own");
    expect(siteAddress('a.com/play').href).toBe('https://a.com/play');
    for (const bad of ['', 'a.com:81', 'http://a.com', 'https://localhost', 'https://10.0.0.1', 'https://a.com:81', 'https://me:pw@a.com', 'https://pages.flisk.si/x', 'https://flisk.sh', 'javascript:alert(1)']) expect(() => siteAddress(bad)).toThrow();
  });
  test('the link of a card stays on that site', () => {
    expect(cardLink('https://a.com/game', 'https://a.com/')).toBe('https://a.com/game');
    for (const bad of ['https://b.com/', 'https://a.com.b.com/', 'http://a.com/']) expect(() => cardLink(bad, 'https://a.com/')).toThrow();
  });
  test('words are trimmed, counted as a person counts, and hold no hidden characters', () => {
    expect(words('  a \u202e b\n', 40, 'x')).toBe('a b');
    expect(words('🎮'.repeat(40), 40, 'x')).toHaveLength(80);
    for (const bad of ['', ' \u200b ', 'a'.repeat(41)]) expect(() => words(bad, 40, 'x')).toThrow();
  });
  test('a picture is known by its bytes, small and still', () => {
    expect(picture(PNG)).toBe('image/png');
    expect(picture(bytes([0xff, 0xd8, 0xff], 'x'))).toBe('image/jpeg');
    expect(picture(bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8 '))).toBe('image/webp');
    for (const bad of [bytes(), bytes('<svg>'), bytes('GIF89a'), bytes([...PNG], 'acTL'), bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8XANIM'), bytes([...PNG], [...new Uint8Array(100_000)])]) expect(() => picture(bad)).toThrow();
  });
  test('words to look at twice are whole words', () => {
    expect(lookTwice('Free crypto!', 'Better letters')).toEqual(['crypto']);
  });
  test('every category is known, and every place takes real ones', () => {
    expect(() => category('toString')).toThrow();
    for (const p of Object.values(PLACES)) for (const c of p.takes) expect(CATEGORIES).toHaveProperty(c);
    expect(placesFor('other')).toEqual([]);
  });
});
