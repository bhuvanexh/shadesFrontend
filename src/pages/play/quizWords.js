// Words for the friend quiz (Phase 55, spec §11.5). Pure.

export const verdictFor = (score, total) => {
  const part = total ? score / total : 0;
  if (part === 1) return 'Same person, two phones';
  if (part >= 0.75) return 'You actually listen';
  if (part >= 0.5) return 'Not bad. Hang out more';
  if (part >= 0.25) return 'Have you two met?';
  return 'Go introduce yourself';
};

export const inviteText = (total, url) =>
  `How well do you know me? ${total} questions, no sign-up. Let’s see your score.\n${url}`;

export const scoreText = ({ username, score, total, url }) =>
  `I got ${score}/${total} on “How well do you know @${username}?” Beat me:\n${url}`;
