import HomeReset from "../components/HomeReset";
import Avatar from "../components/Avatar";
import Link from "next/link";
const steps = [
  ["Explain", "Minion asks for help. Explain each idea in your own words."],
  [
    "Watch the brain",
    "Each explanation adds to the map. Minion may ask for an example.",
  ],
  [
    "Watch Minion’s exam",
    "The professor asks new questions. Minion can only use your explanations.",
  ],
];
function Sketch({ step }: { step: number }) {
  return (
    <svg
      viewBox="0 0 160 96"
      className="sketch"
      aria-hidden="true"
      fill="var(--card)"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {step === 0 ? (
        <g transform="rotate(-6 80 50)">
          <path
            fill="#65c5fb"
            d="M75 35h58q9 0 9 10v23q0 8-9 8h-5l4 14-21-14H75Z"
          />
          <path d="M23 11h75q11 0 11 11v31q0 10-11 10H60L37 79l3-16H23q-10 0-10-10V22q0-11 10-11Z" />
          <path d="M32 30h57M32 42h35M121 22l10-8m-13-1 2-8" />
        </g>
      ) : step === 1 ? (
        <g>
          <path
            d="M28 52L71 18l55 17-44 42-54-25 98-17M71 18l11 59"
            fill="none"
          />
          {[
            [28, 52],
            [71, 18],
            [126, 35],
            [82, 77],
          ].map(([x, y], i) => (
            <circle
              key={x}
              cx={x}
              cy={y}
              r={14}
              fill={["#73d8ff", "#ad98ff", "#73d8ff", "#ad98ff"][i]}
            />
          ))}
        </g>
      ) : (
        <g transform="rotate(9 80 48)">
          <path fill="#65c5fb" d="M46 15h65v72H46z" />
          <path d="M40 8h65v72H40z" />
          <path d="M51 24h39M51 36h27M51 48h32M51 60h14" />
          <circle fill="#76e592" cx="100" cy="61" r="20" />
          <path d="M89 61l8 7 14-17M117 32l8-10m1 18 12-4" />
        </g>
      )}
    </svg>
  );
}
export default function Home() {
  return (
    <main className="home">
      <HomeReset />
      <h1 aria-label="NotATutor">
        <span>Not</span>
        <span>A</span>
        <span>Tutor</span>
      </h1>
      <div className="intro">
        <Avatar mode="idle" score={null} />
        <div className="bubble">
          <h2>
            Not a tutor. You teach the AI —<br />
            you master the topic yourself.
          </h2>
          <p>I’m Minion! On the exam, I only know what you teach me.</p>
        </div>
      </div>
      <section className="steps">
        {steps.map(([title, copy], i) => (
          <article key={title} className="card">
            <span className="number">{i + 1}</span>
            <Sketch step={i} />
            <h3>{title}</h3>
            <p>{copy}</p>
          </article>
        ))}
      </section>
      <Link className="button primary" href="/demo">
        Teach the student <span aria-hidden>→</span>
      </Link>
      <small>Your material · No account · No saved history</small>
    </main>
  );
}
