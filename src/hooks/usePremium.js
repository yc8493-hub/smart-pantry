import { useCallback, useEffect, useState } from 'react';
import { UserRepository } from '../data/repositories/userRepository';

export function usePremium() {
  const [premium, setPremium] = useState(null);

  const refresh = useCallback(async () => {
    const data = await UserRepository.getPremium();
    setPremium(data);
    return data;
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const subscribe = useCallback(async () => {
    const data = await UserRepository.setSubscribed(true);
    setPremium(data);
    return data;
  }, []);

  return { premium, refresh, subscribe };
}
