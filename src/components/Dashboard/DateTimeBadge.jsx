import React, { useEffect, useState } from "react";

export default function DateTimeBadge(){
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(()=> setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const day = now.toLocaleDateString([], { weekday: "long", day: "2-digit", month: "short" });
  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <span className="datetime-badge" aria-label="Fecha y hora actual">
      <span className="dot" aria-hidden="true"></span>
      <span>{day}</span>
      ·
      <span className="time">{time}</span>
    </span>
  );
}
