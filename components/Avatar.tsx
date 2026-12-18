export default function Avatar({
  mode,
  score,
  squint = false,
}: {
  mode: string;
  score: number | null;
  squint?: boolean;
}) {
  const sad = mode === "hammer",
    shy = mode === "shy",
    happy = mode === "celebrate";
  return (
    <svg
      className={"avatar " + mode}
      viewBox="0 0 340 226"
      aria-label={"Minion, " + mode}
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="var(--card)"
    >
      <g className="body">
        <ellipse
          cx="170"
          cy="216"
          rx="76"
          ry="8"
          fill="#32628b"
          opacity=".3"
          stroke="none"
        />
        <path fill="#343050" d="M119 193H221V217H119Z" />
        <path
          fill="#251e35"
          d="M111 221Q111 204 168 212V221ZM172 221V212Q229 204 229 221Z"
        />
        <path
          fill="#ff813e"
          d="M110 192Q95 160 148 147H192Q245 160 230 192L213 191 218 206Q171 213 122 206L127 191Z"
        />
        <path
          stroke="#b53f26"
          d="M132 167 126 197M208 167 214 197M170 166V207"
        />
        <path
          fill="#753dbc"
          d="M106 181Q120 174 130 187Q135 208 110 203Q99 200 106 181ZM234 181Q220 174 210 187Q205 208 230 203Q241 200 234 181Z"
        />
        <path
          fill="#e24f42"
          d="M117 154Q170 130 223 154L206 175 170 166 134 175Z"
        />
        <g className="head">
          <ellipse cx="170" cy="99" rx="86" ry="73" fill="#ffca92" />
          <path
            fill="#553355"
            d="M89 118Q65 78 92 59L73 50 112 43Q110 23 142 30L125 7 168 24Q198 0 219 26L248 22 239 39Q277 53 251 114L232 75 225 91 199 58Q180 80 134 75L148 59 103 86Z"
          />
          <path
            stroke="none"
            fill="#804272"
            d="M108 53Q134 28 174 40L153 47 176 50 130 60 136 50Z"
          />
          <path fill="none" strokeWidth="10" d="M86 108C55-11 287-11 254 108" />
          <g fill="#24bfbd">
            <rect x="76" y="88" width="23" height="48" rx="10" />
            <rect x="241" y="88" width="23" height="48" rx="10" />
          </g>
          <path stroke="#148e96" d="M83 100v24M257 100v24" />
          <g fill="#dc7759" stroke="none">
            {[109, 116, 123, 217, 224, 231].map((x, i) => (
              <circle key={x} cx={x} cy={i % 3 === 1 ? 138 : 133} r="2.6" />
            ))}
          </g>
          {squint ? (
            <path
              className="squint"
              d="M126 101 156 112 127 119M214 101 184 112 213 119"
              fill="none"
              strokeWidth="6"
            />
          ) : (
            <g className="eyes" fill="white" strokeWidth="2">
              <ellipse
                cx="145"
                cy="109"
                rx="26"
                ry="31"
                transform="rotate(13 145 109)"
              />
              <ellipse
                cx="195"
                cy="109"
                rx="26"
                ry="31"
                transform="rotate(-13 195 109)"
              />
              <g
                fill="currentColor"
                transform={
                  shy
                    ? "translate(-10 2)"
                    : mode === "thinking"
                      ? "translate(0 -10)"
                      : ""
                }
              >
                <circle cx="156" cy="109" r="4" />
                <circle cx="184" cy="109" r="4" />
              </g>
            </g>
          )}
          <path
            transform={mode === "asking" ? "translate(0 -7)" : ""}
            d={
              sad
                ? "M125 85l21-10M194 75l21 10"
                : "M122 84q10-11 22-9M196 75q14-3 22 9"
            }
            strokeWidth="5"
            fill="none"
          />
          {shy && (
            <g className="blush" fill="#e69f88" stroke="none">
              <ellipse cx="127" cy="132" rx="12" ry="6" />
              <ellipse cx="213" cy="132" rx="12" ry="6" />
            </g>
          )}
          <path
            fill={happy && !squint ? "currentColor" : "none"}
            d={
              squint
                ? "M154 151l7-5 8 5 7-5 9 5"
                : sad
                  ? "M155 156q15-16 30 0"
                  : happy
                    ? "M149 143H191Q170 181 149 143Z"
                    : mode === "listening"
                      ? "M160 150h20"
                      : "M157 146q13 13 26 0"
            }
          />
        </g>
        {score !== null && !sad && (
          <g transform={shy ? "translate(0 13) rotate(6 170 190)" : ""}>
            <rect x="131" y="172" width="78" height="37" rx="4" />
            <text
              x="170"
              y="199"
              textAnchor="middle"
              stroke="none"
              fill="currentColor"
              fontSize="25"
            >
              {score}%
            </text>
            <circle cx="130" cy="191" r="9" />
            <circle cx="210" cy="191" r="9" />
          </g>
        )}
      </g>
      {mode === "asking" && (
        <text
          className="ask"
          x="272"
          y="69"
          fill="currentColor"
          stroke="none"
          fontSize="50"
        >
          ?
        </text>
      )}
      {sad && (
        <>
          <g className="mallet" fill="#ff6058">
            <rect x="204" y="19" width="103" height="12" rx="6" />
            <rect x="177" y="3" width="40" height="44" rx="5" />
            <path d="M177 12h40M177 37h40" />
          </g>
          <g className="stars" fill="#ffda38">
            {[62, 157, 256].map((x, i) => (
              <path
                key={x}
                transform={`translate(${x} ${i === 1 ? 18 : 60})`}
                d="M0-15 4-5 16-5 7 3 10 14 0 8-10 14-7 3-16-5-4-5Z"
              />
            ))}
          </g>
        </>
      )}
      {happy && (
        <g className="confetti">
          {Array.from({ length: 16 }, (_, i) => (
            <path
              key={i}
              d={`M${i % 2 ? 247 + i * 5 : 82 - i * 5} ${30 + ((i * 43) % 150)}l${i % 3 ? 6 : -6} 9`}
              strokeWidth="6"
            />
          ))}
        </g>
      )}
    </svg>
  );
}
