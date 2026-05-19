import { useEffect, useState } from 'react';

const readSize = () => {
  if (typeof window === 'undefined') return { width: 0, height: 0 };
  return { width: window.innerWidth, height: window.innerHeight };
};

export const useWindowSize = () => {
  const [size, setSize] = useState(readSize);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onResize = () => setSize(readSize());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return size;
};

export default useWindowSize;
