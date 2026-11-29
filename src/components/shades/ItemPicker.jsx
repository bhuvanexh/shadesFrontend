import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Check, CornerDownLeft, Flame, LoaderCircle, PencilLine } from 'lucide-react';
import { shadesApi } from '../../api/shades';
import { searchItunes } from '../../api/itunes';
import useDebounce from '../../hooks/useDebounce';
import {
  LIVE_BELOW,
  anyCover,
  buildOptions,
  defaultIndex,
  dropdownMaxHeight,
  isMusicKind,
  localIsCertain,
  minQueryLength,
  optionKey,
  scrollNeeded,
  strongCount,
} from '../../shades/pickerLogic';
import Cover from './Cover';
import './shades.css';

/**
 * Adding an item to a list (spec §5.2). It is a plain text box until you type, and then
 * suggestions only help:
 *   - nothing typed: nothing opens (ArrowDown on the empty box browses "Popular on Shades").
 *   - typing: our own index answers every keystroke (what Delhi picked, India's chart, the
 *     index); after a short pause Apple's India catalogue answers from this browser, unless our
 *     answer is already certain; MusicBrainz stands in only when Apple can't answer.
 *   - order: how well it answers the typed words, then how many people on Shades list it, then
 *     India's chart, then Apple's order. Once the order is final the best real answer is
 *     highlighted and is what Enter takes (Enter pressed earlier waits for it); with no real
 *     answer, Enter takes the typed text. The last row always offers the typed text.
 *   - the panel scrolls just enough for the whole dropdown to be on screen once it opens.
 * onPick(item) receives a catalogue item or { provider: 'text', title, kind, verified: false }.
 */

const DROPDOWN_MAX = 340;
const PICK_MS = 170; // length of the "picked" animation before the row closes
const ENTER_WAIT_MS = 3500; // Enter before results arrive waits this long at most

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/** The nearest ancestor that scrolls vertically (the panel body), or null for the page. */
const scrollParentOf = (el) => {
  for (let node = el?.parentElement; node && node !== document.body; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      return node;
    }
  }
  return null;
};

const SCROLL_MS = 180;

