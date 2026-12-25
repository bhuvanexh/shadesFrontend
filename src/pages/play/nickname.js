// The name you type to play a friend's quiz or vote on a plan, remembered on this phone so you type it
// once. It is only ever sent with that quiz answer or vote.
const KEY = 'shades_nickname';
export const NICKNAME_MAX = 20;

export const savedNickname = () => {
  try {
    return window.localStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
};
export const rememberNickname = (name) => {
  try {
    window.localStorage.setItem(KEY, name);
  } catch {
    /* private mode */
  }
};
