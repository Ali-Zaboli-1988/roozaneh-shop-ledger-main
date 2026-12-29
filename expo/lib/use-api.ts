import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

interface ApiState<T> {
  data: T | undefined;
  failed: boolean;
  loading: boolean;
}

/**
 * Loads a screen's data when the screen comes into view and whenever `key` changes, keeping the last
 * result on screen while the next one loads.
 */
export function useApi<T>(load: () => Promise<T>, key = "") {
  const [state, setState] = useState<ApiState<T>>({ data: undefined, failed: false, loading: true });
  const loader = useRef(load);
  const run = useRef(0);
  useEffect(() => {
    loader.current = load;
  });

  const reload = useCallback(async () => {
    const id = ++run.current;
    try {
      const data = await loader.current();
      if (id === run.current) setState({ data, failed: false, loading: false });
    } catch {
      if (id === run.current) setState((prev) => ({ data: prev.data, failed: true, loading: false }));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void key;
      void reload();
    }, [reload, key]),
  );

  const setData = useCallback((data: T) => setState({ data, failed: false, loading: false }), []);
  return { ...state, reload, setData };
}
