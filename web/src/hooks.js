import { useEffect, useState } from 'react';
import { api } from './api.js';

export function useIsMobile(max = 760) {
  const q = `(max-width:${max}px)`;
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
}

// GET 한 번 불러오기 — 주소가 바뀌면 다시 불러옵니다.
export function useGet(path, { skip = false } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: !skip });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (skip || !path) return undefined;
    let dead = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    api(path)
      .then((data) => !dead && setState({ data, error: null, loading: false }))
      .catch((error) => !dead && setState({ data: null, error, loading: false }));
    return () => { dead = true; };
  }, [path, skip, tick]);
  return { ...state, reload: () => setTick((t) => t + 1) };
}

export const isMobileDevice = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

export function useTitle(t) {
  useEffect(() => {
    document.title = t ? `${t} · 에덴` : '에덴 · 영원한 쉼';
  }, [t]);
}
