import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import { useVirtualizer } from '@tanstack/react-virtual';
import toast from 'react-hot-toast';
import { MoreHorizontal, SendHorizontal } from 'lucide-react';
import Avatar from '../../components/data-display/Avatar';
import Loader from '../../components/feedback/Loader';
import MessageMenu from './MessageMenu';
import { chatDayLabel, startsNewDay } from '../../events/chatDays';
import { onSocket } from '../../realtime/socket';
import {
  addMessage,
  baseApi,
  markSeen,
  removeMessage,
  useBaseMessages,
  useBaseState,
  usePostMessage,
} from '../../api/base';
import VOICE from '../../theme/voice';

const MAX = 500;
const RULES_URL = 'https://tvtropes.org/pmwiki/pmwiki.php/Main/RulesOfTheInternet';

// Where you were reading when you opened a profile from the chat (Phase 10, owner). Closing the
// profile comes back to /b/ and restores it once; after 15 minutes it's stale.
let returnView = null;
const RETURN_MS = 15 * 60_000;
const freshReturnView = () =>
  returnView && Date.now() - returnView.at < RETURN_MS ? returnView : null;
const time = (iso) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));

const MessageRow = ({ m, me, isAdmin, onOpenUser }) => {
  const [menu, setMenu] = useState(false);
  const moreRef = useRef(null);
  const closeMenu = useCallback(() => setMenu(false), []);
  const qc = useQueryClient();
  const own = me && m.user?._id === me._id;
  const act = async (fn, done) => {
    setMenu(false);
    try {
      await fn();
      if (done) toast.success(done);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'That didn’t work. Try again.');
    }
  };
  return (
    <div className={own ? 'base-msg base-msg--own' : 'base-msg'}>
      <Avatar avatarId={m.user?.avatarId} username={m.user?.username} size="sm" />
      <div className="base-msg-body">
        <div className="base-msg-head">
          <button type="button" className="base-msg-user" onClick={() => onOpenUser(m.user)}>
            @{m.user?.username}
          </button>
          <span className="base-msg-time">{time(m.createdAt)}</span>
          {isAdmin && m.reports > 0 && (
            <span className="base-msg-reports">{m.reports} reports</span>
          )}
          {me && (!own || isAdmin) && (
            <button
              ref={moreRef}
              type="button"
              className="base-msg-more"
              aria-label="Message actions"
              aria-haspopup="menu"
              aria-expanded={menu}
              onClick={() => setMenu((v) => !v)}
            >
              <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {/* Plain text: links are not turned into links (spec §12). */}
        <p className="base-msg-text">{m.text}</p>
        {menu && (
          <MessageMenu anchor={moreRef.current} onClose={closeMenu}>
            {!own && (
              <button
                type="button"
                role="menuitem"
                onClick={() => act(() => baseApi.report(m._id, ''), 'Reported. Thanks.')}
              >
                Report
              </button>
            )}
            {isAdmin && (
              <>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() =>
                    act(async () => {
                      await baseApi.remove(m._id);
                      removeMessage(qc, m._id);
                    }, 'Deleted')
                  }
                >
                  Delete
                </button>
                {!own && (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() =>
                        act(
                          () => baseApi.mute(m.user._id, '24h'),
                          `@${m.user.username} muted for 24 h`,
                        )
                      }
                    >
                      Mute 24 h
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() =>
                        act(
                          () => baseApi.mute(m.user._id, 'permanent'),
                          `@${m.user.username} muted`,
                        )
                      }
                    >
                      Mute permanently
                    </button>
                  </>
                )}
              </>
            )}
          </MessageMenu>
        )}
      </div>
    </div>
  );
};

/**
 * /b/ (Base, spec §12): one public room over the map. Visitors read (refreshed every 15 s) and are
 * invited to join; guests and Google users post and get messages live over the socket.
 */
