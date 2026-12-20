let svgUid = 0;

function nextId(prefix) {
  svgUid += 1;
  return `${prefix}-${svgUid}`;
}

function escapeXml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function starPath(cx, cy, outerR, innerR, points = 8) {
  const cmds = [];
  for (let i = 0; i < points * 2; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    cmds.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  cmds.push('Z');
  return cmds.join(' ');
}

function rayLines(cx, cy, r1, r2, count, stroke, width = 1.6, opacity = 0.8) {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const a = (i * Math.PI * 2) / count;
    const x1 = (cx + Math.cos(a) * r1).toFixed(1);
    const y1 = (cy + Math.sin(a) * r1).toFixed(1);
    const x2 = (cx + Math.cos(a) * r2).toFixed(1);
    const y2 = (cy + Math.sin(a) * r2).toFixed(1);
    out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}"/>`;
  }
  return out;
}

function infinityPath(cx, cy, w, h) {
  return `M${cx} ${cy} C${cx - w * 0.45} ${cy - h} ${cx - w} ${cy - h * 0.25} ${cx - w} ${cy} C${cx - w} ${cy + h * 0.25} ${cx - w * 0.45} ${cy + h} ${cx} ${cy} C${cx + w * 0.45} ${cy - h} ${cx + w} ${cy - h * 0.25} ${cx + w} ${cy} C${cx + w} ${cy + h * 0.25} ${cx + w * 0.45} ${cy + h} ${cx} ${cy} Z`;
}

