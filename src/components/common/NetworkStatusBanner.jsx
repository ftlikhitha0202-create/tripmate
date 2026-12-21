import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export default function NetworkStatusBanner() {
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (online) return null;

  return (
    <div
      role="status"
      style={{
        position: 'fixed',
        bottom: 18,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9998,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 9,
        padding: '10px 18px',
        borderRadius: 999,
        background: '#163020',
        color: '#f5efe3',
        fontSize: '0.85rem',
        fontWeight: 600,
        boxShadow: '0 10px 28px rgba(0,0,0,0.22)',
        border: '1px solid rgba(245,239,227,0.25)'
      }}
    >
      <WifiOff size={16} />
      <span>You are offline — check your internet connection to sync with TripMate.</span>
    </div>
  );
}
