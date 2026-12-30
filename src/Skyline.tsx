// Two projected façades per tower. The distant buildings use a lighter ink.
function Tower({
  x,
  y,
  w,
  depth,
  step = 9,
  ink = 1,
}: {
  x: number;
  y: number;
  w: number;
  depth: number;
  step?: number;
  ink?: number;
}) {
  const top = w * 0.26;
  return (
    <g transform={"translate(" + x + " " + y + ")"} opacity={ink}>
      <path
        d={
          "M0 " +
          top +
          " L" +
          w +
          " 0 l" +
          depth +
          " " +
          depth * 0.44 +
          " V240 H0Z"
        }
        fill="#edf6ff"
      />
      {[w, -depth].map((width) => (
        <g
          key={width}
          transform={
            "translate(" + w + " 0) skewY(" + (width > 0 ? -14.57 : 23.75) + ")"
          }
        >
          <rect
            x={Math.min(0, -width)}
            width={Math.abs(width)}
            height="235"
            fill={width > 0 ? "#f3f9ff" : "#d3e6ff"}
          />
          {Array.from(
            { length: Math.floor(Math.abs(width) / step) },
            (_, i) => (
              <path
                key={i}
                d={"M" + -Math.sign(width) * (i + 0.5) * step + " 6v222"}
                strokeWidth={step * 0.44}
                opacity=".38"
              />
            ),
          )}
          {Array.from({ length: 24 }, (_, i) => (
            <path
              key={i}
              d={"M0 " + (i * 8 + 6) + "h" + -width}
              opacity=".72"
            />
          ))}
        </g>
      ))}
    </g>
  );
}
export default function Skyline() {
  return (
    <svg
      className="sky"
      aria-hidden="true"
      viewBox="0 0 740 230"
      fill="none"
      stroke="#85b3f7"
      strokeWidth=".85"
      strokeLinejoin="round"
    >
      <g opacity=".6" stroke="white" strokeWidth="2">
        <path d="M76 102h75q-6-11-19-9c-9-25-38-18-40-2q-12-1-16 11Zm481-52h91q-4-11-20-9c-8-20-39-22-44 0q-14-3-17 9" />
      </g>
      <Tower x={48} y={148} w={54} depth={22} ink={0.28} />
      <Tower x={122} y={120} w={48} depth={27} ink={0.44} />
      <Tower x={250} y={84} w={59} depth={21} ink={0.42} />
      <Tower x={482} y={76} w={48} depth={36} ink={0.5} />
      <Tower x={636} y={59} w={60} depth={25} ink={0.48} />
      <Tower x={183} y={104} w={62} depth={30} ink={0.75} />
      <Tower x={348} y={32} w={76} depth={42} step={7} />
      <Tower x={292} y={111} w={58} depth={34} />
      <Tower x={432} y={96} w={75} depth={34} step={12} />
      <Tower x={569} y={86} w={54} depth={33} />
      <Tower x={523} y={123} w={80} depth={32} ink={0.88} />
      <Tower x={667} y={111} w={66} depth={33} />
      <path
        d="M212 58q6 0 9 5 3-7 10-8m-39 20q4-1 7 3 3-5 8-6m49-34q5 0 8 4 2-6 8-6"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
