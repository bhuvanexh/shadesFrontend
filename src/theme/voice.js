// The app's voice (Phase 38): every panel's header and a few empty states, in the intro's
// lowercase, slightly cheeky tone. Titles only; buttons, form labels and error messages stay in
// plain sentence case so actions are never unclear. Edit freely: nothing else holds this copy.
//
// Each header: kana (the katakana tag, in the panel's accent), kicker (mono, uppercase on screen),
// title, and accent (one word of the title shown in neon; '' for none).

export const VOICE = {
  me: { kana: 'ドット', kicker: 'your dot', shades: 'your shades' },
  settings: { kana: 'セッティング', kicker: 'settings', title: 'tune your dot', accent: 'tune' },
  profile: { kana: 'プロフィール', kicker: 'profile' },
  preview: { kana: 'ドット', kicker: 'on the globe' },
  area: { kana: 'エリア', kicker: 'area' },
  list: { kana: 'ピープル', kicker: 'people' },
  explore: {
    kana: 'エクスプロア',
    kicker: 'explore',
    title: 'there’s more down here',
    accent: 'more',
  },
  weekend: {
    kana: 'ウィークエンド',
    kicker: 'plans',
    title: 'fix my weekend',
    accent: 'weekend',
  },
  base: { kana: 'チャット', kicker: 'the one public room' },
  notifications: { kana: 'ピン', kicker: 'notifications', title: 'pings', accent: 'pings' },
  connections: {
    kana: 'コネクト',
    kicker: 'connections',
    title: 'your people',
    accent: 'people',
  },
  saved: {
    kana: 'セーブ',
    kicker: 'saved',
    title: 'plans you’re eyeing',
    accent: 'eyeing',
  },
  catalogue: { kana: 'イベント', kicker: 'plans', title: 'catalogue', accent: '' },
  event: { kana: 'イベント', kicker: 'plan' },
  group: { kana: 'グループ', kicker: 'organising group' },
  submit: {
    kana: 'イベント',
    kicker: 'add a plan',
    title: 'put a plan on the map',
    accent: 'map',
  },
  shade: { kana: 'シェード' },
  interlinked: { kana: 'インターリンク', kicker: 'interlinked test' },
  empty: {
    going: 'no one’s in yet. be the first',
    chat: 'dead chat. fix that',
    pings: 'nothing yet. go bump someone',
    saved: 'nothing saved yet',
  },
};

/** The clock's line (Phase 38): the time of day in Delhi, not the lighting (NOTICED N132). */
export const moodFor = (hour) => {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'after dark';
};

export default VOICE;