const Base = () => {
  const me = useSelector((s) => s.auth.user);
  const isAdmin = me?.role === 'admin';
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const messages = useBaseMessages({ live: Boolean(me) });
  const state = useBaseState();
  const send = usePostMessage();
  const [text, setText] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const scrollRef = useRef(null);
  const olderRef = useRef(null); // { height } while older messages load at the top
  const restoreRef = useRef(freshReturnView()); // back from a profile: { id, offset } to restore
  const stickRef = useRef(!restoreRef.current?.id); // keep the newest message in view
  useEffect(() => {
    returnView = null; // used once
  }, []);

  // Oldest first for reading top to bottom.
  const list = useMemo(
    () => (messages.data?.pages.flatMap((p) => p.items) || []).slice().reverse(),
    [messages.data],
  );
  const virtualizer = useVirtualizer({
    count: list.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 64,
    overscan: 8,
    // Rows keyed by message, so measured heights survive older pages loading and a profile visit.
    getItemKey: (index) => list[index]?._id ?? index,
    // Back from a profile: the heights measured before, so the old position maps back exactly.
    initialMeasurementsCache: restoreRef.current?.sizes,
  });

  // Live updates while the panel is open (signed in).
  useEffect(() => {
    if (!me) return undefined;
    let current = null;
    const join = () => current?.emit('base:join');
    const onMessage = (m) => addMessage(qc, m);
    const onDeleted = ({ _id }) => removeMessage(qc, _id);
    const onSettings = (settings) =>
      qc.setQueryData(['base', 'state'], (old) => (old ? { ...old, settings } : old));
    const onMuted = (mute) =>
      qc.setQueryData(['base', 'state'], (old) => (old ? { ...old, mute } : old));
    const unsubscribe = onSocket((s) => {
      current = s;
      join();
      s.on('connect', join);
      s.on('base:message', onMessage);
      s.on('base:deleted', onDeleted);
      s.on('base:settings', onSettings);
      s.on('base:muted', onMuted);
    });
    return () => {
      unsubscribe();
      current?.emit('base:leave');
      current?.off('connect', join);
      current?.off('base:message', onMessage);
      current?.off('base:deleted', onDeleted);
      current?.off('base:settings', onSettings);
      current?.off('base:muted', onMuted);
    };
  }, [me, qc]);

  // Seen up to the newest message (for the unread dot).
  useEffect(() => {
    if (list.length) markSeen(list[list.length - 1].createdAt);
    else markSeen();
  }, [list]);

  // Stay at the bottom for new messages; keep the reading position when older ones load.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || !list.length) return;
    const restore = restoreRef.current;
    if (restore?.id) {
      restoreRef.current = null;
      const index = list.findIndex((m) => m._id === restore.id);
      if (index >= 0) {
        // Heights are the ones measured before, so this is the line you were reading.
        const land = () => {
          const [start] = virtualizer.getOffsetForIndex(index, 'start') || [];
          if (start !== undefined) el.scrollTop = start + restore.offset;
        };
        land();
        requestAnimationFrame(land);
        return;
      }
      stickRef.current = true; // that message is gone: start at the newest
    }
    if (olderRef.current) {
      el.scrollTop += virtualizer.getTotalSize() - olderRef.current.height;
      olderRef.current = null;
    } else if (stickRef.current) {
      virtualizer.scrollToIndex(list.length - 1, { align: 'end' });
    }
  }, [list.length, virtualizer]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (el.scrollTop < 60 && messages.hasNextPage && !messages.isFetchingNextPage) {
      olderRef.current = { height: virtualizer.getTotalSize() };
      messages.fetchNextPage();
    }
  };

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  const submit = async () => {
    const body = text.trim();
    if (!body || cooldown > 0 || send.isPending) return;
    try {
      await send.mutateAsync(body);
      setText('');
      stickRef.current = true;
    } catch (err) {
      const data = err?.response?.data;
      if (data?.code === 'RATE_LIMITED') setCooldown(data.details?.retryAfter || 3);
      else if (data?.code === 'MUTED') qc.invalidateQueries({ queryKey: ['base', 'state'] });
      if (data?.code !== 'RATE_LIMITED') toast.error(data?.message || 'Couldn’t send. Try again.');
    }
  };

  // Open a profile over the map; closing it comes back here (MapShell reads state.backTo).
  const openUser = (u) => {
    if (!u) return;
    const el = scrollRef.current;
    const top = el && virtualizer.getVirtualItems().find((item) => item.end > el.scrollTop);
    returnView =
      stickRef.current || !top
        ? { at: Date.now() }
        : {
            id: list[top.index]._id,
            offset: el.scrollTop - top.start,
            sizes: virtualizer.measurementsCache,
            at: Date.now(),
          };
    navigate(
      { pathname: `/u/${u.username}`, search: location.search },
      { state: { backTo: 'base' } },
    );
  };

  const settings = state.data?.settings;
  const mute = state.data?.mute;
  const count = [...text].length;

  return (
    <div className="panel-page base-panel">
      <header className="base-head">
        <div>
          <p className="ph-kicker">
            <span className="ph-kana">{VOICE.base.kana}</span>
            <span>{VOICE.base.kicker}</span>
          </p>
          <h1 className="base-title">
            /b/ <span className="base-tagline">GC no one asked for</span>
          </h1>
          <p className="base-rules">
            try to follow the{' '}
            <a href={RULES_URL} target="_blank" rel="noopener noreferrer">
              rules of internet
            </a>
          </p>
        </div>
        {settings?.slowMode && <span className="base-slow">Slow mode · 30 s</span>}
        {isAdmin && (
          <label className="base-admin-toggle">
            <input
              type="checkbox"
              checked={Boolean(settings?.slowMode)}
              onChange={(e) => {
                // Optimistic: the switch moves at once and rolls back if the server refuses.
                const next = e.target.checked;
                const setSlow = (slowMode) =>
                  qc.setQueryData(['base', 'state'], (old) => ({
                    ...old,
                    settings: { ...old?.settings, slowMode },
                  }));
                setSlow(next);
                baseApi
                  .settings(next)
                  .then((s) =>
                    qc.setQueryData(['base', 'state'], (old) => ({ ...old, settings: s })),
                  )
                  .catch(() => {
                    setSlow(!next);
                    toast.error('Couldn’t change slow mode');
                  });
              }}
            />
            Slow mode
          </label>
        )}
      </header>

      <div
        ref={scrollRef}
        className="base-list"
        onScroll={onScroll}
        role="log"
        aria-live="polite"
        aria-label="/b/ messages"
      >
        {messages.isLoading && <Loader />}
        {messages.isFetchingNextPage && <p className="base-more">Loading earlier messages…</p>}
        {!messages.isLoading && !list.length && <p className="base-empty">{VOICE.empty.chat}</p>}
        <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
          {virtualizer.getVirtualItems().map((row) => (
            <div
              key={list[row.index]._id}
              data-index={row.index}
              ref={virtualizer.measureElement}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                transform: `translateY(${row.start}px)`,
              }}
            >
              {startsNewDay(list, row.index) && (
                <div className="chat-day" role="separator">
                  <span>{chatDayLabel(list[row.index].createdAt)}</span>
                </div>
              )}
              <MessageRow m={list[row.index]} me={me} isAdmin={isAdmin} onOpenUser={openUser} />
            </div>
          ))}
        </div>
      </div>

      {!me ? (
        <div className="base-join">
          <p>Join as a guest or sign in to post.</p>
          <Link className="person-preview-cta" to={`/login?next=${encodeURIComponent('/base')}`}>
            Join /b/
          </Link>
        </div>
      ) : mute?.muted ? (
        <p className="base-muted" role="status">
          {mute.permanent
            ? 'You’re muted in /b/.'
            : `You’re muted in /b/ until ${new Date(mute.until).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}.`}
        </p>
      ) : (
        <form
          className="base-composer"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="base-box">
            <textarea
              value={text}
              rows={2}
              maxLength={MAX}
              aria-label="Message"
              placeholder="idk... maybe try saying hi"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
            />
            {/* Inside the box: count (and any wait) bottom-left, send bottom-right. */}
            <div className="base-box-foot">
              <span className={count > MAX - 50 ? 'base-count base-count--near' : 'base-count'}>
                {count}/{MAX}
              </span>
              {cooldown > 0 && (
                <span className="base-cooldown" role="status">
                  {settings?.slowMode ? 'Slow mode: ' : ''}wait {cooldown}s
                </span>
              )}
            </div>
            <button
              type="submit"
              className="base-send"
              aria-label="Send"
              title="Send"
              disabled={!text.trim() || cooldown > 0 || send.isPending}
            >
              <SendHorizontal size={16} aria-hidden="true" />
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default Base;
