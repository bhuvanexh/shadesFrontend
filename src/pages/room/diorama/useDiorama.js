import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { chooseObjects, paletteFor } from './roomTaste';

export const stillMotion = () =>
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/**
 * The room's 3D engine on a page: loads it (Three.js comes only with it), then keeps it showing what the
 * page knows. One engine for the life of the page; what changes is changed in place.
 *   host      — ref of the element the canvas goes into
 *   profile   — whose taste furnishes it; `sign` is what the neon says
 *   contents  — what hangs and stands in it (setContents in engine.js); memoised by the caller
 *   view      — the part to look at; insets(wide) → what covers the screen; `boxes` are refs of the
 *               things that cover it (watched for size), `layout` a key that changes when they do
 */
const useDiorama = ({
  host,
  profile,
  sign,
  contents,
  mood,
  lamps = true,
  view,
  insets,
  boxes,
  layout = '',
  onTap,
  onFirstTouch,
}) => {
  const dio = useRef(null);
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false); // no WebGL: the lists still work, on a plain backdrop
  const objects = useMemo(() => chooseObjects(profile), [profile]);
  const furniture = JSON.stringify(objects.map(({ id, slot }) => ({ id, slot })));
  const palette = paletteFor(objects);

  const latest = useRef({});
  latest.current = { furniture, palette, insets, onTap, onFirstTouch };

  useEffect(() => {
    let gone = false;
    const root = document.documentElement;
    // The room covers the globe: its animations rest and it isn't drawn (see diorama.css).
    root.setAttribute('data-map-covered', '');
    const fonts = Promise.race([
      Promise.all(['700 40px Rajdhani', '500 20px Inter'].map((f) => document.fonts?.load(f))),
      new Promise((done) => setTimeout(done, 1200)),
    ]).catch(() => {});
    Promise.all([import('./engine'), fonts])
      .then(([{ default: createDiorama }]) => {
        if (gone) return;
        dio.current = createDiorama(host.current, {
          still: stillMotion(),
          lowEnd: root.dataset.lowend === 'true',
          objects: JSON.parse(latest.current.furniture),
          palette: latest.current.palette,
          onTap: (id, item) => latest.current.onTap?.(id, item),
          onFirstTouch: () => latest.current.onFirstTouch?.(),
        });
        if (import.meta.env.DEV) window.__dio = dio.current;
        setReady(true);
      })
      .catch(() => !gone && setFlat(true));
    return () => {
      gone = true;
      root.removeAttribute('data-map-covered');
      dio.current?.dispose();
      dio.current = null;
      setReady(false);
    };
  }, [host]);

  useEffect(() => {
    if (ready) dio.current.setMood(mood);
  }, [ready, mood]);
  useEffect(() => {
    if (ready) dio.current.setName(sign);
  }, [ready, sign]);
  useEffect(() => {
    if (ready) dio.current.furnish(JSON.parse(furniture), palette);
  }, [ready, furniture, palette]);
  useEffect(() => {
    if (!ready) return;
    dio.current.setContents(contents);
    dio.current.show();
  }, [ready, contents]);
  useEffect(() => {
    if (ready) dio.current.setLamps(lamps);
  }, [ready, lamps]);
  // The free part of the screen: above the dock, or beside / above an open sheet.
  useLayoutEffect(() => {
    if (!ready) return undefined;
    const tell = () =>
      dio.current?.setView(
        view,
        latest.current.insets(window.innerWidth >= 800, window.innerWidth),
      );
    tell();
    const watch = new ResizeObserver(tell);
    for (const box of boxes) if (box.current) watch.observe(box.current);
    return () => watch.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `boxes` are refs; `layout` says when they change
  }, [ready, view, layout]);

  return { dio, ready, flat, objects };
};

export default useDiorama;
