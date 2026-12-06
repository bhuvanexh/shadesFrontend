import { createContext, useContext } from 'react';

// What panels about people (the stats panel, Phase 37) need from the map shell: everyone on the
// globe (already loaded for the dots, with match scores where known), a way to ask for match
// scores, and opening a person's preview on the globe.
export const PeopleContext = createContext(null);

export const usePeopleShell = () => {
  const value = useContext(PeopleContext);
  if (!value) throw new Error('usePeopleShell must be used inside the map shell');
  return value;
};
