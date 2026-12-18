import { useEffect, useRef, useState, type MouseEvent } from "react";
import Avatar from "./Avatar";
export default function Student({
  mode,
  score,
}: {
  mode: string;
  score: number | null;
}) {
  const [hit, setHit] = useState<{ x: number; y: number; number: number }>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const recoil = useRef<Animation | null>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  function tap(e: MouseEvent<HTMLButtonElement>) {
    const button = e.currentTarget,
      box = button.getBoundingClientRect();
    const x = e.detail ? e.clientX - box.left : box.width * 0.62;
    const y = e.detail ? e.clientY - box.top : box.height * 0.35;
    setHit((old) => ({ x, y, number: (old?.number ?? 0) + 1 }));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setHit(undefined), 440);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dir = x < box.width / 2 ? 1 : -1;
    recoil.current?.cancel();
    recoil.current = button
      .querySelector(".avatar")!
      .animate(
        [
          { transform: "none" },
          {
            transform: `translate(${dir * 8}px,10px) rotate(${dir * 12}deg) scale(1.09,.86)`,
          },
          { transform: `translateY(-5px) rotate(${dir * -6}deg)` },
          { transform: "none" },
        ],
        { duration: 420, easing: "ease-out" },
      );
  }
  return (
    <button
      className="student"
      type="button"
      onClick={tap}
      aria-label="Boop Minion"
    >
      <Avatar mode={mode} score={score} squint={!!hit} />
      {hit && (
        <svg
          key={hit.number}
          className="impact"
          style={{ left: hit.x, top: hit.y }}
          aria-hidden
          viewBox="-58 -58 116 116"
          stroke="#261d39"
          strokeLinejoin="round"
          strokeWidth={3}
        >
          <path
            fill="#ff7945"
            d="M-46-11 -22-20 -26-46 -5-27 14-50 17-22 48-30 30-7 52 4 25 13 34 39 7 24 -7 49 -14 22 -42 32 -27 9 -52 1 -28-4Z"
          />
          <path
            fill="#ffe649"
            d="M-31-13 -10-9 -10-27 4-13 22-26 16-6 34 5 10 8 10 27 -3 13 -25 24 -17 5Z"
          />
          <path
            fill="white"
            stroke="none"
            d="M-9-8 0-5 7-14 8-2 17 4 4 5 0 15 -4 5 -16 2 -6 0Z"
          />
        </svg>
      )}
    </button>
  );
}
