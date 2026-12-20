import { useId } from 'react';

/** Decorative room artwork, kept outside the interactive sorting layer. */
export function ShopBackdrop({ salon }: { salon: boolean }) {
  const id = useId().replace(/:/g, '');
  return <svg className="shop-backdrop" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-wall`} x2="0" y2="1"><stop stopColor={salon ? '#f7e8df' : '#fff1d6'} /><stop offset="1" stopColor={salon ? '#d9c9c2' : '#ecc9a1'} /></linearGradient>
      <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#aeced0" /><stop offset=".4" stopColor="#f1faf4" /><stop offset=".6" stopColor="#c8e1da" /><stop offset="1" stopColor="#8eb2b4" /></linearGradient>
      <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#bb805b" /><stop offset="1" stopColor="#825b44" /></linearGradient>
      <pattern id={`${id}-floor`} width="180" height="100" patternUnits="userSpaceOnUse" patternTransform="skewX(-25)"><rect width="180" height="100" fill={salon ? '#c4d0c3' : '#e5cfae'} /><rect width="90" height="50" fill={salon ? '#dbe2d5' : '#f3e5cc'} /><rect x="90" y="50" width="90" height="50" fill={salon ? '#dbe2d5' : '#f3e5cc'} /><path d="M0 0H180V100H0Z" fill="none" stroke="#fff" strokeOpacity=".3" /></pattern>
      <radialGradient id={`${id}-light`}><stop stopColor="#fffbe3" stopOpacity=".8" /><stop offset="1" stopColor="#fffbe3" stopOpacity="0" /></radialGradient>
      <filter id={`${id}-shadow`} x="-30%" y="-20%" width="160%" height="150%"><feDropShadow dx="0" dy="7" stdDeviation="5" floodColor="#4c4935" floodOpacity=".15" /></filter>
    </defs>
    <rect width="1440" height="900" fill={`url(#${id}-wall)`} />
    <path d="M0 0H1440V58H0" fill={salon ? '#557765' : '#b87054'} />
    <path d="M0 64H1440M0 73H1440" stroke="#fffae9" strokeWidth="4" opacity=".65" />
    <rect y="430" width="1440" height="470" fill={`url(#${id}-floor)`} />
    <path d="M0 423H1440" stroke={salon ? '#72917b' : '#a97a51'} strokeWidth="16" />
    <path d="M0 437H1440" stroke="#fff8e4" strokeWidth="5" />
    {/* Sunlit shop window with a street and trees beyond. */}
    <g transform="translate(1070 108)" filter={`url(#${id}-shadow)`}>
      <rect width="265" height="281" rx="34" fill="#fff8e8" stroke="#a17c52" strokeWidth="9" />
      <rect x="13" y="14" width="239" height="252" rx="22" fill="#c5e5e4" />
      <path d="M13 196L68 155L101 180L155 126L252 188V265H13Z" fill="#95bd8a" />
      <path d="M13 235Q78 203 128 229T252 226V266H13" fill="#63966e" />
      <circle cx="193" cy="52" r="25" fill="#fff4b8" />
      <path d="M132 12V270M12 136H253" stroke="#fff8e8" strokeWidth="10" />
      <path d="M34 39L103 15M33 67L103 43M157 83L229 58" stroke="#fff" strokeWidth="8" opacity=".4" />
    </g>
    {salon ? <>
      {/* Arched mirrors, brass lights, shelves and styling chairs. */}
      {[120, 470, 820].map((x, i) => <g key={x} transform={`translate(${x} 110)`} filter={`url(#${id}-shadow)`}>
        <path d="M0 247V89C0-21 218-21 218 89V247Z" fill="#b48c58" stroke="#e6c88d" strokeWidth="5" />
        <path d="M11 237V89C11-7 207-7 207 89V237Z" fill={`url(#${id}-glass)`} />
        <path d="M27 147L167 15M27 174L194 17" stroke="white" strokeWidth="17" opacity=".22" />
        <rect x="-24" y="236" width="266" height="19" rx="6" fill={`url(#${id}-wood)`} />
        {[0,1,2].map(j => <g key={j} transform={`translate(${10+j*23} ${200-j%2*9})`}><rect width="16" height={35+j%2*9} rx="4" fill={['#5f9b91','#e8baab','#c4a15e'][j]} /><rect x="4" y="-7" width="8" height="9" rx="2" fill="#435c53" /><rect x="3" y="12" width="10" height="11" rx="2" fill="#fff4dc" /></g>)}
        <ellipse cx="117" cy="350" rx="82" ry="14" fill="#43544a" opacity=".12" />
        <path d="M116 285V334M79 338H153" stroke="#788681" strokeWidth="11" strokeLinecap="round" />
        <rect x="65" y="254" width="107" height="46" rx="17" fill={i%2 ? '#d59082' : '#5b8371'} stroke="#466b5b" strokeWidth="3" />
        <rect x="57" y="192" width="123" height="79" rx="23" fill={i%2 ? '#e1a495' : '#7a9d89'} stroke={i%2 ? '#b77a6e' : '#527c67'} strokeWidth="4" />
        <path d="M72 211V249M89 204V249M106 204V249M123 204V249M140 204V249M157 211V249" stroke="#fff6e7" strokeOpacity=".15" strokeWidth="3" />
        <path d="M48 246V283H66M189 246V283H171" fill="none" stroke="#52645a" strokeWidth="9" strokeLinecap="round" />
      </g>)}
      <g transform="translate(20 210)"><rect width="70" height="197" rx="6" fill="#8d644b" />{[0,1,2].map(i => <g key={i} transform={`translate(8 ${14+i*58})`}><rect width="54" height="46" fill="#f3e3cc" /><rect x="4" y="14" width="46" height="10" rx="5" fill="#abc4af" /><rect x="4" y="25" width="46" height="10" rx="5" fill="#efc6b2" /><path d="M0 47H54" stroke="#6e513c" strokeWidth="4" /></g>)}</g>
    </> : <>
      {/* Striped shop canopy, stocked jars and a glass pastry counter. */}
      <g>{Array.from({length:16},(_,i)=><path key={i} d={`M${i*90} 72H${i*90+90}V129Q${i*90+45} 162 ${i*90} 129Z`} fill={i%2 ? '#fff1d7' : '#d88980'} />)}</g>
      <g transform="translate(72 191)"><rect width="432" height="206" rx="9" fill="#99714e" stroke="#795b42" strokeWidth="5" />{[0,1].map(row=><g key={row} transform={`translate(12 ${12+row*95})`}><rect width="408" height="82" fill="#d3ad7c" />{Array.from({length:7},(_,i)=><g key={i} transform={`translate(${13+i*57} 10)`}><rect y="7" width="37" height="63" rx="9" fill="#edf3d8" fillOpacity=".75" stroke="#f9f7e7" strokeWidth="2" /><rect x="-2" width="41" height="12" rx="4" fill={['#749c80','#d98d85','#d8b66c'][i%3]} />{[0,1,2,3,4,5].map(j=><circle key={j} cx={9+j%3*9} cy={31+Math.floor(j/3)*17} r="6" fill={['#c78465','#e2be61','#e39b98'][(i+row)%3]} />)}<rect x="4" y="38" width="29" height="13" rx="3" fill="#fff7df" /></g>)}</g>)}</g>
      <g transform="translate(575 183)" filter={`url(#${id}-shadow)`}>
        <rect width="383" height="132" rx="8" fill={`url(#${id}-glass)`} stroke="#ab855c" strokeWidth="8" />
        <path d="M5 80H378M126 4V128M252 4V128" stroke="#f7f3df" strokeWidth="5" />
        {[0,1,2].map(i=><g key={i} transform={`translate(${28+i*123} 30)`}><ellipse cx="36" cy="80" rx="39" ry="6" fill="#e8dcca" /><path d="M6 42H67V76H6Z" fill="#c79053" /><path d="M6 43Q4 27 22 27Q36 5 50 27Q70 27 67 43Z" fill={i%2 ? '#efc5bd' : '#fff1d0'} /><circle cx="36" cy="23" r="7" fill="#bd645b" /><path d="M17 56H56M17 64H56" stroke="#fff0ce" strokeWidth="4" /></g>)}
        <rect y="130" width="383" height="91" fill={`url(#${id}-wood)`} /><path d="M13 144H370V209H13Z" fill="none" stroke="#dcb88b" strokeWidth="3" />
      </g>
      <g transform="translate(598 90)"><path d="M0 0H338V65H0Z" fill="#476957" stroke="#bc945c" strokeWidth="6" /><path d="M30 20H111M30 36H90M219 20H300M240 36H300" stroke="#dbe4cc" strokeWidth="3" /><path d="M158 43L145 24L162 15L177 24L165 43Z" fill="#e6c488" /><circle cx="162" cy="15" r="12" fill="#efa6a0" /></g>
    </>}
    {/* Pendant lamps, soft pools of light and a leafy shop plant. */}
    {[345,1010].map(x=><g key={x}><ellipse cx={x} cy="230" rx="100" ry="175" fill={`url(#${id}-light)`} /><path d={`M${x} 0V99`} stroke="#625b46" strokeWidth="4" /><path d={`M${x-34} 112Q${x-26} 74 ${x} 74Q${x+26} 74 ${x+34} 112Z`} fill="#c29b61" stroke="#a57b44" strokeWidth="3" /><ellipse cx={x} cy="112" rx="34" ry="8" fill="#fff3bf" /></g>)}
    <g transform="translate(1368 279)"><path d="M0 50V166" stroke="#5d7954" strokeWidth="6" />{[0,1,2,3,4].map(i=><path key={i} d={`M0 ${53+i*18}Q${i%2 ? -75 : 75} ${3+i*17} ${i%2 ? -58 : 53} ${58+i*18}Q${i%2 ? -25 : 25} ${98+i*9} 0 ${53+i*18}`} fill={i%2 ? '#578065' : '#739777'} stroke="#4c755b" strokeWidth="2" />)}<path d="M-43 143H43L33 218H-33Z" fill="#c28e70" /><path d="M-35 153H35M-33 163H33" stroke="#e2ad8d" strokeWidth="4" /></g>
    <path d="M0 610Q720 545 1440 610V900H0" fill="#bfa27c" opacity=".12" />
  </svg>;
}

export function JyotiShopGuide() {
  return <svg viewBox="0 0 150 180" className="jyoti-shop-guide" aria-hidden="true">
    <ellipse cx="75" cy="171" rx="49" ry="7" fill="#375747" opacity=".14" />
    <path d="M49 113L30 156L44 162L62 132M102 115L125 145L137 123" fill="none" stroke="#b87750" strokeWidth="13" strokeLinecap="round" />
    <path d="M51 111Q75 102 99 111L112 165H39Z" fill="#f3c34e" stroke="#dca638" strokeWidth="2" />
    <path d="M63 110Q75 130 88 110" fill="#c5865c" /><path d="M59 139H93" stroke="#f8db83" strokeWidth="5" />
    <circle cx="37" cy="64" r="19" fill="#342924" /><circle cx="114" cy="64" r="19" fill="#342924" />
    <ellipse cx="75" cy="62" rx="41" ry="46" fill="#392b25" />
    <ellipse cx="75" cy="72" rx="34" ry="39" fill="#bd8058" />
    <path d="M41 58Q45 21 78 28Q105 27 110 60Q84 56 74 39Q66 57 41 58" fill="#392b25" />
    <ellipse cx="62" cy="71" rx="4" ry="5" fill="#302824" /><ellipse cx="88" cy="71" rx="4" ry="5" fill="#302824" />
    <circle cx="63" cy="69" r="1.5" fill="white" /><circle cx="89" cy="69" r="1.5" fill="white" />
    <path d="M64 88Q75 100 87 88" fill="#fff6de" stroke="#8c443c" strokeWidth="2" />
    <ellipse cx="51" cy="83" rx="6" ry="4" fill="#d88b73" /><ellipse cx="99" cy="83" rx="6" ry="4" fill="#d88b73" />
    <path d="M33 53L44 62M108 61L119 53" stroke="#d76366" strokeWidth="7" strokeLinecap="round" />
    <path d="M132 124L134 111M137 125L141 114M140 128L147 122" stroke="#b87750" strokeWidth="5" strokeLinecap="round" />
  </svg>;
}