/** Scroll `el` (or the page) by `by` px over SCROLL_MS, easing out; returns a cancel function. */
const animateScrollBy = (el, by) => {
  const start = el ? el.scrollTop : window.scrollY;
  const t0 = performance.now();
  let frame = 0;
  const step = (now) => {
    const t = Math.min(1, (now - t0) / SCROLL_MS);
    const to = start + by * (1 - (1 - t) ** 3);
    if (el) el.scrollTop = to;
    else window.scrollTo({ top: to });
    if (t < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
};

const ItemPicker = ({ list, onPick, disabled }) => {
  const music = isMusicKind(list.kind);
  const minLength = minQueryLength(list.kind);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [browse, setBrowse] = useState(false); // ArrowDown on an empty box: show what's popular
  const [chosen, setChosen] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [maxHeight, setMaxHeight] = useState(DROPDOWN_MAX);
  const listboxId = useId();
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const pickTimer = useRef(null);
  const waitTimer = useRef(null);
  const cancelScroll = useRef(null);

  const typed = query.trim();
  const debounced = useDebounce(typed, music ? 160 : 250);
  const paused = useDebounce(typed, 400); // Apple is asked only after a pause in typing
  const searching = typed.length >= minLength;

  // ── data ───────────────────────────────────────────────────────────────────
  // 1. our own index, every keystroke (instant)
  const popular = useQuery({
    queryKey: ['catalog-popular', list.kind],
    queryFn: () => shadesApi.popular({ kind: list.kind }),
    enabled: open && !typed && browse,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  const local = useQuery({
    queryKey: ['catalog-search', music ? 'local' : 'all', list.kind, debounced.toLowerCase()],
    queryFn: () =>
      shadesApi.search({ kind: list.kind, q: debounced, source: music ? 'local' : undefined }),
    enabled: debounced.length >= minLength,
    staleTime: 10 * 60 * 1000,
    placeholderData: keepPreviousData, // no flash of "empty" between keystrokes
    retry: false,
  });
  const localHits = local.data || [];
  const localReady = local.isSuccess && !local.isPlaceholderData;
  const certain = music && localReady && localIsCertain(localHits, typed);

  // 2. Apple's India catalogue, from this browser, unless our answer is already certain
  const askApple = music && paused.length >= 3 && paused === debounced && localReady && !certain;
  const apple = useQuery({
    queryKey: ['catalog-itunes', list.kind, paused.toLowerCase()],
    queryFn: () => searchItunes(list.kind, paused),
    enabled: askApple,
    staleTime: Infinity,
    retry: false, // refused or failed: it rests for a minute and MusicBrainz stands in
  });
  const appleHits = askApple && apple.data ? apple.data : [];

  // 3. MusicBrainz through our server: only when Apple can't answer (refused, resting, failed, or
  //    found nothing) and our index has fewer than 3 real answers.
  const appleOut = askApple && (apple.isError || (apple.isSuccess && !appleHits.length));
  const liveWanted =
    music && appleOut && localReady && strongCount(localHits, debounced) < LIVE_BELOW;
  const live = useQuery({
    queryKey: ['catalog-search', 'live', list.kind, debounced.toLowerCase()],
    queryFn: () => shadesApi.search({ kind: list.kind, q: debounced, source: 'live' }),
    enabled: liveWanted,
    staleTime: 10 * 60 * 1000,
    retry: false, // a live failure is silent: the typed row is always there
  });

  const suggestions = searching ? localHits : browse ? popular.data || [] : [];
  const liveHits = searching && liveWanted && live.data ? live.data : [];
  const options = buildOptions({
    typed: searching ? typed : '',
    suggestions,
    external: searching ? appleHits : [],
    live: liveHits,
  });
  const covered = anyCover(options);
  const first = defaultIndex(options); // the row Enter takes at first: best real answer
  const topKey = options[first] ? optionKey(options[first]) : '';
  const latest = useRef({ options, first });
  latest.current = { options, first };

  // Settled = the order is final: the index answered for exactly this text and, unless its answer
  // was certain, Apple (and MusicBrainz, when it stands in) has answered too. Until then no row
  // looks chosen and Enter waits, so the most popular match, not merely the quickest, is taken.
  const fresh = debounced === typed && localReady && !local.isFetching;
  const externalDone =
    !music ||
    certain ||
    typed.length < 3 ||
    (paused === typed && !(askApple && apple.isFetching) && !(liveWanted && live.isFetching));
  const settled = !searching || (fresh && externalDone);

  // ── what to show ───────────────────────────────────────────────────────────
  const busy = local.error?.response?.data?.code === 'CATALOG_BUSY';
  const found = options.some((o) => !o.addAsText);
  const loadingFirst = searching && !found && !settled;
  const showList = open && !disabled && (options.length > 0 || loadingFirst);
  const header = !searching && browse && options.length > 0;
  const noMatches = searching && settled && !found;
  const lookingMore = searching && found && !settled;
  const fromApple = appleHits.length > 0;
  const topTitle = options[first] && !options[first].addAsText ? options[first].title : null;

  // ── choosing ───────────────────────────────────────────────────────────────
  const finish = useCallback(
    (option) => {
      onPick(
        option.addAsText
          ? { kind: list.kind, provider: 'text', title: typed, verified: false }
          : option,
      );
      setQuery('');
      setOpen(false);
      setBrowse(false);
      setChosen(null);
      setWaiting(false);
      inputRef.current?.focus();
    },
    [onPick, list.kind, typed],
  );

  const choose = useCallback(
    (option) => {
      if (!option || chosen) return;
      if (reducedMotion()) {
        finish(option);
        return;
      }
      setChosen(optionKey(option));
      pickTimer.current = window.setTimeout(() => finish(option), PICK_MS);
    },
    [chosen, finish],
  );

  // Enter before the results are in waits for them (so a quick typist gets the real item, not a
  // typed duplicate), but never for long.
  const enterWhenReady = useRef(false);
  useEffect(() => {
    if (enterWhenReady.current && settled && options.length) {
      enterWhenReady.current = false;
      window.clearTimeout(waitTimer.current);
      setWaiting(false);
      choose(options[first]);
    }
  }, [settled, options, first, choose]);
  useEffect(
    () => () => {
      window.clearTimeout(pickTimer.current);
      window.clearTimeout(waitTimer.current);
    },
    [],
  );

  useEffect(() => {
    // New text or a new best answer: the highlight goes to the row Enter would take.
    setActive(first);
  }, [debounced, searching, topKey, first]);
  useEffect(() => {
    // The person kept typing: a pending Enter was for text that no longer exists.
    enterWhenReady.current = false;
    window.clearTimeout(waitTimer.current);
    setWaiting(false);
  }, [typed]);

  // ── keep the whole dropdown on screen ──────────────────────────────────────
  const ensureVisible = useCallback(() => {
    const input = inputRef.current;
    if (!input) return;
    const scroller = scrollParentOf(rootRef.current);
    const vv = window.visualViewport;
    const viewportBottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
    const box = scroller?.getBoundingClientRect();
    const visibleTop = box ? Math.max(box.top, 0) : 0;
    const visibleBottom = Math.min(box ? box.bottom : viewportBottom, viewportBottom);
    const rect = input.getBoundingClientRect();
    const dropdownHeight = Math.min(DROPDOWN_MAX, listRef.current?.scrollHeight || DROPDOWN_MAX);
    const by = scrollNeeded({
      inputTop: rect.top,
      inputBottom: rect.bottom,
      visibleTop,
      visibleBottom,
      dropdownHeight,
    });
    cancelScroll.current?.(); // a newer measurement replaces any scroll still running
    if (by > 0) {
      if (reducedMotion()) {
        if (scroller) scroller.scrollTop += by;
        else window.scrollBy({ top: by });
      } else {
        cancelScroll.current = animateScrollBy(scroller, by);
      }
    }
    // The dropdown ends where the visible area does; if the area is tiny it scrolls inside.
    setMaxHeight(
      dropdownMaxHeight({ inputBottom: rect.bottom - by, visibleBottom, max: DROPDOWN_MAX }),
    );
  }, []);

  // Measured once the dropdown is on the page (not before: its height is part of the sum), again
  // when its rows change, and once more after the phone keyboard has finished appearing.
  useLayoutEffect(() => {
    if (!showList) return undefined;
    ensureVisible();
    const timer = window.setTimeout(ensureVisible, 320);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', ensureVisible);
    return () => {
      window.clearTimeout(timer);
      vv?.removeEventListener('resize', ensureVisible);
    };
  }, [showList, ensureVisible, options.length]);
  useEffect(() => () => cancelScroll.current?.(), []);

  // Keep the highlighted row in view when arrowing through a long list (keyboard only: hovering a
  // row must never move anything).
  const keyNav = useRef(false);
  useEffect(() => {
    if (!open || !keyNav.current) return;
    keyNav.current = false;
    document
      .getElementById(`${listboxId}-${active}`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
  }, [active, open, listboxId]);

  // ── keyboard ───────────────────────────────────────────────────────────────
  const onKeyDown = (e) => {
    if (e.nativeEvent.isComposing) return; // an IME is still choosing characters
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!typed) return;
      if (!settled || !options.length) {
        // Results still on their way: take the best one when they land.
        enterWhenReady.current = true;
        setWaiting(true);
        window.clearTimeout(waitTimer.current);
        waitTimer.current = window.setTimeout(() => {
          // Still not final after a few seconds: take the best row there is now.
          enterWhenReady.current = false;
          setWaiting(false);
          const now = latest.current;
          choose(now.options[now.first] || { addAsText: true, title: typed });
        }, ENTER_WAIT_MS);
        return;
      }
      choose(options[Math.min(active, options.length - 1)]);
      return;
    }
    if (e.key === 'ArrowDown' && !typed && !browse) {
      // The box is a plain input until you type. ArrowDown on an empty one browses what's popular.
      e.preventDefault();
      setBrowse(true);
      setOpen(true);
      return;
    }
    if (!options.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      keyNav.current = true;
      setOpen(true);
      setActive((i) => (i + 1) % options.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      keyNav.current = true;
      setActive((i) => (i - 1 + options.length) % options.length);
    } else if (e.key === 'Escape' && open) {
      e.stopPropagation(); // closes the suggestions, not the panel behind them
      setOpen(false);
    }
  };

  const row = (option, index) => {
    const key = optionKey(option);
    // While the answer is still being looked for, no row looks chosen.
    const isActive = index === active && settled;
    const picked = chosen === key;
    return (
      <li
        key={key}
        id={`${listboxId}-${index}`}
        role="option"
        aria-selected={isActive}
        className={`shade-option${isActive ? ' is-active' : ''}${picked ? ' is-picked' : ''}${
          option.addAsText ? ' shade-option--text' : ''
        }`}
        onMouseEnter={() => setActive(index)}
        onMouseDown={(e) => {
          e.preventDefault(); // keep the box focused
          choose(option);
        }}
      >
        {option.addAsText ? (
          <>
            <span className="shade-option-icon" aria-hidden="true">
              <PencilLine className="w-4 h-4" />
            </span>
            <span className="shade-item-text">
              <span className="shade-item-title block">Use “{option.title}” as typed</span>
              <span className="shade-item-sub block">
                {noMatches ? 'Not in the catalogue yet? ' : 'Can’t find it? '}Add it in your own
                words.
              </span>
            </span>
          </>
        ) : (
          <>
            {covered && <Cover url={option.thumbUrl} kind={option.kind} size={40} />}
            <span className="shade-item-text">
              <span className="shade-item-title block">{option.title}</span>
              {option.subtitle && <span className="shade-item-sub block">{option.subtitle}</span>}
            </span>
          </>
        )}
        {picked ? (
          <Check className="shade-option-mark" aria-hidden="true" />
        ) : (
          isActive && (
            <kbd className="shade-option-enter" aria-hidden="true">
              <CornerDownLeft className="w-3 h-3" /> Enter
            </kbd>
          )
        )}
      </li>
    );
  };

  const textIndex = options.findIndex((o) => o.addAsText);

  return (
    <div className="shade-picker" ref={rootRef}>
      <input
        ref={inputRef}
        className="input-soft w-full"
        type="text"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={showList && options.length ? `${listboxId}-${active}` : undefined}
        aria-label={`Add ${list.singular}`}
        placeholder={disabled ? `${list.label}: list is full (5)` : list.placeholder}
        value={query}
        disabled={disabled}
        maxLength={100}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        onChange={(e) => {
          setQuery(e.target.value);
          setBrowse(false);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() =>
          setTimeout(() => {
            setOpen(false);
            setBrowse(false);
          }, 150)
        }
        onKeyDown={onKeyDown}
      />
      {list.hint && !showList && <p className="text-xs text-slate-500 mt-1">{list.hint}</p>}

      {/* Spoken status for screen readers: what Enter will do. */}
      <p className="sr-only" aria-live="polite">
        {showList && searching && settled
          ? topTitle
            ? `${options.length - 1} suggestions. Enter adds ${topTitle}.`
            : 'No suggestions. Enter adds your text.'
          : ''}
      </p>

      {showList && (
        <ul
          ref={listRef}
          className="shade-options"
          id={listboxId}
          role="listbox"
          aria-label={`${list.label} suggestions`}
          style={{ maxHeight }}
        >
          {header && (
            <li role="presentation" className="shade-picker-heading">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" /> Popular on Shades
            </li>
          )}
          {loadingFirst && (
            <li role="presentation" className="shade-picker-status">
              <LoaderCircle className="shade-spin w-4 h-4" aria-hidden="true" /> Looking…
            </li>
          )}
          {waiting && (
            <li role="presentation" className="shade-picker-status">
              <LoaderCircle className="shade-spin w-4 h-4" aria-hidden="true" /> Finding the best
              match…
            </li>
          )}
          {busy && !music && (
            <li role="presentation" className="shade-picker-status">
              Search is busy right now. You can still use your own words below.
            </li>
          )}
          {noMatches && !busy && (
            <li role="presentation" className="shade-picker-status">
              No matches yet. Keep typing, or use your own words below.
            </li>
          )}
          {options.map((option, i) => (
            <FragmentRow
              key={optionKey(option)}
              before={
                // Live results are mixed in by relevance, so there is no "more" heading, only a
                // quiet line above the typed-text row while they are still coming.
                i === textIndex && lookingMore ? (
                  <li role="presentation" className="shade-picker-divider">
                    Checking for more
                    <LoaderCircle className="shade-spin w-3.5 h-3.5" aria-hidden="true" />
                  </li>
                ) : null
              }
            >
              {row(option, i)}
            </FragmentRow>
          ))}
          {fromApple && (
            <li role="presentation" className="shade-picker-credit">
              Includes results from Apple Music
            </li>
          )}
        </ul>
      )}
    </div>
  );
};

/** A row with an optional divider before it, without wrapping them in a non-<li> element. */
const FragmentRow = ({ before, children }) => (
  <>
    {before}
    {children}
  </>
);

export default ItemPicker;
