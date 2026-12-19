export interface SpriteSet {
  knight: HTMLImageElement;
  archer: HTMLImageElement;
  dragon: HTMLImageElement;
  enemy: HTMLImageElement;
  castle: HTMLImageElement;
  fortress: HTMLImageElement;
}

function svgToImage(svg: string): HTMLImageElement {
  const img = new Image();
  img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  return img;
}

export function loadSprites(): SpriteSet {
  return {
    // Caballero Paladín evolucionado a caballo con armadura dorada/plateada y lanza reluciente
    knight: svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 76">
      <defs>
        <linearGradient id="kSteel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/><stop offset="45%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#475569"/>
        </linearGradient>
        <linearGradient id="kGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fef08a"/><stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
        <linearGradient id="kHorse" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f8fafc"/><stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      <ellipse cx="42" cy="67" rx="28" ry="5.5" fill="rgba(0,0,0,0.5)"/>
      <path d="M15 41c-9 3-13 12-8 18 4-3 8-7 10-12z" fill="#475569" stroke="#0f172a" stroke-width="1.3"/>
      <path d="M19 48l-5 16h5.5l5-14zm12 2l-2 14h5.5l2-14zm17 0l3 14h5.5l-4-15zm11-4l6 17h5.5l-6-18z" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.2"/>
      <rect x="13" y="62" width="6" height="3.5" rx="1" fill="#0f172a"/><rect x="29" y="62" width="5.5" height="3.5" rx="1" fill="#0f172a"/>
      <rect x="51" y="62" width="5.5" height="3.5" rx="1" fill="#0f172a"/><rect x="65" y="61" width="5.5" height="3.5" rx="1" fill="#0f172a"/>
      <ellipse cx="40" cy="43" rx="22" ry="12" fill="url(#kHorse)" stroke="#0f172a" stroke-width="2"/>
      <path d="M22 39h32l-3.5 14H25.5z" fill="#b91c1c" stroke="url(#kGold)" stroke-width="2.2"/>
      <path d="M51 37l14-16 9 4-4 14-13 4z" fill="url(#kHorse)" stroke="#0f172a" stroke-width="2"/>
      <path d="M56 22l7-6 2.5 7z" fill="url(#kGold)" stroke="#78350f" stroke-width="1"/>
      <circle cx="64" cy="25.5" r="1.6" fill="#0f172a"/>
      <rect x="29" y="20" width="18" height="19" rx="4" fill="url(#kSteel)" stroke="#0f172a" stroke-width="2"/>
      <circle cx="38" cy="24" r="5" fill="url(#kGold)" stroke="#0f172a" stroke-width="1.4"/>
      <rect x="30" y="6" width="16" height="15" rx="5" fill="url(#kSteel)" stroke="#0f172a" stroke-width="2"/>
      <rect x="34" y="11" width="11" height="3.5" rx="1" fill="#0f172a"/>
      <line x1="36" y1="12.7" x2="43" y2="12.7" stroke="#38bdf8" stroke-width="1.5"/>
      <path d="M29 7c3-7 12-7 16-1-3 2.5-9 2.5-16 1z" fill="#ff4000" stroke="#7f1d1d" stroke-width="1.1"/>
      <path d="M19 23h14v16l-7 5.5-7-5.5z" fill="url(#kGold)" stroke="#0f172a" stroke-width="2"/>
      <path d="M26 25v15M21 30.5h10" stroke="#dc2626" stroke-width="2.6"/>
      <line x1="38" y1="28" x2="86" y2="19" stroke="#78350f" stroke-width="3.6"/>
      <polygon points="76,21 65,26 67,18" fill="#ff4000"/>
      <polygon points="94,18 80,12 81,25" fill="url(#kSteel)" stroke="#0f172a" stroke-width="1.3"/>
    </svg>`),

    // Arquero Élfico evolucionado con capa esmeralda, hombrera de cuero y arco rúnico
    archer: svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 76">
      <ellipse cx="36" cy="68" rx="18" ry="4.5" fill="rgba(0,0,0,0.5)"/>
      <rect x="25" y="55" width="7" height="11" rx="2" fill="#451a03" stroke="#1c1917" stroke-width="1.4"/>
      <rect x="38" y="55" width="7" height="11" rx="2" fill="#451a03" stroke="#1c1917" stroke-width="1.4"/>
      <rect x="16" y="18" width="8.5" height="23" rx="2.5" fill="#78350f" stroke="#451a03" stroke-width="1.6" transform="rotate(-18 20 28)"/>
      <line x1="15" y1="12" x2="19" y2="21" stroke="#fef08a" stroke-width="2.3"/>
      <line x1="19" y1="11" x2="22" y2="20" stroke="#ff7a00" stroke-width="2.3"/>
      <path d="M20 27c0-11 7-19 15-19s14 8 14 19v31H20z" fill="#15803d" stroke="#052e16" stroke-width="2.2"/>
      <path d="M24 36h21v20H24z" fill="#166534"/>
      <path d="M24 54h21" stroke="#facc15" stroke-width="2.2"/>
      <rect x="24" y="42" width="21" height="5" fill="#78350f" stroke="#451a03" stroke-width="1"/>
      <rect x="32.5" y="42" width="4.5" height="5" fill="#facc15"/>
      <circle cx="36" cy="25" r="7.5" fill="#fed7aa" stroke="#7c2d12" stroke-width="1.2"/>
      <circle cx="39" cy="24" r="1.7" fill="#0f172a"/>
      <path d="M23 21l13-13 12 13-5 2c-5-2-10-2-15 0z" fill="#14532d" stroke="#052e16" stroke-width="1.6"/>
      <path d="M48 11c15 15 15 35 0 50" fill="none" stroke="#f59e0b" stroke-width="4.8" stroke-linecap="round"/>
      <path d="M48 13c12 13 12 33 0 46" fill="none" stroke="#fef08a" stroke-width="1.5"/>
      <line x1="48" y1="12" x2="48" y2="60" stroke="#f8fafc" stroke-width="1.6"/>
      <line x1="36" y1="36" x2="68" y2="36" stroke="#fef08a" stroke-width="2.8"/>
      <polygon points="74,36 64,30.5 64,41.5" fill="#f8fafc" stroke="#0f172a" stroke-width="1.2"/>
    </svg>`),

    // Dragón Ancestral evolucionado con placas doradas, alas nervadas y aliento ígneo
    dragon: svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 72">
      <ellipse cx="44" cy="64" rx="23" ry="5" fill="rgba(0,0,0,0.5)"/>
      <path d="M37 29L10 6l7 23-10 4 22 7z" fill="#ff7a00" stroke="#7c2d12" stroke-width="2"/>
      <path d="M18 14l15 15M14 23l17 8" stroke="#fef08a" stroke-width="1.3" opacity="0.75"/>
      <path d="M45 27L67 5l-4 20 11 4-18 7z" fill="#ea580c" stroke="#7c2d12" stroke-width="2"/>
      <path d="M8 48c10 5 19 3 26-4l18 2c5 6-6 14-20 12-9-1-17-4-24-10z" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.2"/>
      <path d="M33 50c5 2.5 12 2.5 17-1" stroke="#facc15" stroke-width="2.4" fill="none"/>
      <path d="M43 22h20l10 7-6 8H45z" fill="#b91c1c" stroke="#450a0a" stroke-width="2.2"/>
      <path d="M46 22l-5-12 10 9zm9 0l-2-12 8 10z" fill="#facc15" stroke="#78350f" stroke-width="1"/>
      <circle cx="59" cy="28" r="2.6" fill="#fef08a"/><circle cx="59.7" cy="28" r="1.1" fill="#7f1d1d"/>
      <path d="M70 31l14-5-6 8z" fill="#ffbf00"/>
    </svg>`),

    // Orco Señor de la Guerra evolucionado con yelmo cornudo, coraza de hierro y hacha rúnica
    enemy: svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 76">
      <ellipse cx="38" cy="68" rx="19" ry="4.5" fill="rgba(0,0,0,0.55)"/>
      <rect x="25" y="54" width="8.5" height="11" rx="2" fill="#27272a" stroke="#09090b" stroke-width="1.5"/>
      <rect x="42.5" y="54" width="8.5" height="11" rx="2" fill="#27272a" stroke="#09090b" stroke-width="1.5"/>
      <rect x="21" y="27" width="34" height="31" rx="7" fill="#3f6212" stroke="#1a2e05" stroke-width="2.4"/>
      <path d="M24 31h28l-3 14H27z" fill="#3f3f46" stroke="#09090b" stroke-width="1.6"/>
      <rect x="21" y="45" width="34" height="5" fill="#451a03" stroke="#09090b" stroke-width="1.2"/>
      <circle cx="38" cy="47.5" r="3.2" fill="#e2e8f0" stroke="#09090b" stroke-width="1"/>
      <path d="M12 30l10-8 5 12-12 2z" fill="#52525b" stroke="#09090b" stroke-width="1.8"/>
      <path d="M64 30l-10-8-5 12 12 2z" fill="#52525b" stroke="#09090b" stroke-width="1.8"/>
      <circle cx="38" cy="19" r="12" fill="#65a30d" stroke="#1a2e05" stroke-width="2.4"/>
      <path d="M25 14l-9-11 12 7zm26 0l9-11-12 7z" fill="#f8fafc" stroke="#334155" stroke-width="1.2"/>
      <circle cx="33" cy="18" r="2.6" fill="#ef4444"/><circle cx="43" cy="18" r="2.6" fill="#ef4444"/>
      <path d="M29 26.5h18" stroke="#1a2e05" stroke-width="2.6"/>
      <polygon points="30,26.5 32.5,20 35,26.5" fill="#fef9c3"/><polygon points="41,26.5 43.5,20 46,26.5" fill="#fef9c3"/>
      <line x1="14" y1="10" x2="14" y2="60" stroke="#78350f" stroke-width="3.6"/>
      <path d="M14 13l-12-6v19l12-6z" fill="#e2e8f0" stroke="#09090b" stroke-width="1.6"/>
      <path d="M14 15l9-4v15l-9-4z" fill="#94a3b8" stroke="#09090b" stroke-width="1.6"/>
      <path d="M3 10l3.5 6-3.5 6" stroke="#dc2626" stroke-width="2" fill="none"/>
    </svg>`),

    // Ciudadela Real limpia (16-bit RPG) con ladrillos 3D alternados, torres y estandarte en la cima
    castle: svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 240">
      <!-- Torreón central + techo + bandera arriba -->
      <line x1="50" y1="4" x2="50" y2="26" stroke="#facc15" stroke-width="2.8"/>
      <polygon points="50,5 76,12 50,19" fill="#ff4000" stroke="#facc15" stroke-width="1.2"/>
      <polygon points="24,42 50,20 76,42" fill="#b45309" stroke="#0f172a" stroke-width="2.2"/>
      <rect x="28" y="42" width="44" height="30" fill="#64748b" stroke="#0f172a" stroke-width="2.2"/>
      <!-- Muralla principal con ladrillos 3D escalonados -->
      <rect x="8" y="64" width="84" height="168" rx="3" fill="#475569" stroke="#0f172a" stroke-width="3"/>
      <g fill="#64748b" stroke="#334155" stroke-width="1.2">
        <rect x="11" y="68" width="24" height="14"/><rect x="37" y="68" width="24" height="14"/><rect x="63" y="68" width="26" height="14"/>
        <rect x="11" y="84" width="14" height="14"/><rect x="27" y="84" width="24" height="14"/><rect x="53" y="84" width="24" height="14"/><rect x="79" y="84" width="10" height="14"/>
        <rect x="11" y="100" width="24" height="14"/><rect x="37" y="100" width="24" height="14"/><rect x="63" y="100" width="26" height="14"/>
        <rect x="11" y="116" width="14" height="14"/><rect x="27" y="116" width="24" height="14"/><rect x="53" y="116" width="24" height="14"/><rect x="79" y="116" width="10" height="14"/>
        <rect x="11" y="132" width="24" height="14"/><rect x="37" y="132" width="24" height="14"/><rect x="63" y="132" width="26" height="14"/>
      </g>
      <!-- Almenas -->
      <rect x="6" y="50" width="18" height="16" fill="#94a3b8" stroke="#0f172a" stroke-width="2.2"/>
      <rect x="41" y="50" width="18" height="16" fill="#94a3b8" stroke="#0f172a" stroke-width="2.2"/>
      <rect x="76" y="50" width="18" height="16" fill="#94a3b8" stroke="#0f172a" stroke-width="2.2"/>
      <!-- Ventanales iluminados -->
      <path d="M22 106v-12a6 6 0 0 1 12 0v12z" fill="#fef08a" stroke="#0f172a" stroke-width="1.8"/>
      <path d="M66 106v-12a6 6 0 0 1 12 0v12z" fill="#fef08a" stroke="#0f172a" stroke-width="1.8"/>
      <!-- Portón con rastrillo -->
      <path d="M26 232V158c0-18 48-18 48 0v74z" fill="#451a03" stroke="#facc15" stroke-width="3"/>
      <g stroke="#cbd5e1" stroke-width="2.2">
        <line x1="38" y1="149" x2="38" y2="232"/><line x1="50" y1="145" x2="50" y2="232"/><line x1="62" y1="149" x2="62" y2="232"/>
        <line x1="26" y1="176" x2="74" y2="176"/><line x1="26" y1="204" x2="74" y2="204"/>
      </g>
    </svg>`),

    // Ciudadela Oscura de Obsidiana (estilo Castlevania / Mega Drive, sin cara fea)
    fortress: svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 240">
      <!-- Aguja central con bandera oscura en la cima -->
      <line x1="50" y1="4" x2="50" y2="28" stroke="#ef4444" stroke-width="2.5"/>
      <polygon points="50,5 24,12 50,19" fill="#991b1b" stroke="#ef4444" stroke-width="1.2"/>
      <polygon points="32,62 50,16 68,62" fill="#27272a" stroke="#09090b" stroke-width="2.5"/>
      <!-- Torres laterales -->
      <polygon points="6,64 18,30 30,64" fill="#3f3f46" stroke="#09090b" stroke-width="2.2"/>
      <polygon points="70,64 82,30 94,64" fill="#3f3f46" stroke="#09090b" stroke-width="2.2"/>
      <!-- Muralla de obsidiana con ladrillos 3D y vetas de lava -->
      <rect x="8" y="64" width="84" height="168" rx="3" fill="#18181b" stroke="#09090b" stroke-width="3"/>
      <g fill="#27272a" stroke="#09090b" stroke-width="1.3">
        <rect x="11" y="68" width="24" height="14"/><rect x="37" y="68" width="24" height="14"/><rect x="63" y="68" width="26" height="14"/>
        <rect x="11" y="84" width="14" height="14"/><rect x="27" y="84" width="24" height="14"/><rect x="53" y="84" width="24" height="14"/><rect x="79" y="84" width="10" height="14"/>
        <rect x="11" y="100" width="24" height="14"/><rect x="37" y="100" width="24" height="14"/><rect x="63" y="100" width="26" height="14"/>
        <rect x="11" y="116" width="14" height="14"/><rect x="27" y="116" width="24" height="14"/><rect x="53" y="116" width="24" height="14"/><rect x="79" y="116" width="10" height="14"/>
        <rect x="11" y="132" width="24" height="14"/><rect x="37" y="132" width="24" height="14"/><rect x="63" y="132" width="26" height="14"/>
      </g>
      <!-- Ventanas góticas con fulgor de magma -->
      <path d="M22 110v-14l6-8 6 8v14z" fill="#ef4444" stroke="#09090b" stroke-width="1.8"/>
      <path d="M66 110v-14l6-8 6 8v14z" fill="#ef4444" stroke="#09090b" stroke-width="1.8"/>
      <path d="M44 90v-14l6-8 6 8v14z" fill="#ff7a00" stroke="#09090b" stroke-width="1.8"/>
      <!-- Portal infernal con barrotes de hierro -->
      <path d="M26 232V158c0-18 48-18 48 0v74z" fill="#450a0a" stroke="#ef4444" stroke-width="3"/>
      <g stroke="#52525b" stroke-width="2.6">
        <line x1="38" y1="149" x2="38" y2="232"/><line x1="50" y1="145" x2="50" y2="232"/><line x1="62" y1="149" x2="62" y2="232"/>
      </g>
    </svg>`),
  };
}
