import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      setIsOnline(state.isConnected !== false && state.isInternetReachable !== false);
      setChecked(true);
    });
    NetInfo.fetch().then((state) => {
      setIsOnline(state.isConnected !== false && state.isInternetReachable !== false);
      setChecked(true);
    });
    return unsub;
  }, []);

  return { isOnline, checked };
}
