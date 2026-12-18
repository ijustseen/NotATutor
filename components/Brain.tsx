import { motion, useReducedMotion } from "framer-motion";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { Session, Question, Memory } from "../lib/session";
import { layout, routeLink } from "../lib/layout";

function lines(label: string) {
  const rows: string[] = [];
  for (const word of label.split(/\s+/)) {
    const last = rows.at(-1);
    if (last && last.length + word.length < 13)
      rows[rows.length - 1] += " " + word;
    else rows.push(word);
  }
  return rows
    .slice(0, 2)
    .map((text, i) =>
      text.length > 14 || (i === 1 && rows.length > 2)
        ? text.slice(0, 12) + "…"
        : text,
    );
}
function Brain({
  s,
  q,
  notes,
  focus,
  pick,
}: {
  s: Session;
  q?: Question;
  notes: Memory[];
  focus?: string;
  pick: (id: string) => void;
}) {
  const reduced = useReducedMotion();
  const [scale, zoom] = useState(1);
  const area = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [seed] = useState(() => Math.random() * Math.PI * 2);
  const shape = useMemo(
    () =>
      layout(
        notes.map((n) => n.id),
        s.edges,
        seed,
      ),
    [notes, s.edges, seed],
  );
  const total = notes.length;
  const target = q?.targetNodeId ?? focus;
  const latest = notes.at(-1)?.id;
  const large = total > 9;
  useEffect(() => {
    const el = area.current,
      canvas = svg.current,
      p = target && shape.map.get(target);
    if (!el || !canvas || !p) return;
    el.scrollTo({
      left: (canvas.clientWidth * p.x) / shape.width - el.clientWidth / 2,
      top: (canvas.clientHeight * p.y) / shape.height - el.clientHeight / 2,
      behavior: reduced ? "instant" : "smooth",
    });
  }, [target, shape, scale, reduced]);
  const size = large
    ? { width: shape.width * scale, height: shape.height * scale }
    : { width: scale * 100 + "%", height: scale * 100 + "%" };
  const duration = reduced ? 0 : 0.45;
  return (
    <section className="card memory">
      <div className="map-head">
        <h3>Minion’s memory</h3>
        <span aria-live="polite">
          {total} {total === 1 ? "idea" : "ideas"} · {s.edges.length}{" "}
          {s.edges.length === 1 ? "link" : "links"}
        </span>
        {total >= 5 && (
          <div className="map-bar">
            <button
              aria-label="Zoom out"
              disabled={scale <= (large ? 0.25 : 1)}
              onClick={() => zoom(scale - 0.25)}
            >
              −
            </button>
            <button aria-label="Reset zoom" onClick={() => zoom(1)}>
              1×
            </button>
            <button
              aria-label="Zoom in"
              disabled={scale >= 2}
              onClick={() => zoom(scale + 0.25)}
            >
              +
            </button>
          </div>
        )}
      </div>
      <div className="map-scroll" ref={area}>
        {!total ? (
          <div className="empty-map">
            <svg
              viewBox="0 0 160 110"
              aria-hidden
              fill="#ff91a9"
              stroke="#181932"
              strokeWidth="4"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <path
                d="M80 20Q58 3 48 24Q23 24 24 48Q1 65 25 80Q28 98 50 96Q67 110 80 96Q95 110 111 96Q132 97 135 80Q159 63 136 48Q136 24 112 24Q102 3 80 20Z"
                stroke="#fff4e1"
                strokeWidth="9"
              />
              <path d="M80 20Q58 3 48 24Q23 24 24 48Q1 65 25 80Q28 98 50 96Q67 110 80 96Q95 110 111 96Q132 97 135 80Q159 63 136 48Q136 24 112 24Q102 3 80 20Z" />
              <path
                fill="none"
                d="M80 20V96M48 24Q44 43 61 39M24 48Q42 44 43 62M50 96Q43 73 60 73M112 24Q117 40 104 42M136 48Q118 44 116 62M111 96Q118 76 101 73"
              />
              <path fill="#ffdb49" d="M80 32H94L87 52H100L72 87L76 63H62Z" />
              <path
                stroke="#ffdb49"
                d="M10 15L20 26M150 15L140 26M2 36L12 39M158 36L148 39"
              />
            </svg>
            <p>
              {s.phase === "TEACHING" && s.visited.length < s.nodes.length
                ? "Teach Minion an idea to see it here."
                : "No ideas were taught."}
            </p>
          </div>
        ) : (
          <svg
            ref={svg}
            viewBox={`0 0 ${shape.width} ${shape.height}`}
            aria-label="Minion’s memory graph"
            className="network"
            style={size}
          >
            {s.edges.map((e) => {
              const a = shape.map.get(e.from),
                b = shape.map.get(e.to);
              if (!a || !b) return null;
              const active = e.from === target || e.to === target;
              const path = routeLink(a, b, shape.map.values());
              return (
                <g key={e.id} data-link={e.id}>
                  <title>{e.label}</title>
                  <motion.path
                    initial={{ pathLength: 0, d: path }}
                    animate={{ pathLength: 1, d: path }}
                    transition={{
                      duration,
                      pathLength: { delay: duration * 0.45, duration },
                    }}
                    stroke={active ? "#ffda5a" : "#75deff"}
                    strokeLinecap="round"
                    strokeWidth={active ? 4 : 3}
                    fill="none"
                  />
                </g>
              );
            })}
            {notes.map(({ id, note, label, parentId }, i) => {
              const p = shape.map.get(id)!;
              const grade = s.nodes.find(
                (n) => n.id === (parentId ?? id),
              )?.status;
              const active = id === target || (q && parentId === target);
              return (
                <motion.g
                  key={id}
                  role={q ? "img" : "button"}
                  aria-label={label}
                  tabIndex={q ? undefined : 0}
                  onClick={() => !q && pick(id)}
                  onKeyDown={(e) => {
                    if (!q && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      pick(id);
                    }
                  }}
                  data-node={id}
                  data-grade={grade}
                  initial={{ x: p.x, y: p.y, scale: 0 }}
                  animate={{ x: p.x, y: p.y, scale: 1 }}
                  style={{ originX: "0px", originY: "0px" }}
                  transition={{ duration }}
                >
                  <title>
                    {label} — {note}
                  </title>
                  {active && (
                    <circle
                      r="33"
                      fill="#222641"
                      stroke="#ffda5a"
                      strokeWidth="3"
                      className={q ? "pulse" : ""}
                    />
                  )}
                  {id === latest && !reduced && !q && (
                    <motion.circle
                      fill="none"
                      stroke="#bcefff"
                      strokeWidth={2}
                      initial={{ r: 24, opacity: 0.8 }}
                      animate={{ r: 51, opacity: 0 }}
                      transition={{ duration: 0.78 }}
                    />
                  )}
                  <circle
                    r="25"
                    fill={
                      grade
                        ? `var(--${grade})`
                        : parentId
                          ? "#c9acff"
                          : "#75deff"
                    }
                    stroke="white"
                    strokeWidth="2.5"
                  />
                  <text
                    y="7"
                    textAnchor="middle"
                    fill="#191d35"
                    fontFamily="Lilita One"
                    fontSize="22"
                  >
                    {i + 1}
                  </text>
                  <text className="map-label">
                    {lines(label).map((t, j) => (
                      <tspan key={j} x="0" y={50 + j * 19}>
                        {t}
                      </tspan>
                    ))}
                  </text>
                </motion.g>
              );
            })}
          </svg>
        )}
      </div>
      {s.phase !== "TEACHING" && total > 0 && (
        <div className="legend">
          {["partial", "solid", "wrong"].map((k) => (
            <span key={k}>
              <i style={{ background: "var(--" + k + ")" }} />
              {k}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
export default memo(Brain);
