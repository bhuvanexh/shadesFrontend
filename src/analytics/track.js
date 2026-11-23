// Analytics hooks (Phase 6). No-ops until Phase 9 wires a provider. Event names are the contract:
// test_created, test_opened, test_completed, card_shared. Never pass personal data in props.
export const EVENTS = Object.freeze({
  TEST_CREATED: 'test_created',
  TEST_OPENED: 'test_opened',
  TEST_COMPLETED: 'test_completed',
  CARD_SHARED: 'card_shared',
});

export const track = (event, props = {}) => {
  if (import.meta.env.DEV) console.debug('[track]', event, props);
};

export default track;