function renderSymbol(id, gold, light) {
  const g = gold;
  const f = 'rgba(248, 250, 252, 0.9)';
  const s = 'rgba(255, 255, 255, 0.22)';

  switch (id) {
    case 0: // 愚者：懸崖、朝陽、飛鳥、玫瑰星
      return `
        <circle cx="152" cy="116" r="24" fill="${g}" opacity="0.92"/>
        ${rayLines(152, 116, 28, 40, 12, g, 1.8, 0.7)}
        <path d="M48 258 L98 206 L132 232 L114 258 Z" fill="${light}" stroke="${g}" stroke-width="2"/>
        <path d="M132 232 L166 196 L192 222 L192 258 L114 258 Z" fill="rgba(15,23,42,0.55)" stroke="${g}" stroke-width="1.6"/>
        <path d="M98 182 Q120 156 144 166" fill="none" stroke="${f}" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="104" cy="146" r="5" fill="${f}"/>
        <path d="M62 126 Q70 116 78 126 Q86 116 94 126" fill="none" stroke="${f}" stroke-width="2" stroke-linecap="round"/>
        <path d="${starPath(120, 96, 8, 3, 4)}" fill="${f}"/>
        <circle cx="96" cy="204" r="6" fill="none" stroke="${f}" stroke-width="2"/>`;

    case 1: // 魔術師：無限符號與四元素聖物
      return `
        <path d="${infinityPath(120, 108, 34, 24)}" fill="none" stroke="${g}" stroke-width="2.8"/>
        <circle cx="120" cy="176" r="52" fill="${s}" stroke="${g}" stroke-width="1.6"/>
        <line x1="120" y1="126" x2="120" y2="226" stroke="${g}" stroke-width="2.6" stroke-linecap="round"/>
        <polygon points="120,122 114,136 126,136" fill="${f}"/>
        <!-- 四元素符號：杖、杯、劍、幣 -->
        <line x1="88" y1="148" x2="88" y2="178" stroke="${g}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="88" cy="145" r="4" fill="${f}"/>
        <path d="M144 150 H160 L156 168 Q152 174 148 168 Z" fill="none" stroke="${f}" stroke-width="2.2"/>
        <line x1="152" y1="171" x2="152" y2="180" stroke="${f}" stroke-width="2"/>
        <line x1="88" y1="194" x2="88" y2="220" stroke="${f}" stroke-width="2.2"/>
        <line x1="80" y1="202" x2="96" y2="202" stroke="${g}" stroke-width="2.4"/>
        <circle cx="152" cy="206" r="11" fill="none" stroke="${g}" stroke-width="2.2"/>
        <path d="${starPath(152, 206, 7, 2.8, 5)}" fill="${g}" opacity="0.85"/>`;

    case 2: // 女祭司：黑白雙柱與新月紗幔
      return `
        <rect x="64" y="106" width="24" height="142" rx="3" fill="rgba(15,23,42,0.88)" stroke="${g}" stroke-width="2"/>
        <rect x="152" y="106" width="24" height="142" rx="3" fill="rgba(226,232,240,0.88)" stroke="${g}" stroke-width="2"/>
        <text x="76" y="138" text-anchor="middle" fill="${g}" font-size="14" font-weight="700">B</text>
        <text x="164" y="138" text-anchor="middle" fill="#1e293b" font-size="14" font-weight="700">J</text>
        <path d="M88 124 Q120 156 152 124" fill="none" stroke="${g}" stroke-width="1.8"/>
        <path d="M120 132 m-26 0 a26 26 0 1 0 52 0 a20 20 0 1 1 -52 0" fill="${f}"/>
        <circle cx="120" cy="186" r="19" fill="none" stroke="${g}" stroke-width="2.2"/>
        <line x1="120" y1="164" x2="120" y2="208" stroke="${f}" stroke-width="2.2"/>
        <line x1="100" y1="186" x2="140" y2="186" stroke="${f}" stroke-width="2.2"/>
        <path d="M88 228 Q120 218 152 228 L152 248 L88 248 Z" fill="rgba(56,189,248,0.22)"/>`;

    case 3: // 皇后：星冠、金星符號與麥穗
      return `
        <path d="M92 126 L102 104 L120 120 L138 104 L148 126 Z" fill="none" stroke="${g}" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="102" cy="102" r="3" fill="${f}"/>
        <circle cx="120" cy="94" r="3.5" fill="${f}"/>
        <circle cx="138" cy="102" r="3" fill="${f}"/>
        <circle cx="120" cy="164" r="30" fill="${s}" stroke="${g}" stroke-width="3"/>
        <line x1="120" y1="194" x2="120" y2="236" stroke="${g}" stroke-width="3" stroke-linecap="round"/>
        <line x1="102" y1="216" x2="138" y2="216" stroke="${g}" stroke-width="3" stroke-linecap="round"/>
        <path d="M72 226 Q62 184 82 150" fill="none" stroke="${g}" stroke-width="2.2"/>
        <path d="M168 226 Q178 184 158 150" fill="none" stroke="${g}" stroke-width="2.2"/>
        <ellipse cx="69" cy="176" rx="5" ry="9" transform="rotate(-18 69 176)" fill="${g}" opacity="0.8"/>
        <ellipse cx="171" cy="176" rx="5" ry="9" transform="rotate(18 171 176)" fill="${g}" opacity="0.8"/>
        <ellipse cx="75" cy="158" rx="4.5" ry="8" transform="rotate(-12 75 158)" fill="${f}" opacity="0.75"/>
        <ellipse cx="165" cy="158" rx="4.5" ry="8" transform="rotate(12 165 158)" fill="${f}" opacity="0.75"/>`;

    case 4: // 皇帝：王座、權杖與生命之鑰
      return `
        <polygon points="120,96 174,174 120,248 66,174" fill="${s}" stroke="${g}" stroke-width="2.2"/>
        <rect x="78" y="138" width="84" height="86" rx="6" fill="rgba(15,23,42,0.55)" stroke="${g}" stroke-width="2.2"/>
        <circle cx="120" cy="160" r="14" fill="none" stroke="${g}" stroke-width="3"/>
        <line x1="120" y1="174" x2="120" y2="214" stroke="${g}" stroke-width="3" stroke-linecap="round"/>
        <line x1="104" y1="188" x2="136" y2="188" stroke="${g}" stroke-width="3" stroke-linecap="round"/>
        <path d="M74 134 Q66 116 82 114" fill="none" stroke="${f}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M166 134 Q174 116 158 114" fill="none" stroke="${f}" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="120" cy="116" r="6" fill="${g}"/>`;

    case 5: // 教皇：三重冠與交叉聖鑰
      return `
        <path d="M98 140 L120 96 L142 140 Z" fill="${s}" stroke="${g}" stroke-width="2.4" stroke-linejoin="round"/>
        <line x1="105" y1="126" x2="135" y2="126" stroke="${g}" stroke-width="2"/>
        <line x1="112" y1="112" x2="128" y2="112" stroke="${g}" stroke-width="2"/>
        <circle cx="120" cy="92" r="4" fill="${f}"/>
        <line x1="90" y1="226" x2="152" y2="162" stroke="${g}" stroke-width="3.6" stroke-linecap="round"/>
        <line x1="150" y1="226" x2="88" y2="162" stroke="${f}" stroke-width="3.6" stroke-linecap="round"/>
        <circle cx="86" cy="230" r="9" fill="none" stroke="${g}" stroke-width="2.8"/>
        <circle cx="154" cy="230" r="9" fill="none" stroke="${f}" stroke-width="2.8"/>
        <path d="M148 164 L158 174 M140 172 L148 180" stroke="${g}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M92 164 L82 174 M100 172 L92 180" stroke="${f}" stroke-width="2.6" stroke-linecap="round"/>`;

    case 6: // 戀人：日輪、雙環交疊與愛火
      return `
        <circle cx="120" cy="116" r="21" fill="${g}" opacity="0.9"/>
        ${rayLines(120, 116, 25, 36, 12, g, 1.6, 0.75)}
        <circle cx="102" cy="184" r="32" fill="rgba(244,114,182,0.18)" stroke="${f}" stroke-width="2.4"/>
        <circle cx="138" cy="184" r="32" fill="rgba(129,140,248,0.22)" stroke="${g}" stroke-width="2.4"/>
        <path d="M120 198 C102 182 104 166 114 166 C118 166 120 170 120 170 C120 170 122 166 126 166 C136 166 138 182 120 198 Z" fill="${g}"/>
        <path d="M68 242 L120 218 L172 242" fill="none" stroke="${g}" stroke-width="2" opacity="0.8"/>`;

    case 7: // 戰車：星穹華蓋與雙翼車輪
      return `
        <path d="M68 126 Q120 96 172 126 L166 144 H74 Z" fill="${s}" stroke="${g}" stroke-width="2"/>
        <path d="${starPath(94, 122, 5, 2, 5)}" fill="${f}"/>
        <path d="${starPath(120, 112, 6, 2.4, 5)}" fill="${g}"/>
        <path d="${starPath(146, 122, 5, 2, 5)}" fill="${f}"/>
        <rect x="86" y="152" width="68" height="72" rx="6" fill="rgba(15,23,42,0.55)" stroke="${g}" stroke-width="2.4"/>
        <path d="M86 170 Q120 186 154 170" fill="none" stroke="${g}" stroke-width="2"/>
        <circle cx="120" cy="198" r="14" fill="none" stroke="${f}" stroke-width="2"/>
        <path d="M62 204 Q74 186 86 198 Q74 214 62 204 Z" fill="${f}" opacity="0.85"/>
        <path d="M178 204 Q166 186 154 198 Q166 214 178 204 Z" fill="${g}" opacity="0.9"/>
        <circle cx="96" cy="238" r="12" fill="none" stroke="${g}" stroke-width="2.6"/>
        <circle cx="144" cy="238" r="12" fill="none" stroke="${g}" stroke-width="2.6"/>`;

    case 8: // 力量：無限光環與金色盾徽
      return `
        <path d="${infinityPath(120, 114, 34, 22)}" fill="none" stroke="${g}" stroke-width="2.8"/>
        <circle cx="120" cy="182" r="46" fill="${s}" stroke="${g}" stroke-width="2.2"/>
        <circle cx="120" cy="182" r="35" fill="none" stroke="${g}" stroke-width="1.2" stroke-dasharray="4 4"/>
        <path d="M120 148 C142 152 150 176 138 200 C130 212 110 212 102 200 C90 176 98 152 120 148 Z" fill="rgba(251,191,36,0.22)" stroke="${f}" stroke-width="2.2"/>
        <path d="M108 176 Q120 166 132 176 M112 192 Q120 200 128 192" fill="none" stroke="${g}" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="112" cy="182" r="2.6" fill="${f}"/>
        <circle cx="128" cy="182" r="2.6" fill="${f}"/>`;

    case 9: // 隱者：六芒星提燈與山巔
      return `
        <path d="M120 96 V126" stroke="${g}" stroke-width="2.6" stroke-linecap="round"/>
        <polygon points="104,132 136,132 144,178 96,178" fill="rgba(253,224,71,0.16)" stroke="${g}" stroke-width="2.4" stroke-linejoin="round"/>
        <line x1="94" y1="178" x2="146" y2="178" stroke="${g}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="120" cy="155" r="26" fill="${g}" opacity="0.22"/>
        <polygon points="120,139 133,163 107,163" fill="none" stroke="${f}" stroke-width="2"/>
        <polygon points="120,171 133,147 107,147" fill="none" stroke="${f}" stroke-width="2"/>
        <path d="M54 248 L98 202 L124 226 L154 198 L186 248 Z" fill="rgba(15,23,42,0.55)" stroke="${g}" stroke-width="1.8"/>`;

    case 10: // 命運之輪：八輻星輪
      return `
        <circle cx="120" cy="176" r="62" fill="${s}" stroke="${g}" stroke-width="3"/>
        <circle cx="120" cy="176" r="46" fill="none" stroke="${f}" stroke-width="1.8"/>
        <circle cx="120" cy="176" r="14" fill="${g}" opacity="0.85"/>
        ${rayLines(120, 176, 14, 62, 8, g, 2.4, 0.95)}
        <path d="${starPath(64, 114, 6, 2.4, 4)}" fill="${f}"/>
        <path d="${starPath(176, 114, 6, 2.4, 4)}" fill="${f}"/>
        <path d="${starPath(64, 238, 6, 2.4, 4)}" fill="${f}"/>
        <path d="${starPath(176, 238, 6, 2.4, 4)}" fill="${f}"/>`;

    case 11: // 正義：寶劍與天秤
      return `
        <line x1="120" y1="96" x2="120" y2="232" stroke="${f}" stroke-width="3.2" stroke-linecap="round"/>
        <polygon points="120,88 113,104 127,104" fill="${f}"/>
        <line x1="100" y1="196" x2="140" y2="196" stroke="${g}" stroke-width="3.6" stroke-linecap="round"/>
        <circle cx="120" cy="236" r="6" fill="${g}"/>
        <line x1="68" y1="138" x2="172" y2="138" stroke="${g}" stroke-width="3" stroke-linecap="round"/>
        <path d="M76 138 L62 178 H90 Z" fill="none" stroke="${g}" stroke-width="1.8"/>
        <path d="M58 178 Q76 196 94 178 Z" fill="${g}" opacity="0.85"/>
        <path d="M164 138 L150 178 H178 Z" fill="none" stroke="${g}" stroke-width="1.8"/>
        <path d="M146 178 Q164 196 182 178 Z" fill="${g}" opacity="0.85"/>`;

    case 12: // 倒吊人：倒三角與光環
      return `
        <line x1="64" y1="112" x2="176" y2="112" stroke="${g}" stroke-width="4" stroke-linecap="round"/>
        <line x1="120" y1="112" x2="120" y2="148" stroke="${f}" stroke-width="2.6"/>
        <path d="M120 148 L92 184 L120 206 L148 184 Z" fill="${s}" stroke="${f}" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="120" cy="222" r="24" fill="${g}" opacity="0.24"/>
        <circle cx="120" cy="222" r="14" fill="none" stroke="${g}" stroke-width="2.6"/>
        ${rayLines(120, 222, 18, 28, 10, g, 1.5, 0.85)}
        <path d="M98 112 V242 M142 112 V242" stroke="${g}" stroke-width="1.4" opacity="0.35"/>`;

    case 13: // 死神：神秘白玫瑰與破曉朝陽
      return `
        <path d="M58 214 Q120 198 182 214" fill="none" stroke="${g}" stroke-width="2"/>
        <circle cx="120" cy="214" r="30" fill="${g}" opacity="0.22"/>
        <path d="M96 214 A24 24 0 0 1 144 214" fill="${g}" opacity="0.9"/>
        ${rayLines(120, 214, 28, 42, 7, g, 1.6, 0.7)}
        <!-- 白玫瑰徽記 -->
        <circle cx="120" cy="146" r="34" fill="rgba(15,23,42,0.55)" stroke="${g}" stroke-width="2"/>
        <path d="${starPath(120, 146, 26, 13, 5)}" fill="${f}" opacity="0.95"/>
        <circle cx="120" cy="146" r="10" fill="${g}"/>
        <path d="M62 232 Q120 222 178 232" fill="none" stroke="${f}" stroke-width="1.6" opacity="0.6"/>`;

    case 14: // 節制：雙聖杯與流動光之水
      return `
        <path d="M120 100 Q106 116 120 128 Q134 116 120 100 Z" fill="${g}"/>
        <path d="M74 146 H102 L96 168 Q88 176 80 168 Z" fill="none" stroke="${g}" stroke-width="2.6"/>
        <line x1="88" y1="173" x2="88" y2="188" stroke="${g}" stroke-width="2.4"/>
        <path d="M138 192 H166 L160 214 Q152 222 144 214 Z" fill="none" stroke="${g}" stroke-width="2.6"/>
        <line x1="152" y1="219" x2="152" y2="234" stroke="${g}" stroke-width="2.4"/>
        <path d="M98 158 C126 158 114 198 142 198" fill="none" stroke="${f}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M94 164 C118 164 110 206 146 206" fill="none" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round"/>
        <path d="M64 242 Q120 230 176 242" fill="none" stroke="${f}" stroke-width="1.8" opacity="0.7"/>`;

    case 15: // 惡魔：倒五芒星與鬆開的鎖鏈
      return `
        <circle cx="120" cy="148" r="46" fill="none" stroke="${g}" stroke-width="2.2"/>
        <polygon points="120,192 93,110 163,161 77,161 147,110" fill="none" stroke="${g}" stroke-width="2.2" stroke-linejoin="round"/>
        <ellipse cx="98" cy="222" rx="16" ry="9" transform="rotate(-18 98 222)" fill="none" stroke="${f}" stroke-width="2.8"/>
        <ellipse cx="142" cy="222" rx="16" ry="9" transform="rotate(18 142 222)" fill="none" stroke="${f}" stroke-width="2.8"/>
        <line x1="112" y1="218" x2="128" y2="218" stroke="${g}" stroke-width="2" stroke-dasharray="3 3"/>
        <path d="M120 88 Q108 100 120 110 Q132 100 120 88 Z" fill="${f}"/>`;

    case 16: // 高塔：石塔、王冠與金光閃電
      return `
        <path d="M94 248 L100 144 H140 L146 248 Z" fill="rgba(15,23,42,0.72)" stroke="${g}" stroke-width="2.4"/>
        <rect x="108" y="164" width="10" height="16" rx="2" fill="${g}"/>
        <rect x="122" y="192" width="10" height="16" rx="2" fill="${g}"/>
        <!-- 飛落的王冠 -->
        <path d="M122 108 L134 94 L144 108 L156 96 L158 118 L120 122 Z" fill="${g}" opacity="0.92"/>
        <!-- 閃電 -->
        <path d="M74 96 L104 128 L88 134 L126 168 L108 172 L138 206" fill="none" stroke="#fde047" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="72" cy="154" r="3" fill="${f}"/>
        <circle cx="164" cy="140" r="3.5" fill="${f}"/>
        <circle cx="170" cy="176" r="2.5" fill="${g}"/>`;

    case 17: // 星星：八芒主星、七顆群星與水波
      return `
        <path d="${starPath(120, 140, 38, 12, 8)}" fill="${g}"/>
        <path d="${starPath(120, 140, 22, 7, 8)}" fill="${f}"/>
        <path d="${starPath(74, 114, 10, 3.5, 4)}" fill="${f}"/>
        <path d="${starPath(166, 114, 10, 3.5, 4)}" fill="${f}"/>
        <path d="${starPath(68, 166, 8, 2.8, 4)}" fill="${g}"/>
        <path d="${starPath(172, 166, 8, 2.8, 4)}" fill="${g}"/>
        <path d="${starPath(92, 184, 7, 2.5, 4)}" fill="${f}"/>
        <path d="${starPath(148, 184, 7, 2.5, 4)}" fill="${f}"/>
        <path d="M58 218 Q84 206 110 218 T162 218 T182 218" fill="none" stroke="#7dd3fc" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M58 234 Q84 222 110 234 T162 234 T182 234" fill="none" stroke="${f}" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>`;

    case 18: // 月亮：新月、雙塔與蜿蜒小徑
      return `
        <circle cx="120" cy="132" r="36" fill="${g}" opacity="0.16"/>
        <path d="M120 100 a32 32 0 1 0 26 52 a24 24 0 1 1 -26 -52" fill="${f}"/>
        ${rayLines(120, 132, 39, 46, 8, g, 1.5, 0.7)}
        <rect x="64" y="168" width="24" height="58" fill="rgba(15,23,42,0.75)" stroke="${g}" stroke-width="1.8"/>
        <rect x="152" y="168" width="24" height="58" fill="rgba(15,23,42,0.75)" stroke="${g}" stroke-width="1.8"/>
        <path d="M120 250 C102 230 138 216 120 198 C108 186 126 180 120 174" fill="none" stroke="${g}" stroke-width="3" stroke-linecap="round"/>
        <path d="M60 236 Q120 226 180 236" fill="none" stroke="#7dd3fc" stroke-width="1.8" opacity="0.65"/>`;

    case 19: // 太陽：熾盛日輪與向日葵
      return `
        <circle cx="120" cy="148" r="38" fill="${g}"/>
        <circle cx="120" cy="148" r="28" fill="#fef08a"/>
        ${rayLines(120, 148, 43, 62, 16, g, 2.4, 0.95)}
        ${rayLines(120, 148, 43, 53, 16, f, 1.4, 0.8)}
        <path d="M60 224 Q90 212 120 224 T180 224" fill="none" stroke="${g}" stroke-width="2"/>
        <circle cx="92" cy="234" r="10" fill="#ca8a04" stroke="${f}" stroke-width="1.8"/>
        <circle cx="120" cy="228" r="12" fill="#ca8a04" stroke="${f}" stroke-width="1.8"/>
        <circle cx="148" cy="234" r="10" fill="#ca8a04" stroke="${f}" stroke-width="1.8"/>`;

    case 20: // 審判：覺醒號角與光之雙翼
      return `
        <path d="M64 136 Q96 106 120 144 Q144 106 176 136 Q148 156 120 156 Q92 156 64 136 Z" fill="${s}" stroke="${f}" stroke-width="2"/>
        <path d="M120 98 V162" stroke="${g}" stroke-width="3"/>
        <polygon points="104,162 136,162 146,192 94,192" fill="rgba(250,204,21,0.22)" stroke="${g}" stroke-width="2.4" stroke-linejoin="round"/>
        <line x1="120" y1="192" x2="120" y2="232" stroke="${g}" stroke-width="2.2"/>
        <line x1="102" y1="210" x2="138" y2="210" stroke="${f}" stroke-width="2.2"/>
        <circle cx="120" cy="210" r="18" fill="none" stroke="${g}" stroke-width="1.4" stroke-dasharray="4 4"/>
        <path d="M72 238 Q120 224 168 238" fill="none" stroke="${f}" stroke-width="1.8" opacity="0.75"/>`;

    case 21: // 世界：桂冠花環與四角星輝
    default:
      return `
        <ellipse cx="120" cy="176" rx="52" ry="68" fill="${s}" stroke="${g}" stroke-width="5"/>
        <ellipse cx="120" cy="176" rx="44" ry="60" fill="none" stroke="${f}" stroke-width="1.6" stroke-dasharray="6 5"/>
        <path d="${infinityPath(120, 108, 18, 9)}" fill="none" stroke="${f}" stroke-width="2.2"/>
        <path d="${infinityPath(120, 244, 18, 9)}" fill="none" stroke="${f}" stroke-width="2.2"/>
        <path d="${starPath(120, 176, 28, 9, 4)}" fill="${g}"/>
        <circle cx="120" cy="176" r="7" fill="${f}"/>
        <path d="${starPath(62, 106, 6, 2.2, 4)}" fill="${g}"/>
        <path d="${starPath(178, 106, 6, 2.2, 4)}" fill="${g}"/>
        <path d="${starPath(62, 246, 6, 2.2, 4)}" fill="${g}"/>
        <path d="${starPath(178, 246, 6, 2.2, 4)}" fill="${g}"/>`;
  }
}

