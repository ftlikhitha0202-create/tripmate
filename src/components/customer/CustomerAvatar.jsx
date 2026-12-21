import { useState } from 'react';

export default function CustomerAvatar({ src, name = '', size = 40, border = '2px solid rgba(255,255,255,0.6)', fontSize }) {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = (name || 'T')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'T';

  const showImage = Boolean(src) && !imgFailed;

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        overflow: 'hidden',
        flexShrink: 0,
        border,
        background: 'linear-gradient(135deg, #2c5b3e 0%, #163020 100%)',
        color: '#f5efe3',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-serif)',
        fontWeight: 700,
        fontSize: fontSize || Math.max(12, Math.round(size * 0.38))
      }}
      aria-label={name || 'Customer avatar'}
    >
      {showImage ? (
        <img
          src={src}
          alt={name || 'Customer'}
          onError={() => setImgFailed(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        initials
      )}
    </div>
  );
}
