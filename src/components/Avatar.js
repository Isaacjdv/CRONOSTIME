import React, { useMemo, useState, useCallback } from "react";

function normalizeGoogleAvatar(src, size = 128) {
  if (!src) return "";
  try {
    let url = src;
    if (url.startsWith("//")) url = "https:" + url;
    const [base] = url.split("?");
    if (/=s\d+-c$/.test(base)) return base.replace(/=s\d+-c$/, `=s${size}-c`);
    return `${base}=s${size}-c`;
  } catch {
    return src;
  }
}

export default function Avatar({ src, name = "Usuario", size = 64, className = "" }) {
  const MAX_RETRIES = 5;
  const [retry, setRetry] = useState(0);
  const [stable, setStable] = useState(false);
  const [current, setCurrent] = useState(() => normalizeGoogleAvatar(src, 128));

  const fallback = useMemo(() => {
    const initials =
      (name || "U")
        .trim()
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase())
        .join("") || "U";
    const svg = `
      <svg xmlns='http://www.w3.org/2000/svg' width='128' height='128'>
        <defs>
          <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
            <stop offset='0%' stop-color='#2563eb'/>
            <stop offset='100%' stop-color='#1d4ed8'/>
          </linearGradient>
        </defs>
        <rect width='100%' height='100%' rx='16' ry='16' fill='url(#g)'/>
        <text x='50%' y='55%' text-anchor='middle' dominant-baseline='middle'
              font-family='Inter,Segoe UI,Roboto,Arial' font-weight='700' font-size='48' fill='white'>
          ${initials}
        </text>
      </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }, [name]);

  const onLoad = useCallback(() => setStable(true), []);
  const onError = useCallback(() => {
    if (stable) return;
    if (retry < MAX_RETRIES) {
      const delay = 300 * Math.pow(1.6, retry);
      setTimeout(() => {
        const base = normalizeGoogleAvatar(src, 128);
        const sep = base.includes("?") ? "&" : "?";
        setCurrent(`${base}${sep}v=${Date.now()}`);
        setRetry((r) => r + 1);
      }, delay);
    } else {
      setCurrent(fallback);
      setStable(true);
    }
  }, [retry, stable, src, fallback]);

  return (
    <img
      src={current || fallback}
      alt={`Foto de ${name}`}
      className={className}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={onLoad}
      onError={onError}
    />
  );
}
