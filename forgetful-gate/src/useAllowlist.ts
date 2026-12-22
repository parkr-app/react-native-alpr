import * as SecureStore from 'expo-secure-store';
import { useCallback, useMemo, useState } from 'react';
import { normalizePlate } from './gate';

const KEY = 'allowed-plates';

function load(): string[] {
  const stored = SecureStore.getItem(KEY);
  return stored ? JSON.parse(stored) : [];
}

export function useAllowlist() {
  const [plates, setPlates] = useState(load);

  const save = useCallback((next: string[]) => {
    SecureStore.setItem(KEY, JSON.stringify(next));
    setPlates(next);
  }, []);

  const add = (input: string) => {
    const plate = normalizePlate(input);
    if (plate && !plates.includes(plate)) save([...plates, plate]);
  };

  const remove = (plate: string) => save(plates.filter((p) => p !== plate));

  return { plates, allowed: useMemo(() => new Set(plates), [plates]), add, remove };
}
