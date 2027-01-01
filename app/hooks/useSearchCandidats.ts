// hooks/useSearchCandidats.ts
import { useState, useEffect, useRef } from 'react';
import { CandidatRecherche } from '@/types';

export type SearchError = 'rate_limit' | 'timeout' | 'server_error' | null;

export function useSearchCandidats(query: string, minLength = 2, debounceMs = 400) {
  const [suggestions, setSuggestions] = useState<CandidatRecherche[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<SearchError>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (query.trim().length < minLength) {
      setSuggestions([]);
      setSearchError(null);
      return;
    }

    const timer = setTimeout(async () => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setLoading(true);
      setSearchError(null);
      try {
        const response = await fetch(
          `/api/recherche?q=${encodeURIComponent(query.trim())}`,
          { signal: controller.signal }
        );

        const data = await response.json();

        if (response.status === 429 || data.error === 'rate_limit') {
          setSearchError('rate_limit');
          setSuggestions([]);
          return;
        }

        if (response.status === 504 || data.error === 'timeout') {
          setSearchError('timeout');
          setSuggestions([]);
          return;
        }

        if (!response.ok) {
          setSearchError('server_error');
          setSuggestions([]);
          return;
        }

        setSuggestions(data.candidats ?? []);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return;
        console.error('Erreur recherche:', err);
        setSearchError('server_error');
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, debounceMs);

    return () => {
      clearTimeout(timer);
      abortControllerRef.current?.abort();
    };
  }, [query, minLength, debounceMs]);

  return { suggestions, loading, searchError };
}