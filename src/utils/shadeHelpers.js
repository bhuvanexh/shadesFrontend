import { shadeRegistry } from '../shades/registry';
import { SHADE_IDS } from './constants';

export const getShade = (shadeId) => shadeRegistry[shadeId] || null;

export const isUnlocked = (shadeId, unlockedShades) =>
  Array.isArray(unlockedShades) && unlockedShades.includes(shadeId);

export const firstUnlockedShade = (unlockedShades) =>
  SHADE_IDS.find((id) => isUnlocked(id, unlockedShades)) || null;

export const supportsAiMatch = (shadeId) => !!getShade(shadeId)?.aiMatchEnabled;

export const supportsExternalLink = (shadeId) => !!getShade(shadeId)?.hasExternalLink;
