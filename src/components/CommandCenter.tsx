export function CommandCenter() {
  return (
    <div className="command-center" aria-hidden="true">
      <svg
        className="command-center__svg"
        viewBox="0 0 1600 300"
        preserveAspectRatio="xMidYMax slice"
        focusable="false"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="command-glow" cx="50%" cy="55%" r="55%">
            <stop offset="0%" stopColor="#b43b2c" stopOpacity="0.38" />
            <stop offset="55%" stopColor="#7e241d" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#7e241d" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="command-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d0f0d" stopOpacity="0" />
            <stop offset="55%" stopColor="#0a0c0b" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#070908" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        <circle cx="800" cy="200" r="300" fill="url(#command-glow)" />
        <rect x="0" y="0" width="1600" height="300" fill="url(#command-fade)" />

        <g transform="translate(70 70)">
          <rect
            width="330"
            height="200"
            fill="#080c0b"
            stroke="rgba(212, 154, 58, 0.4)"
            strokeWidth="2"
          />
          <circle
            cx="108"
            cy="100"
            r="62"
            fill="none"
            stroke="rgba(212, 154, 58, 0.5)"
            strokeWidth="1.5"
          />
          <circle
            cx="108"
            cy="100"
            r="40"
            fill="none"
            stroke="rgba(212, 154, 58, 0.25)"
            strokeWidth="1"
          />
          <line
            x1="108"
            y1="32"
            x2="108"
            y2="168"
            stroke="rgba(212, 154, 58, 0.25)"
            strokeWidth="1"
          />
          <line
            x1="40"
            y1="100"
            x2="176"
            y2="100"
            stroke="rgba(212, 154, 58, 0.25)"
            strokeWidth="1"
          />
          <line
            x1="108"
            y1="100"
            x2="160"
            y2="52"
            stroke="#b43b2c"
            strokeWidth="2.5"
          />
          <circle cx="108" cy="100" r="5" fill="#d49a3a" />
          <rect x="210" y="52" width="90" height="10" fill="rgba(212,154,58,0.5)" />
          <rect x="210" y="78" width="68" height="10" fill="rgba(212,154,58,0.35)" />
          <rect x="210" y="104" width="80" height="10" fill="rgba(212,154,58,0.45)" />
          <rect x="210" y="130" width="52" height="10" fill="rgba(180,59,44,0.6)" />
        </g>

        <g transform="translate(1200 70)">
          <rect
            width="330"
            height="200"
            fill="#080c0b"
            stroke="rgba(212, 154, 58, 0.4)"
            strokeWidth="2"
          />
          <path
            d="M 30 92 Q 92 20 154 92"
            fill="none"
            stroke="rgba(212, 154, 58, 0.55)"
            strokeWidth="2"
          />
          <line
            x1="92"
            y1="92"
            x2="92"
            y2="150"
            stroke="rgba(212, 154, 58, 0.4)"
            strokeWidth="2"
          />
          <circle cx="92" cy="150" r="6" fill="rgba(212,154,58,0.55)" />
          <rect x="196" y="46" width="100" height="10" fill="rgba(212,154,58,0.5)" />
          <rect x="196" y="72" width="78" height="10" fill="rgba(212,154,58,0.35)" />
          <rect x="196" y="98" width="88" height="10" fill="rgba(212,154,58,0.45)" />
          <rect x="196" y="124" width="62" height="10" fill="rgba(180,59,44,0.6)" />
          <rect x="196" y="150" width="70" height="10" fill="rgba(212,154,58,0.3)" />
        </g>

        <g>
          <circle cx="800" cy="110" r="26" fill="#030404" />
          <path
            d="M 748 150 Q 800 132 852 150 L 872 300 L 728 300 Z"
            fill="#030404"
          />
          <path
            d="M 748 160 L 720 250"
            stroke="#030404"
            strokeWidth="18"
            strokeLinecap="round"
          />
          <path
            d="M 852 160 L 880 250"
            stroke="#030404"
            strokeWidth="18"
            strokeLinecap="round"
          />
          <path
            d="M 748 150 Q 800 132 852 150"
            fill="none"
            stroke="rgba(212, 154, 58, 0.3)"
            strokeWidth="2"
          />
        </g>

        <g>
          <rect x="470" y="180" width="18" height="150" fill="#030404" />
          <circle
            cx="555"
            cy="165"
            r="22"
            fill="#030404"
            stroke="rgba(212, 154, 58, 0.14)"
            strokeWidth="1.5"
          />
          <path
            d="M 510 190 Q 555 178 600 190 L 620 330 L 490 330 Z"
            fill="#030404"
          />
          <path
            d="M 510 190 Q 555 178 600 190"
            fill="none"
            stroke="rgba(212, 154, 58, 0.18)"
            strokeWidth="2"
          />
          <rect x="1112" y="180" width="18" height="150" fill="#030404" />
          <circle
            cx="1045"
            cy="165"
            r="22"
            fill="#030404"
            stroke="rgba(212, 154, 58, 0.14)"
            strokeWidth="1.5"
          />
          <path
            d="M 1000 190 Q 1045 178 1090 190 L 1110 330 L 980 330 Z"
            fill="#030404"
          />
          <path
            d="M 1000 190 Q 1045 178 1090 190"
            fill="none"
            stroke="rgba(212, 154, 58, 0.18)"
            strokeWidth="2"
          />
        </g>

        <path
          d="M 420 300 L 1180 300 L 1090 220 L 510 220 Z"
          fill="#050706"
          stroke="rgba(212, 154, 58, 0.35)"
          strokeWidth="2"
        />
        <g stroke="rgba(212, 154, 58, 0.18)" strokeWidth="1">
          <line x1="560" y1="220" x2="500" y2="300" />
          <line x1="660" y1="220" x2="620" y2="300" />
          <line x1="760" y1="220" x2="740" y2="300" />
          <line x1="840" y1="220" x2="860" y2="300" />
          <line x1="940" y1="220" x2="980" y2="300" />
          <line x1="1040" y1="220" x2="1100" y2="300" />
          <line x1="510" y1="250" x2="1090" y2="250" />
          <line x1="490" y1="276" x2="1110" y2="276" />
        </g>
        <circle
          cx="800"
          cy="262"
          r="40"
          fill="none"
          stroke="rgba(180, 59, 44, 0.5)"
          strokeWidth="2"
        />
        <circle
          cx="800"
          cy="262"
          r="20"
          fill="none"
          stroke="rgba(212, 154, 58, 0.35)"
          strokeWidth="1.5"
        />
        <circle cx="800" cy="262" r="4" fill="#d49a3a" />
      </svg>
    </div>
  )
}
