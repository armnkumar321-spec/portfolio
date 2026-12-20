export function Cockpit(){
  return <svg className="cockpit" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden>
    <defs>
      <linearGradient id="metal" x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#56616a"/><stop offset=".14" stopColor="#28323a"/><stop offset=".7" stopColor="#0a1017"/><stop offset="1" stopColor="#151b21"/>
      </linearGradient>
      <linearGradient id="visor" x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#8ffff8" stopOpacity=".04"/><stop offset="1" stopColor="#4cf5f3" stopOpacity=".15"/>
      </linearGradient>
    </defs>
    <path d="M-30 594 Q40 272 234 183 Q500 110 766 183 M1030 594 Q960 272 766 183" fill="none" stroke="#0b141d" strokeWidth="23"/>
    <path d="M-20 594 Q50 272 234 183 Q500 110 766 183 M1020 594 Q950 272 766 183" fill="none" stroke="#8d999a" strokeWidth="2"/>
    <path d="M320 496L348 276Q350 258 365 258H635Q650 258 652 276L680 496Z" fill="url(#visor)" stroke="#c3f6f8" strokeOpacity=".42"/>
    <path fill="url(#metal)" stroke="#101b21" strokeWidth="6" d="M0 506L225 481L320 460L365 442H635L680 460L775 481L1000 506V610H0Z"/>
    <path fill="#111920" stroke="#606565" strokeWidth="3" d="M208 570L246 495L393 468H607L754 495L792 570Z"/>
    {[120,265,735,880].map(x=><g key={x} transform={'translate('+x+',550)'}>
      <circle r="41" fill="#0b1217" stroke="#536069" strokeWidth="4"/>
      {Array.from({length:24},(_,i)=><path key={i} d="M0 -34V-29" transform={'rotate('+i*15+')'} stroke="#e0debe" strokeWidth="2"/>)}
      <path d="M-7 7L20 -20" stroke="#fa9e4c" strokeWidth="3"/>
    </g>)}
  </svg>
}