export function renderCardBackSVG() {
  const bgId = nextId('tback-bg');
  const goldId = nextId('tback-gold');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 380" class="tarot-svg" role="img" aria-label="塔羅牌背">
  <defs>
    <linearGradient id="${bgId}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="50%" stop-color="#1e1b4b"/>
      <stop offset="100%" stop-color="#0c1222"/>
    </linearGradient>
    <linearGradient id="${goldId}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f5d061"/>
      <stop offset="50%" stop-color="#d4af37"/>
      <stop offset="100%" stop-color="#b8860b"/>
    </linearGradient>
  </defs>
  <rect x="2" y="2" width="236" height="376" rx="18" fill="url(#${bgId})" stroke="url(#${goldId})" stroke-width="4"/>
  <rect x="13" y="13" width="214" height="354" rx="12" fill="none" stroke="url(#${goldId})" stroke-width="1.5" opacity="0.88"/>
  <rect x="21" y="21" width="198" height="338" rx="8" fill="none" stroke="url(#${goldId})" stroke-width="0.9" stroke-dasharray="4 4" opacity="0.6"/>
  <!-- Corners -->
  <circle cx="32" cy="32" r="4" fill="#f5d061"/>
  <circle cx="208" cy="32" r="4" fill="#f5d061"/>
  <circle cx="32" cy="348" r="4" fill="#f5d061"/>
  <circle cx="208" cy="348" r="4" fill="#f5d061"/>
  <!-- Top & bottom crescents -->
  <path d="M120 48 a16 16 0 1 0 18 24 a12 12 0 1 1 -18 -24" fill="url(#${goldId})" opacity="0.92"/>
  <path d="M120 332 a16 16 0 1 1 18 -24 a12 12 0 1 0 -18 24" fill="url(#${goldId})" opacity="0.92"/>
  <!-- Center celestial mandala -->
  <circle cx="120" cy="190" r="66" fill="none" stroke="url(#${goldId})" stroke-width="1.8" opacity="0.85"/>
  <circle cx="120" cy="190" r="54" fill="none" stroke="#818cf8" stroke-width="1" stroke-dasharray="3 4" opacity="0.75"/>
  ${rayLines(120, 190, 44, 65, 16, '#f5d061', 1.2, 0.7)}
  <path d="${starPath(120, 190, 44, 14, 8)}" fill="url(#${goldId})"/>
  <path d="${starPath(120, 190, 24, 8, 8)}" fill="#1e1b4b"/>
  <circle cx="120" cy="190" r="7" fill="#fef08a"/>
  <!-- Starfield -->
  <circle cx="52" cy="88" r="2" fill="#e2e8f0" opacity="0.8"/>
  <circle cx="188" cy="96" r="1.8" fill="#fde047" opacity="0.85"/>
  <circle cx="46" cy="284" r="1.8" fill="#fde047" opacity="0.8"/>
  <circle cx="192" cy="286" r="2" fill="#e2e8f0" opacity="0.8"/>
  <path d="${starPath(62, 134, 6, 2, 4)}" fill="#f5d061" opacity="0.7"/>
  <path d="${starPath(178, 246, 6, 2, 4)}" fill="#f5d061" opacity="0.7"/>
</svg>`;
}

export function renderCardFrontSVG(card, { reversed = false } = {}) {
  const [darkHex, lightHex, goldHex] = card.palette;
  const bgId = nextId(`tf-${card.id}-bg`);
  const goldId = nextId(`tf-${card.id}-gold`);
  const clipId = nextId(`tf-${card.id}-clip`);
  const glowId = nextId(`tf-${card.id}-glow`);

  const artTransform = reversed ? ' transform="rotate(180 120 178)"' : '';
  const ariaLabel = `${card.zh} ${card.en}${reversed ? ' 逆位' : ' 正位'}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 380" class="tarot-svg" role="img" aria-label="${escapeXml(ariaLabel)}">
  <defs>
    <linearGradient id="${bgId}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${darkHex}"/>
      <stop offset="55%" stop-color="${lightHex}"/>
      <stop offset="100%" stop-color="${darkHex}"/>
    </linearGradient>
    <linearGradient id="${goldId}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fef08a"/>
      <stop offset="50%" stop-color="${goldHex}"/>
      <stop offset="100%" stop-color="#b8860b"/>
    </linearGradient>
    <radialGradient id="${glowId}" cx="50%" cy="46%" r="48%">
      <stop offset="0%" stop-color="${goldHex}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${goldHex}" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="${clipId}">
      <path d="M28 292 V108 Q28 46 120 46 Q212 46 212 108 V292 Z"/>
    </clipPath>
  </defs>

  <!-- Outer card frame -->
  <rect x="2" y="2" width="236" height="376" rx="18" fill="url(#${bgId})" stroke="url(#${goldId})" stroke-width="4"/>
  <rect x="11" y="11" width="218" height="358" rx="12" fill="none" stroke="url(#${goldId})" stroke-width="1.3" opacity="0.85"/>

  <!-- Inner arched illustration panel -->
  <path d="M28 292 V108 Q28 46 120 46 Q212 46 212 108 V292 Z" fill="url(#${glowId})" stroke="url(#${goldId})" stroke-width="1.8"/>
  <g clip-path="url(#${clipId})">
    <g${artTransform}>
      ${renderSymbol(card.id, goldHex, lightHex)}
    </g>
  </g>

  <!-- Top Roman numeral medallion -->
  <rect x="86" y="18" width="68" height="26" rx="13" fill="#0f172a" stroke="url(#${goldId})" stroke-width="1.6"/>
  <text x="120" y="36" text-anchor="middle" fill="#fef08a" font-family="Georgia, serif" font-size="14" font-weight="700" letter-spacing="1.5">${escapeXml(card.numeral)}</text>

  <!-- Bottom gilded title banner -->
  <rect x="22" y="302" width="196" height="58" rx="10" fill="rgba(15,23,42,0.88)" stroke="url(#${goldId})" stroke-width="1.5"/>
  <text x="120" y="328" text-anchor="middle" fill="#fef9c3" font-size="19" font-weight="700" letter-spacing="2">${escapeXml(card.zh)}</text>
  <text x="120" y="348" text-anchor="middle" fill="#cbd5e1" font-family="Georgia, serif" font-size="10.5" letter-spacing="1.4">${escapeXml(card.en.toUpperCase())}</text>

  <!-- Tiny corner sparkles -->
  <circle cx="24" cy="24" r="2.2" fill="#fde047" opacity="0.8"/>
  <circle cx="216" cy="24" r="2.2" fill="#fde047" opacity="0.8"/>
  ${reversed ? `<rect x="166" y="54" width="40" height="18" rx="9" fill="rgba(127,29,29,0.9)" stroke="#fca5a5" stroke-width="1"/><text x="186" y="67" text-anchor="middle" fill="#fecaca" font-size="10" font-weight="700">逆位</text>` : ''}
</svg>`;
}
