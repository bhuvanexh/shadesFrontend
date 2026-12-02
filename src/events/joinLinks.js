// Where to officially join a plan (Phase 28): the "I'm in" box lists them. Only http(s) links, so a
// bad value can never become a javascript: link.

/** Pure. The ways to join, best first: [{ key, label, sub, href, kind }]. Only http(s) links. */
export const joinLinks = (event) => {
  const out = [];
  const web = (raw) => {
    try {
      const u = new URL(raw);
      return u.protocol === 'https:' || u.protocol === 'http:' ? u : null;
    } catch {
      return null;
    }
  };
  const source = event?.sourceUrl ? web(event.sourceUrl) : null;
  if (source)
    out.push({
      key: 'source',
      label: 'Event post or ticket link',
      sub: source.hostname.replace(/^www\./, ''),
      href: source.toString(),
      kind: 'primary',
    });
  const links = event?.group?.links || {};
  if (links.whatsapp && web(links.whatsapp))
    out.push({
      key: 'chat',
      label: `${event.group.name} group chat`,
      sub: web(links.whatsapp).hostname.replace(/^www\./, ''),
      href: web(links.whatsapp).toString(),
      kind: 'chat',
    });
  if (links.instagram)
    out.push({
      key: 'instagram',
      label: `@${links.instagram} on Instagram`,
      sub: 'instagram.com',
      href: `https://instagram.com/${encodeURIComponent(links.instagram)}`,
      kind: 'instagram',
    });
  if (links.website && web(links.website))
    out.push({
      key: 'website',
      label: `${event.group.name} website`,
      sub: web(links.website).hostname.replace(/^www\./, ''),
      href: web(links.website).toString(),
      kind: 'website',
    });
  return out;
};
