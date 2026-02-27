import { useState, useEffect, useCallback } from 'react';

interface UseApiOptions<T> {
  onSuccess?: (data: T) => void;
  onError?: (error: string) => void;
}

export function useApi<T>(
  apiCall: () => Promise<{ data?: T; error?: string }>,
  deps: any[] = [],
  options?: UseApiOptions<T>
) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    const response = await apiCall();
    
    if (response.error) {
      setError(response.error);
      options?.onError?.(response.error);
    } else if (response.data) {
      setData(response.data);
      options?.onSuccess?.(response.data);
    }
    
    setIsLoading(false);
  }, deps);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, isLoading, error, refetch: fetch };
}

export function useMutation<T, P = any>(
  apiCall: (params: P) => Promise<{ data?: T; error?: string }>,
  options?: UseApiOptions<T>
) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(async (params: P) => {
    setIsLoading(true);
    setError(null);
    
    const response = await apiCall(params);
    
    if (response.error) {
      setError(response.error);
      options?.onError?.(response.error);
      setIsLoading(false);
      return null;
    } else if (response.data) {
      setData(response.data);
      options?.onSuccess?.(response.data);
      setIsLoading(false);
      return response.data;
    }
    
    setIsLoading(false);
    return null;
  }, []);

  return { mutate, data, isLoading, error };
}
