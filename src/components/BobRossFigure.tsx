type BobRossFigureProps =
{
  isBusy?: boolean;
};

/*
*****************************************************************************
*                               BobRossFigure                               *
* ------------------------------------------------------------------------- *
* Renders the painting teacher illustration.                                *
* Returns: The SVG so React can render the teacher next to the speech       *
* bubble.                                                                   *
*****************************************************************************
*/
export default function BobRossFigure({ isBusy = false }: BobRossFigureProps)
{
  return (
    <svg
      className={`bob-figure${isBusy ? ' is-busy' : ''}`}
      viewBox="0 0 160 200"
      role="img"
      aria-label="Bot Ross, der Mallehrer"
    >
      <ellipse cx="80" cy="194" rx="62" ry="5" fill="#0d0718" opacity=".5" />

      <path d="M34 200 C36 150 50 134 80 134 C110 134 124 150 126 200 Z" fill="#4f7fc4" />
      <path d="M66 134 L80 160 L94 134 Z" fill="#f5f0ff" />
      <rect x="72" y="116" width="16" height="22" fill="#e9b88f" />

      <g fill="#d8c4a0">
        <circle cx="80" cy="56" r="40" />
        <circle cx="40" cy="48" r="13" />
        <circle cx="48" cy="26" r="13" />
        <circle cx="66" cy="16" r="13" />
        <circle cx="86" cy="14" r="13" />
        <circle cx="106" cy="20" r="13" />
        <circle cx="120" cy="36" r="13" />
        <circle cx="122" cy="58" r="12" />
      </g>

      <ellipse cx="80" cy="74" rx="27" ry="31" fill="#f2c9a0" />
      <circle cx="63" cy="88" r="4" fill="#f29c8b" opacity=".5" />
      <circle cx="97" cy="88" r="4" fill="#f29c8b" opacity=".5" />
      <circle cx="69" cy="72" r="3.2" fill="#2a1a14" />
      <circle cx="91" cy="72" r="3.2" fill="#2a1a14" />
      <path
        d="M62 62 Q69 58 76 62 M84 62 Q91 58 98 62"
        stroke="#8a6a4a"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M80 76 Q76 86 82 88"
        stroke="#c99a72"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M68 92 Q74 86 80 90 Q86 86 92 92 Q86 96 80 93 Q74 96 68 92 Z" fill="#6b4a33" />
      <path
        d="M70 99 Q80 108 90 99"
        stroke="#8a3e3e"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />

      <ellipse
        cx="34"
        cy="162"
        rx="18"
        ry="13"
        fill="#e8d9b8"
        stroke="#b99c6b"
        strokeWidth="1.5"
      />
      <circle cx="26" cy="160" r="3" fill="#ff82b2" />
      <circle cx="34" cy="155" r="3" fill="#65d6df" />
      <circle cx="42" cy="159" r="3" fill="#f8c76a" />
      <circle cx="30" cy="168" r="3" fill="#c66bff" />
      <circle cx="41" cy="168" r="2.5" fill="#1b1129" />
      <circle cx="46" cy="150" r="5" fill="#f2c9a0" />

      <g className="bob-brush">
        <circle cx="124" cy="152" r="6" fill="#f2c9a0" />
        <line
          x1="124"
          y1="152"
          x2="146"
          y2="108"
          stroke="#8b5a2b"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M146 108 Q150 96 144 92 Q138 96 142 108 Z" fill="#ff82b2" />
      </g>
    </svg>
  );
}
