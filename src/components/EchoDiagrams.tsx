import React from 'react';

export const BeamShapeIcon: React.FC<{
  variant: 'phased' | 'pediatric' | 'linear' | 'convex' | 'endocavitary' | 'matrix3d';
}> = ({variant}) => {
  if (variant === 'linear') {
    return (
      <svg viewBox="0 0 180 110" className="w-full h-full" aria-label="Haz rectangular lineal">
        <rect x="46" y="16" width="88" height="14" rx="4" fill="#334155" />
        <rect x="48" y="30" width="84" height="62" fill="#0E7490" fillOpacity="0.14" stroke="#0E7490" strokeWidth="1.5" strokeDasharray="4 3" />
        <line x1="69" y1="30" x2="69" y2="92" stroke="#0E7490" strokeOpacity="0.35" strokeWidth="1" />
        <line x1="90" y1="30" x2="90" y2="92" stroke="#0E7490" strokeOpacity="0.35" strokeWidth="1" />
        <line x1="111" y1="30" x2="111" y2="92" stroke="#0E7490" strokeOpacity="0.35" strokeWidth="1" />
        <text x="90" y="106" textAnchor="middle" fill="#475569" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Haz paralelo · 1–8 cm</text>
      </svg>
    );
  }
  if (variant === 'convex') {
    return (
      <svg viewBox="0 0 180 110" className="w-full h-full" aria-label="Haz trapezoidal convexo">
        <path d="M52 24 Q90 36 128 24 L124 14 Q90 24 56 14 Z" fill="#334155" />
        <path d="M52 24 Q90 36 128 24 L158 92 Q90 104 22 92 Z" fill="#0E7490" fillOpacity="0.14" stroke="#0E7490" strokeWidth="1.5" />
        <path d="M72 48 Q90 54 108 48" stroke="#0E7490" strokeOpacity="0.4" fill="none" strokeWidth="1" />
        <path d="M48 70 Q90 80 132 70" stroke="#0E7490" strokeOpacity="0.4" fill="none" strokeWidth="1" />
        <text x="90" y="107" textAnchor="middle" fill="#475569" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Haz amplio · 15–30 cm</text>
      </svg>
    );
  }
  if (variant === 'pediatric') {
    return (
      <svg viewBox="0 0 180 110" className="w-full h-full" aria-label="Haz compacto pediátrico / especializado">
        <rect x="78" y="12" width="24" height="14" rx="4" fill="#0F172A" />
        <path d="M90 26 L138 82 Q90 98 42 82 Z" fill="#0284C7" fillOpacity="0.16" stroke="#0284C7" strokeWidth="1.6" />
        <path d="M74 44 Q90 51 106 44" stroke="#0284C7" strokeOpacity="0.45" fill="none" strokeWidth="1.2" />
        <path d="M58 63 Q90 74 122 63" stroke="#0284C7" strokeOpacity="0.45" fill="none" strokeWidth="1.2" />
        <text x="90" y="104" textAnchor="middle" fill="#475569" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Compacto · 3–12 MHz</text>
      </svg>
    );
  }
  if (variant === 'endocavitary') {
    return (
      <svg viewBox="0 0 180 110" className="w-full h-full" aria-label="Haz amplio endocavitario">
        <rect x="83" y="8" width="14" height="22" rx="7" fill="#334155" />
        <circle cx="90" cy="30" r="8" fill="#0F172A" />
        <path d="M90 30 L158 76 Q90 104 22 76 Z" fill="#0E7490" fillOpacity="0.16" stroke="#0E7490" strokeWidth="1.5" />
        <path d="M62 50 Q90 66 118 50" stroke="#0284C7" strokeOpacity="0.45" fill="none" strokeWidth="1.2" />
        <path d="M40 66 Q90 86 140 66" stroke="#0284C7" strokeOpacity="0.45" fill="none" strokeWidth="1.2" />
        <text x="90" y="106" textAnchor="middle" fill="#475569" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">120°–180° · 5–9 MHz</text>
      </svg>
    );
  }
  if (variant === 'matrix3d') {
    return (
      <svg viewBox="0 0 180 110" className="w-full h-full" aria-label="Haz piramidal volumétrico 3D">
        <rect x="70" y="12" width="40" height="14" rx="4" fill="#0F172A" />
        <polygon points="90,26 146,74 114,94 66,94 34,74" fill="#0E7490" fillOpacity="0.16" stroke="#0E7490" strokeWidth="1.5" />
        <line x1="90" y1="26" x2="66" y2="94" stroke="#0E7490" strokeOpacity="0.5" strokeWidth="1" />
        <line x1="90" y1="26" x2="114" y2="94" stroke="#0E7490" strokeOpacity="0.5" strokeWidth="1" />
        <line x1="34" y1="74" x2="146" y2="74" stroke="#0284C7" strokeOpacity="0.4" strokeDasharray="3 2" />
        <text x="90" y="106" textAnchor="middle" fill="#475569" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Volumen piramidal 3D/4D</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 180 110" className="w-full h-full" aria-label="Haz sectorial phased array">
      <rect x="73" y="12" width="34" height="14" rx="4" fill="#0F172A" />
      <path d="M90 26 L150 86 Q90 102 30 86 Z" fill="#0E7490" fillOpacity="0.16" stroke="#0E7490" strokeWidth="1.5" />
      <path d="M70 46 Q90 54 110 46" stroke="#0E7490" strokeOpacity="0.4" fill="none" strokeWidth="1" />
      <path d="M50 66 Q90 78 130 66" stroke="#0E7490" strokeOpacity="0.4" fill="none" strokeWidth="1" />
      <text x="90" y="106" textAnchor="middle" fill="#475569" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Sectorial · 12–24 cm</text>
    </svg>
  );
};

export const EchoViewDiagram: React.FC<{
  type: 'abdominal' | 'renal' | 'pulmonar' | 'vascular' | 'tiroides' | 'obstetrica' | 'doppler';
}> = ({type}) => {
  if (type === 'abdominal') {
    return (
      <div className="w-full h-full bg-[#0B1117] rounded-xl overflow-hidden flex items-center justify-center p-4">
        <svg viewBox="0 0 420 300" className="w-full h-full max-w-[420px]" role="img" aria-label="Esquema ecográfico abdominal hepatobiliar">
          <path d="M120 26 Q210 56 300 26 L388 232 Q210 288 32 232 Z" fill="#111B24" stroke="#334155" strokeWidth="1.5" />
          {/* Liver parenchyma */}
          <path d="M72 152 Q125 60 285 68 Q340 120 315 190 Q200 180 72 152 Z" fill="#1E293B" stroke="#64748B" strokeWidth="2" />
          <text x="155" y="116" textAnchor="middle" fill="#E2E8F0" fontSize="14" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Hígado</text>
          {/* Gallbladder */}
          <ellipse cx="242" cy="148" rx="48" ry="26" transform="rotate(-18 242 148)" fill="#020617" stroke="#E2E8F0" strokeWidth="2.5" />
          <text x="234" y="146" textAnchor="middle" fill="#7DD3FC" fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Vesícula</text>
          {/* Stone + posterior acoustic shadow */}
          <circle cx="260" cy="154" r="6" fill="#F8FAFC" />
          <polygon points="253,159 267,159 294,252 246,252" fill="#020617" opacity="0.92" />
          <text x="272" y="218" textAnchor="middle" fill="#FCD34D" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Sombra</text>
          <text x="272" y="230" textAnchor="middle" fill="#FCD34D" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">acústica</text>
          {/* Portal vein */}
          <circle cx="152" cy="160" r="14" fill="#020617" stroke="#38BDF8" strokeWidth="2" />
          <text x="152" y="164" textAnchor="middle" fill="#7DD3FC" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">VP</text>
          {/* Common bile duct */}
          <circle cx="158" cy="136" r="5" fill="#020617" stroke="#34D399" strokeWidth="1.5" />
          <text x="185" y="132" fill="#6EE7B7" fontSize="9" fontFamily="IBM Plex Mono, monospace">Colédoco</text>
          {/* Posterior enhancement left side of GB */}
          <polygon points="205,168 238,162 238,248 186,248" fill="#38BDF8" opacity="0.12" />
          <text x="132" y="224" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Refuerzo posterior</text>
          <text x="210" y="284" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="IBM Plex Mono, monospace">Pared vesicular normal &lt; 3 mm · Colédoco ≤ 6 mm</text>
        </svg>
      </div>
    );
  }

  if (type === 'renal') {
    return (
      <div className="w-full h-full bg-[#0B1117] rounded-xl overflow-hidden flex items-center justify-center p-4">
        <svg viewBox="0 0 420 300" className="w-full h-full max-w-[420px]" role="img" aria-label="Esquema ecográfico renal longitudinal">
          <path d="M120 26 Q210 56 300 26 L388 232 Q210 288 32 232 Z" fill="#111B24" stroke="#334155" strokeWidth="1.5" />
          {/* Kidney bean shape */}
          <ellipse cx="210" cy="150" rx="112" ry="62" fill="#1E293B" stroke="#E2E8F0" strokeWidth="2.5" />
          {/* Echogenic central renal sinus */}
          <ellipse cx="210" cy="150" rx="68" ry="30" fill="#475569" stroke="#CBD5E1" strokeWidth="1.5" />
          {/* Dilated pelvis / calyces hint */}
          <path d="M172 150 Q210 132 248 150 Q210 168 172 150 Z" fill="#020617" stroke="#38BDF8" strokeWidth="1.8" />
          <text x="210" y="154" textAnchor="middle" fill="#7DD3FC" fontSize="10" fontFamily="IBM Plex Mono, monospace">Pelvis / Cálices</text>
          {/* Cortex label */}
          <text x="210" y="108" textAnchor="middle" fill="#F8FAFC" fontSize="11" fontFamily="IBM Plex Mono, monospace">Corteza renal</text>
          {/* Measurement caliper */}
          <line x1="98" y1="226" x2="322" y2="226" stroke="#F59E0B" strokeWidth="1.8" strokeDasharray="4 3" />
          <line x1="98" y1="216" x2="98" y2="236" stroke="#F59E0B" strokeWidth="2" />
          <line x1="322" y1="216" x2="322" y2="236" stroke="#F59E0B" strokeWidth="2" />
          <text x="210" y="246" textAnchor="middle" fill="#FCD34D" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">Longitud normal: 9 – 12 cm</text>
          <text x="210" y="284" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="IBM Plex Mono, monospace">Usar Doppler color en hilio para diferenciar vasos de hidronefrosis</text>
        </svg>
      </div>
    );
  }

  if (type === 'pulmonar') {
    return (
      <div className="w-full h-full bg-[#0B1117] rounded-xl overflow-hidden flex items-center justify-center p-4">
        <svg viewBox="0 0 420 300" className="w-full h-full max-w-[420px]" role="img" aria-label="Esquema ecográfico pulmonar signo del murciélago">
          <rect x="44" y="24" width="332" height="232" rx="8" fill="#111B24" stroke="#334155" strokeWidth="1.5" />
          {/* Soft tissue */}
          <line x1="44" y1="68" x2="376" y2="68" stroke="#475569" strokeWidth="1" strokeDasharray="4 4" />
          <text x="210" y="52" textAnchor="middle" fill="#94A3B8" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">Pared torácica / músculos intercostales</text>
          {/* Left & Right Ribs + acoustic shadows */}
          <ellipse cx="106" cy="94" rx="26" ry="12" fill="#E2E8F0" />
          <rect x="80" y="102" width="52" height="154" fill="#020617" opacity="0.92" />
          <text x="106" y="182" textAnchor="middle" fill="#64748B" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Costilla</text>

          <ellipse cx="314" cy="94" rx="26" ry="12" fill="#E2E8F0" />
          <rect x="288" y="102" width="52" height="154" fill="#020617" opacity="0.92" />
          <text x="314" y="182" textAnchor="middle" fill="#64748B" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Costilla</text>

          {/* Pleural line */}
          <line x1="132" y1="108" x2="288" y2="108" stroke="#F8FAFC" strokeWidth="4" />
          <text x="210" y="96" textAnchor="middle" fill="#F8FAFC" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Línea pleural</text>

          {/* A-lines (horizontal reverberations) */}
          <line x1="136" y1="158" x2="284" y2="158" stroke="#7DD3FC" strokeWidth="2" strokeDasharray="8 5" opacity="0.85" />
          <line x1="136" y1="208" x2="284" y2="208" stroke="#7DD3FC" strokeWidth="1.5" strokeDasharray="8 5" opacity="0.55" />
          <text x="210" y="148" textAnchor="middle" fill="#7DD3FC" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Línea A (aire normal)</text>

          {/* B-line example dashed */}
          <line x1="254" y1="110" x2="254" y2="252" stroke="#F59E0B" strokeWidth="2.5" opacity="0.85" />
          <text x="228" y="240" textAnchor="end" fill="#FCD34D" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Línea B (líquido/intersticio)</text>

          <text x="210" y="284" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="IBM Plex Mono, monospace">Signo del murciélago · ≥ 3 líneas B = patrón intersticial</text>
        </svg>
      </div>
    );
  }

  if (type === 'vascular') {
    return (
      <div className="w-full h-full bg-[#0B1117] rounded-xl overflow-hidden flex items-center justify-center p-4">
        <svg viewBox="0 0 420 300" className="w-full h-full max-w-[420px]" role="img" aria-label="Esquema ecográfico vascular compresibilidad venosa">
          <rect x="34" y="24" width="166" height="222" rx="8" fill="#111B24" stroke="#334155" strokeWidth="1.5" />
          <text x="117" y="48" textAnchor="middle" fill="#CBD5E1" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Sin compresión</text>
          <circle cx="88" cy="138" r="24" fill="#020617" stroke="#F87171" strokeWidth="3" />
          <text x="88" y="142" textAnchor="middle" fill="#FCA5A5" fontSize="11" fontFamily="IBM Plex Mono, monospace">A</text>
          <circle cx="144" cy="144" r="26" fill="#020617" stroke="#38BDF8" strokeWidth="3" />
          <text x="144" y="148" textAnchor="middle" fill="#7DD3FC" fontSize="11" fontFamily="IBM Plex Mono, monospace">V</text>
          <text x="117" y="220" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Arteria y vena permeables</text>

          <rect x="220" y="24" width="166" height="222" rx="8" fill="#111B24" stroke="#334155" strokeWidth="1.5" />
          <text x="303" y="48" textAnchor="middle" fill="#34D399" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Con compresión suave</text>
          <circle cx="274" cy="138" r="24" fill="#020617" stroke="#F87171" strokeWidth="3" />
          <text x="274" y="142" textAnchor="middle" fill="#FCA5A5" fontSize="11" fontFamily="IBM Plex Mono, monospace">A</text>
          <ellipse cx="332" cy="144" rx="26" ry="5" fill="#020617" stroke="#34D399" strokeWidth="2.5" />
          <text x="332" y="128" textAnchor="middle" fill="#6EE7B7" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Colapsa</text>
          <text x="303" y="220" textAnchor="middle" fill="#6EE7B7" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Normal: sin trombo (TVP −)</text>

          <text x="210" y="284" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="IBM Plex Mono, monospace">Doppler arterial espectral: mantener ángulo ≤ 60°</text>
        </svg>
      </div>
    );
  }

  if (type === 'tiroides') {
    return (
      <div className="w-full h-full bg-[#0B1117] rounded-xl overflow-hidden flex items-center justify-center p-4">
        <svg viewBox="0 0 420 300" className="w-full h-full max-w-[420px]" role="img" aria-label="Esquema ecográfico transversal de tiroides">
          <rect x="40" y="26" width="340" height="224" rx="8" fill="#111B24" stroke="#334155" strokeWidth="1.5" />
          {/* Trachea */}
          <path d="M174 166 Q210 132 246 166" fill="none" stroke="#F8FAFC" strokeWidth="4" />
          <rect x="174" y="168" width="72" height="82" fill="#020617" opacity="0.92" />
          <text x="210" y="198" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="IBM Plex Mono, monospace">Tráquea</text>
          {/* Thyroid lobes + isthmus */}
          <path d="M118 118 Q158 92 178 134 L242 134 Q262 92 302 118 Q312 162 280 184 Q248 182 242 152 L178 152 Q172 182 140 184 Q108 162 118 118 Z" fill="#334155" stroke="#E2E8F0" strokeWidth="2" />
          <text x="148" y="148" textAnchor="middle" fill="#F8FAFC" fontSize="10" fontFamily="IBM Plex Mono, monospace">LD</text>
          <text x="272" y="148" textAnchor="middle" fill="#F8FAFC" fontSize="10" fontFamily="IBM Plex Mono, monospace">LI</text>
          <text x="210" y="146" textAnchor="middle" fill="#CBD5E1" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Istmo</text>
          {/* Example nodule in right lobe */}
          <circle cx="144" cy="126" r="10" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.8" />
          {/* Carotids & Jugulars */}
          <circle cx="94" cy="158" r="16" fill="#020617" stroke="#F87171" strokeWidth="2" />
          <text x="94" y="162" textAnchor="middle" fill="#FCA5A5" fontSize="9" fontFamily="IBM Plex Mono, monospace">C</text>
          <circle cx="326" cy="158" r="16" fill="#020617" stroke="#F87171" strokeWidth="2" />
          <text x="326" y="162" textAnchor="middle" fill="#FCA5A5" fontSize="9" fontFamily="IBM Plex Mono, monospace">C</text>
          <ellipse cx="64" cy="136" rx="14" ry="9" fill="#020617" stroke="#38BDF8" strokeWidth="1.8" />
          <ellipse cx="356" cy="136" rx="14" ry="9" fill="#020617" stroke="#38BDF8" strokeWidth="1.8" />
          <text x="210" y="284" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="IBM Plex Mono, monospace">LD/LI: lóbulos tiroideos · C: carótida común · Clasificar con TI-RADS</text>
        </svg>
      </div>
    );
  }

  if (type === 'obstetrica') {
    return (
      <div className="w-full h-full bg-[#0B1117] rounded-xl overflow-hidden flex items-center justify-center p-4">
        <svg viewBox="0 0 420 300" className="w-full h-full max-w-[420px]" role="img" aria-label="Esquema ecográfico obstétrico biometría básica">
          <path d="M120 26 Q210 56 300 26 L388 232 Q210 288 32 232 Z" fill="#111B24" stroke="#334155" strokeWidth="1.5" />
          {/* Amniotic sac */}
          <ellipse cx="210" cy="156" rx="118" ry="74" fill="#020617" stroke="#CBD5E1" strokeWidth="2.5" />
          {/* Placenta anterior */}
          <path d="M124 106 Q210 66 296 106 Q210 116 124 106 Z" fill="#475569" stroke="#E2E8F0" strokeWidth="1.5" />
          <text x="210" y="98" textAnchor="middle" fill="#F8FAFC" fontSize="10" fontFamily="IBM Plex Mono, monospace">Placenta</text>
          {/* Fetal head BPD */}
          <circle cx="164" cy="162" r="32" fill="#1E293B" stroke="#F8FAFC" strokeWidth="2.2" />
          <line x1="164" y1="130" x2="164" y2="194" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="3 2" />
          <text x="164" y="166" textAnchor="middle" fill="#7DD3FC" fontSize="10" fontFamily="IBM Plex Mono, monospace">DBP</text>
          {/* Fetal abdomen */}
          <ellipse cx="242" cy="168" rx="34" ry="26" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.8" />
          <text x="242" y="172" textAnchor="middle" fill="#CBD5E1" fontSize="10" fontFamily="IBM Plex Mono, monospace">CA</text>
          {/* Amniotic fluid pocket */}
          <line x1="296" y1="130" x2="296" y2="188" stroke="#34D399" strokeWidth="2" />
          <text x="296" y="206" textAnchor="middle" fill="#6EE7B7" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">BMV</text>
          <text x="210" y="284" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="IBM Plex Mono, monospace">1.er trim.: LCC · 2.º–3.º trim.: DBP, CC, CA, LF y FCF (110–160 lpm)</text>
        </svg>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-[#0B1117] rounded-xl overflow-hidden flex flex-col justify-center p-5 gap-4">
      <div className="grid grid-cols-2 gap-3 text-slate-100">
        <div className="rounded-lg border border-slate-700/80 bg-slate-900/70 p-3">
          <div className="text-[11px] font-mono text-sky-300">Doppler Color</div>
          <div className="mt-1 text-xs font-medium text-white">Dirección y turbulencia</div>
          <div className="mt-2 h-3 rounded bg-gradient-to-r from-sky-500 via-slate-950 to-rose-500" />
          <div className="mt-1 flex justify-between text-[10px] font-mono text-slate-400">
            <span>Se aleja</span>
            <span>Se acerca</span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-700/80 bg-slate-900/70 p-3">
          <div className="text-[11px] font-mono text-amber-300">Power Doppler</div>
          <div className="mt-1 text-xs font-medium text-white">Flujos lentos · Microvasos</div>
          <div className="mt-2 h-3 rounded bg-gradient-to-r from-slate-900 via-amber-500 to-yellow-300" />
          <div className="mt-1 text-[10px] font-mono text-slate-400">Alta sensibilidad · Sin dirección</div>
        </div>
        <div className="rounded-lg border border-slate-700/80 bg-slate-900/70 p-3">
          <div className="text-[11px] font-mono text-sky-300">Doppler Pulsado (PW)</div>
          <div className="mt-1 text-xs font-medium text-white">Velocidad exacta en 1 punto</div>
          <svg viewBox="0 0 120 34" className="w-full h-8 mt-1">
            <line x1="0" y1="28" x2="120" y2="28" stroke="#475569" strokeWidth="1" />
            <path d="M8 28 L20 6 L34 28 L44 28 L54 16 L66 28 L76 28 L88 6 L102 28" fill="none" stroke="#38BDF8" strokeWidth="2" />
          </svg>
        </div>
        <div className="rounded-lg border border-slate-700/80 bg-slate-900/70 p-3">
          <div className="text-[11px] font-mono text-emerald-300">Doppler Continuo (CW)</div>
          <div className="mt-1 text-xs font-medium text-white">Alta velocidad · Sin aliasing</div>
          <svg viewBox="0 0 120 34" className="w-full h-8 mt-1">
            <line x1="0" y1="6" x2="120" y2="6" stroke="#475569" strokeWidth="1" />
            <path d="M10 6 Q32 34 54 6 Q76 34 98 6" fill="#34D399" fillOpacity="0.22" stroke="#34D399" strokeWidth="2" />
          </svg>
        </div>
      </div>
      <div className="text-center text-[10px] font-mono text-slate-400">
        BART: Blue Away, Red Towards · Sombra = cálculo/hueso · Refuerzo = líquido/quiste
      </div>
    </div>
  );
};
