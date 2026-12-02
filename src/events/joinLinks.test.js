import { describe, expect, it } from 'vitest';
import { joinLinks } from './joinLinks';

const group = {
  name: 'Lodhi Reads',
  links: { instagram: 'lodhireads', whatsapp: 'https://chat.whatsapp.com/abc', website: '' },
};

describe('joinLinks', () => {
  it('lists the event link first, then the group chat, Instagram and website', () => {
    const links = joinLinks({
      sourceUrl: 'https://www.instagram.com/p/x/',
      group: { ...group, links: { ...group.links, website: 'https://lodhireads.in/join' } },
    });
    expect(links.map((l) => l.key)).toEqual(['source', 'chat', 'instagram', 'website']);
    expect(links[0]).toMatchObject({ sub: 'instagram.com', kind: 'primary' });
    expect(links[2].href).toBe('https://instagram.com/lodhireads');
  });
  it('skips what is missing and never lets a non-web link through', () => {
    expect(joinLinks({ sourceUrl: 'javascript:alert(1)', group: null })).toEqual([]);
    expect(
      joinLinks({ sourceUrl: '', group: { name: 'x', links: { whatsapp: 'ftp://x' } } }),
    ).toEqual([]);
    expect(joinLinks({ sourceUrl: 'https://tickets.example/e' }).map((l) => l.key)).toEqual([
      'source',
    ]);
  });
});
