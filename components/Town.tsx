function Pine({ x, y, k }: { x: number; y: number; k: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <ellipse rx="55" ry="9" fill="#94cde6" />
      <path fill="#744638" d="M-9 0v-40H9V0Z" />
      <path
        fill="#125957"
        d="M0-202 40-122 26-125 57-68 37-72 72-15 0-23-74-13-37-72-60-66-25-125-41-120Z"
      />
      <path fill="#258570" d="M0-202 0-23-74-13-37-72-60-66-25-125-41-120Z" />
      <path
        fill="#fffdf5"
        d="M0-204 31-143 9-151 1-140-12-153-33-141ZM-25-125 4-135 27-124 41-98 9-105-9-95-26-103-43-91ZM-38-72 0-86 37-72 51-50 10-57-14-47-33-55-53-44Z"
      />
    </g>
  );
}
export default function Town() {
  return (
    <svg
      aria-hidden
      className="town"
      viewBox="0 0 1440 820"
      preserveAspectRatio="none"
    >
      <rect width="1440" height="820" fill="#6ed4f3" />
      <circle cx="1250" cy="106" r="63" fill="#fff3a4" />
      <circle cx="1247" cy="103" r="54" fill="#ffda50" />
      {[
        [44, 100, 1],
        [206, 188, 0.6],
        [1010, 175, 0.8],
        [1240, 131, 1.3],
        [903, 52, 0.45],
      ].map(([x, y, k]) => (
        <path
          key={x}
          transform={`translate(${x} ${y}) scale(${k})`}
          d="M0 0Q-5-26 35-28C38-72 104-82 123-39Q162-49 172-19Q215-20 211 0Z"
          fill="#fffdf7"
        />
      ))}
      {[
        [420, 228, 1],
        [910, 192, 1.3],
        [1355, 211, 1.4],
        [100, 164, 1.3],
        [635, 314, 1],
      ].map(([x, y, k], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
          <path fill={i < 2 ? "#889bc8" : "#697eac"} d="M0 0 344 345H-350Z" />
          <path d="M0 0 344 345H85Z" fill="#525f91" />
          <path
            fill="#f3fbff"
            d="M0 0 119 120 62 96 53 131 5 78-64 123-49 86-124 122Z"
          />
        </g>
      ))}
      <path
        fill="#418987"
        d="M0 330Q370 390 691 525Q1150 346 1440 357V720H0Z"
      />
      {Array.from({ length: 64 }, (_, i) => (
        <path
          key={i}
          transform={`translate(${i * 23} ${390 + Math.sin(i * 0.25) * 22 + (i % 5) * 7})`}
          fill="#286965"
          d="M0 0 58 180H-55Z"
        />
      ))}
      <path
        fill="#c4ecfa"
        d="M0 482Q410 537 711 523Q1200 467 1440 480V820H0Z"
      />
      <g transform="translate(1260 461)" stroke="#34324a" strokeWidth="4">
        <path fill="#eb6453" d="M0 0H195V118H0Z" />
        <path fill="#ffd65d" d="M40 118V-20L97-66 154-20V118Z" />
        <path
          strokeWidth="8"
          d="M-10 0H42M151 0H190M29-13 97-71 165-13M97-70V-130"
        />
        <path fill="#f24d64" d="M97-130 144-119 97-104Z" />
        <circle cx="97" cy="-13" r="19" fill="white" />
        <path d="M97-27V-12L109-7" />
        <path fill="#7fccef" d="M8 27H30V71H8ZM164 27H186V71H164Z" />
        <path fill="#418987" d="M73 118V55H121V118M97 55V118" />
        <text
          x="97"
          y="37"
          textAnchor="middle"
          stroke="none"
          fill="#27243c"
          fontFamily="Lilita One"
          fontSize="24"
        >
          SCHOOL
        </text>
      </g>
      <path fill="#f5fbff" d="M0 522Q485 654 1440 559V820H0Z" />
      {[
        [165, 557, 1],
        [59, 592, 1.5],
        [1210, 602, 0.9],
        [1420, 635, 1.2],
      ].map(([x, y, k]) => (
        <Pine key={x} x={x} y={y} k={k} />
      ))}
      <path
        fill="#d2eff9"
        d="M0 637Q315 585 788 700Q1170 765 1440 638V820H0Z"
      />
      <path fill="#f7fcff" d="M0 774Q654 639 1440 742V820H0Z" />
      <Pine x={12} y={768} k={1.6} />
      <Pine x={1374} y={792} k={1.25} />
    </svg>
  );
}
