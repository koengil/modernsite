// Globo pontilhado da section "Network", desenhado em canvas, sem biblioteca.
//
// - Os continentes vêm de LAND, uma máscara gerada a partir dos contornos do
//   Natural Earth (land-110m, domínio público): uma grade de pontos a cada 1,8°,
//   em que cada bit diz se o ponto está em terra.
// - PLACES são pontos ILUSTRATIVOS, espalhados pelo mundo, com o nome da cidade
//   que aparece no rótulo. Não representam escritórios nem pessoas reais da
//   Modern; só Atlanta é a sede publicada.
// - As cores vêm dos tokens da página (--fg, --bg e o verde médio
//   --dark-line-strong), então o globo acompanha a paleta do tema, inclusive
//   quando a página troca de clara para escura com ele na tela (page-theme.js
//   avisa com o evento surface:change).
// - Gira devagar, só enquanto está na tela. Para quem pede movimento reduzido,
//   fica parado, com uma ligação já desenhada.
// Sem este arquivo, a área do globo mostra só o círculo de marcação.

const STEP = 1.8;
const ROWS = 100;
const LAND =
  "////8///j+//+H8v//wf8P///gf+B////APPgP///+AAAYD////8AAAYAH/7//4AAAMAAB/P/+AAAACAAABg//wAAAABAAAAAAQAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAADAAAAAAAAAAAAAAAQAAAAAAAcAAAAAAAAAAAAAAAYAAAAAAAPAAAAAAAAAAAAAAIAgAAAAAAAfAAAAAAAAAAAAAAAACAAAAAAAD8AAAAAAAAAAAAAAEACAAAAAAAA/gAAAAAAAAAAAAAD4AAAAAAAAAB/AAAAAAAAAAAAAAD+AAAAAAAAAAP+AAAAAPAAAAAAB4P8AAAAAAAAAAH/AAAAAH4AAAAAAf//gAAAAAAAAAA/+AAAAAfwAAAAAAf//gAAAAAAAAAAP/gAAAAP8AAAAAAH//8AAAAAAAAAAA/+AAAAA/4AAAAAAP//8AAAAAAAAAAA//AAAAAf/DAAAAAH//+AAAAAAAAAAAH//AAAAB/8MAAAAAP//4AAAAAAAAAAAH//AAAAD/8OAAAAAB//4AAAAAAAAAAAB//4AAAA//BgAAAAAH/8AAAAAAAAAAAAf//gAAAD//HAAAAAAP+4AAAAAAAAAAAB///gAAAD//hgAAAAAD8YAAAAAAAAAAAA///wAAAA//4QAAAAAAHEAAAAAAAAAAAAP///AAAAH//AAAAAAAAIQAAAAAAAAAAAA///+AAAAP/8AAAAAAAoAEAAAAAAAAAAAD///+AAAAf/8AAAAAAYADoAAAAAAAAAAAD///+AAAAf/8AAAAABAAB9IAAAAAAAAAAB///+AAAAP/+AAAAADAED8QAAAAAAAAAAAf//8AAAAP//gAAAABz2BYAAAAAAAAAAAAP//4AAAAD//8AAAAAY9AgAAAAAAAAAAAAB//4AAAAA///gAAAAMPoAAAAAAAAAAAAAAP/+AAAAAP//+AAAAHhwAAAAAAAAAAAAAAD//AAAAgP///gAAAGwMAAAAAAAAAAAAAAB/8AAAB/////4AAAAQCIAAAAAAAAAAAAAF/4AAAB/////8AAIAgAcAAAAAAAAAAAAAQ3wAAAD/////4ABgBECAAAAAAAAAAAAABAgAAAAf////4QAGAA4CAAAAAAAAAAAAAcAAAAAD/////wABwA/AQAAAAAAAAAAAAfAAAAAB/////fAA4AfgQAAAAAAAAAAAH8AAAAAA////+fwB8B+AgAAAAAAAAAAA8QDAAAAD////z/gH4PwAAAAAAAAAAAAPCDAAAAA////9/4D/P8AAAAAAAAAAAAPAcAAAAA////5/4P/v/iAAAAAAAAAAA+AAAAAAD////f2D////QAAAAAAAAAA/AIAAAAA////fw/////gAAAAAAAAAF/AQAAAAB///9+f////+AAAAAAAAABf/EAAAAAP////f/////AAAAAAAAAD//4AAAAAf/nD//////4QAAAAAAAA///AAAAAH/AB//////wQAAAAAAAH//+AAAAAf4EP/////8LwAAAAAAD///AAAAA4KD/7////8xgAAAAAA///4AAAAPAE/5////4wAAAAAAB///4AAAA8Dz/v////sEAAAAAAf//+AAAA+E4HP////8QAAAAAD///4AAAB6+Dv/////EAAAAAD///4AAAH/68/////4AAAAAB///zgAAf////////gAAAAB///4gAAP////////gAAAAP///wAAG///////+AAAAA//9/AADn///////hAAgB//38AAMR//////AwAID//DwAAQX/////4GABD/+HQAADn/////ggD7//DAQAHv/////zAf//woYAHv//////A//+mOCB3/////+f//////kgAAAAD//////4MAAAAB92zH4BwXwAABA74/AJ///+AHCPwAIf4AABx+AAPBAAO/gAAAAAv4QAAADeFAAAfAAAAAAAAAAAA";

// Pontos ilustrativos: [nome que aparece no rótulo, latitude, longitude].
const PLACES = [
  ["Atlanta", 33.75, -84.39], // a sede publicada
  ["New York", 40.71, -74.01],
  ["Chicago", 41.88, -87.63],
  ["San Francisco", 37.77, -122.42],
  ["Toronto", 43.65, -79.38],
  ["Mexico City", 19.43, -99.13],
  ["São Paulo", -23.55, -46.63],
  ["London", 51.51, -0.13],
  ["Paris", 48.86, 2.35],
  ["Frankfurt", 50.11, 8.68],
  ["Madrid", 40.42, -3.7],
  ["Stockholm", 59.33, 18.07],
  ["Dubai", 25.2, 55.27],
  ["Mumbai", 19.08, 72.88],
  ["Singapore", 1.35, 103.82],
  ["Hong Kong", 22.32, 114.17],
  ["Tokyo", 35.68, 139.69],
  ["Sydney", -33.87, 151.21],
  ["Johannesburg", -26.2, 28.05],
];

const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const TILT = 24 * RAD; // latitude no centro do disco
const START_LON = -45; // começa no Atlântico, com os EUA e a Europa à vista
const DEG_PER_SEC = 3; // uma volta a cada 2 minutos
const RADIUS_SHARE = 0.44; // raio do globo em relação à largura da área
const FADE_START = 0.64; // parte da altura visível em que o globo começa a sumir

// Tempos da ligação entre dois pontos, em ms.
const LINK_GROW = 900;
const LINK_HOLD = 4300;
const LINK_FADE = 500;
const LINK_GAP = 700;

// Quando a página troca de tema (page-theme.js), as cores mudam em 0,5s: o globo
// relê as cores a cada quadro por este tempo, um pouco maior, e segue lendo
// enquanto elas ainda estiverem mudando.
const THEME_MS = 700;

const toVector = (lat, lon) => {
  const phi = lat * RAD;
  const lambda = lon * RAD;
  return [Math.cos(phi) * Math.sin(lambda), Math.sin(phi), Math.cos(phi) * Math.cos(lambda)];
};

// Mesma grade do script que gerou LAND: uma linha de latitude a cada STEP graus
// e, em cada linha, um número de pontos proporcional ao cosseno da latitude.
const decodeLand = () => {
  const bytes = Uint8Array.from(atob(LAND), (char) => char.charCodeAt(0));
  const points = [];
  let bit = 0;
  for (let row = 0; row < ROWS; row++) {
    const lat = -90 + (row + 0.5) * STEP;
    const count = Math.max(1, Math.round((360 * Math.cos(lat * RAD)) / STEP));
    for (let i = 0; i < count; i++, bit++) {
      if (bytes[bit >> 3] & (0x80 >> (bit & 7))) points.push(...toVector(lat, -180 + ((i + 0.5) * 360) / count));
    }
  }
  return Float32Array.from(points);
};

const easeOut = (t) => 1 - (1 - t) ** 3;
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

for (const host of document.querySelectorAll("[data-globe]")) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) continue;
  host.append(canvas);

  const chips = [0, 1].map(() => {
    const chip = document.createElement("span");
    chip.className = "network__globe-chip";
    host.append(chip);
    return chip;
  });

  const land = decodeLand();
  const places = PLACES.map(([, lat, lon]) => toVector(lat, lon));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let size = 0;
  let visibleHeight = 0;
  let colors = { fg: "24, 36, 28", bg: "255, 255, 255", tint: "104, 123, 111" };
  let elapsed = 0;
  let link = null; // { a, b, start, fadeStart }
  let nextLinkAt = 500;

  // Lê uma cor de token e devolve "r, g, b", para aplicar a opacidade no canvas.
  const readColor = (styles, name, fallback) => {
    ctx.fillStyle = fallback;
    ctx.fillStyle = styles.getPropertyValue(name).trim() || fallback;
    const hex = /^#[0-9a-f]{6}$/i.test(ctx.fillStyle) ? ctx.fillStyle : fallback;
    return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ");
  };

  // As cores vêm dos tokens da superfície em que o globo está
  const readColors = () => {
    const styles = getComputedStyle(host);
    colors = {
      fg: readColor(styles, "--fg", "#18241c"),
      bg: readColor(styles, "--bg", "#ffffff"),
      // Verde médio da paleta, para o brilho e a sombra do disco
      tint: readColor(styles, "--dark-line-strong", "#687b6f"),
    };
  };

  // Projeção ortográfica: gira o globo em torno do eixo e inclina o polo.
  let sinLon = 0;
  let cosLon = 1;
  const sinTilt = Math.sin(TILT);
  const cosTilt = Math.cos(TILT);
  const project = (x, y, z, out) => {
    const x1 = x * cosLon - z * sinLon;
    const z1 = z * cosLon + x * sinLon;
    out[0] = x1;
    out[1] = y * cosTilt - z1 * sinTilt;
    out[2] = y * sinTilt + z1 * cosTilt;
    return out;
  };

  const draw = () => {
    if (!size) return;
    const radius = size * RADIUS_SHARE;
    const cx = size / 2;
    const cy = size / 2;
    const lon0 = (START_LON + (elapsed / 1000) * DEG_PER_SEC) * RAD;
    sinLon = Math.sin(lon0);
    cosLon = Math.cos(lon0);
    const p = [0, 0, 0];
    const { fg, bg, tint } = colors;

    ctx.clearRect(0, 0, size, size);

    // Brilho em volta do disco
    const glow = ctx.createRadialGradient(cx, cy, radius * 0.94, cx, cy, radius * 1.13);
    glow.addColorStop(0, `rgba(${tint}, 0.34)`);
    glow.addColorStop(1, `rgba(${tint}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.13, 0, TAU);
    ctx.fill();

    // Corpo do globo, um pouco mais escuro perto da borda
    ctx.fillStyle = `rgb(${bg})`;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.fill();
    const shade = ctx.createRadialGradient(cx, cy, radius * 0.55, cx, cy, radius);
    shade.addColorStop(0, `rgba(${tint}, 0)`);
    shade.addColorStop(1, `rgba(${tint}, 0.2)`);
    ctx.fillStyle = shade;
    ctx.fill();

    // Paralelos e meridianos a cada 30°, bem discretos
    ctx.strokeStyle = `rgba(${fg}, 0.07)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    const trace = (pointAt, from, to) => {
      let pen = false;
      for (let t = from; t <= to; t += 4) {
        const [vx, vy, vz] = pointAt(t);
        project(vx, vy, vz, p);
        if (p[2] <= 0) {
          pen = false;
          continue;
        }
        const sx = cx + radius * p[0];
        const sy = cy - radius * p[1];
        if (pen) ctx.lineTo(sx, sy);
        else ctx.moveTo(sx, sy);
        pen = true;
      }
    };
    for (let lat = -60; lat <= 60; lat += 30) trace((lon) => toVector(lat, lon), -180, 180);
    for (let lon = -180; lon < 180; lon += 30) trace((lat) => toVector(lat, lon), -88, 88);
    ctx.stroke();

    // Continentes: pontos mais apagados perto da borda, em 5 faixas de opacidade
    const dot = Math.max(0.9, (size / 650) * 1.15);
    const bands = [new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    for (let i = 0; i < land.length; i += 3) {
      project(land[i], land[i + 1], land[i + 2], p);
      if (p[2] <= 0.02) continue;
      const sy = cy - radius * p[1];
      if (sy > visibleHeight + 4) continue;
      const sx = cx + radius * p[0];
      const r = dot * (0.7 + 0.3 * p[2]);
      const band = bands[Math.min(4, Math.floor(p[2] * 5))];
      band.moveTo(sx + r, sy);
      band.arc(sx, sy, r, 0, TAU);
    }
    bands.forEach((band, i) => {
      ctx.fillStyle = `rgba(${fg}, ${0.2 + i * 0.13})`;
      ctx.fill(band);
    });

    // Contorno do disco
    ctx.strokeStyle = `rgba(${fg}, 0.22)`;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();

    // Pontos ilustrativos
    const screen = places.map(([x, y, z]) => {
      project(x, y, z, p);
      const sx = cx + radius * p[0];
      const sy = cy - radius * p[1];
      const front = p[2];
      // Fora da faixa de baixo, onde o globo some em degradê (ver styles.css)
      const framed = sx > 44 && sx < size - 44 && sy > 44 && sy < visibleHeight * FADE_START;
      return { sx, sy, front, eligible: front > 0.45 && framed, shown: front > 0.2 && framed };
    });
    for (const { sx, sy, front } of screen) {
      if (front <= 0.03 || sy > visibleHeight + 8) continue;
      ctx.fillStyle = `rgba(${fg}, ${0.1 * front})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, TAU);
      ctx.fill();
      ctx.fillStyle = `rgba(${fg}, ${0.35 + 0.65 * front})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.6, 0, TAU);
      ctx.fill();
    }

    // Ligação entre dois pontos: escolhe um par, desenha o arco e mostra os rótulos
    if (!link && (reducedMotion.matches || elapsed >= nextLinkAt)) {
      const candidates = screen.map((s, i) => (s.eligible ? i : -1)).filter((i) => i >= 0);
      const pairs = [];
      for (const a of candidates) {
        for (const b of candidates) {
          if (a >= b) continue;
          const dotProduct = places[a][0] * places[b][0] + places[a][1] * places[b][1] + places[a][2] * places[b][2];
          const angle = Math.acos(clamp(dotProduct, -1, 1)) / RAD;
          if (angle >= 14 && angle <= 85) pairs.push([a, b]);
        }
      }
      if (pairs.length) {
        const [a, b] = pairs[Math.floor(Math.random() * pairs.length)];
        link = { a, b, start: elapsed, fadeStart: null };
        chips.forEach((chip, i) => {
          chip.textContent = PLACES[i === 0 ? a : b][0];
          chip.dataset.width = "";
        });
      } else {
        nextLinkAt = elapsed + 400;
      }
    }

    let chipsOn = [false, false];
    if (link) {
      const age = reducedMotion.matches ? LINK_GROW : elapsed - link.start;
      const a = places[link.a];
      const b = places[link.b];
      const ends = [screen[link.a], screen[link.b]];
      if (link.fadeStart === null && !reducedMotion.matches && (age > LINK_HOLD || !ends[0].shown || !ends[1].shown)) {
        link.fadeStart = elapsed;
      }
      const fade = link.fadeStart === null ? 1 : 1 - clamp((elapsed - link.fadeStart) / LINK_FADE, 0, 1);
      const progress = easeOut(clamp(age / LINK_GROW, 0, 1));

      // Grande círculo entre os dois pontos, levantado da superfície no meio do caminho
      const omega = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
      const lift = 0.1 + 0.35 * (omega / Math.PI);
      const steps = 48;
      ctx.strokeStyle = `rgba(${fg}, ${0.75 * fade})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      let head = null;
      for (let s = 0; s <= steps * progress; s++) {
        const t = s / steps;
        const wa = Math.sin((1 - t) * omega) / Math.sin(omega);
        const wb = Math.sin(t * omega) / Math.sin(omega);
        const scale = 1 + lift * Math.sin(Math.PI * t);
        project((a[0] * wa + b[0] * wb) * scale, (a[1] * wa + b[1] * wb) * scale, (a[2] * wa + b[2] * wb) * scale, p);
        head = [cx + radius * p[0], cy - radius * p[1]];
        if (s === 0) ctx.moveTo(head[0], head[1]);
        else ctx.lineTo(head[0], head[1]);
      }
      ctx.stroke();

      // Anel em volta das duas pontas
      ends.forEach(({ sx, sy }, i) => {
        if (i === 1 && progress < 1) return;
        ctx.strokeStyle = `rgba(${fg}, ${0.55 * fade})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 6, 0, TAU);
        ctx.stroke();
      });

      chipsOn = [fade === 1 && age > 200, fade === 1 && progress === 1];
      chips.forEach((chip, i) => {
        if (!chip.dataset.width) chip.dataset.width = String(chip.offsetWidth);
        const width = Number(chip.dataset.width);
        const x = clamp(ends[i].sx - width / 2, 4, size - width - 4);
        const y = Math.max(4, ends[i].sy - chip.offsetHeight - 12);
        chip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      });

      if (link.fadeStart !== null && fade === 0) {
        link = null;
        nextLinkAt = elapsed + LINK_GAP;
      }
    }
    chips.forEach((chip, i) => chip.classList.toggle("is-visible", chipsOn[i]));
  };

  const resize = () => {
    const width = host.clientWidth;
    if (!width) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    size = width;
    visibleHeight = host.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(width * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    readColors();
    draw();
  };

  let running = false;
  let onScreen = false;
  let last = 0;
  let frame = 0;
  let themeUntil = 0; // até quando as cores são relidas a cada quadro, durante a troca de tema da página

  const tick = (now) => {
    if (!running) return;
    elapsed += Math.min(now - last, 100);
    last = now;
    if (now < themeUntil) {
      const before = `${colors.fg}|${colors.bg}`;
      readColors();
      if (`${colors.fg}|${colors.bg}` !== before) themeUntil = now + THEME_MS; // ainda mudando: continua lendo
    }
    draw();
    frame = requestAnimationFrame(tick);
  };

  const sync = () => {
    const play = onScreen && !reducedMotion.matches;
    if (play === running) return;
    running = play;
    cancelAnimationFrame(frame);
    if (play) {
      readColors(); // o tema pode ter mudado com o globo fora da tela
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else {
      draw();
    }
  };

  // A página trocou de tema (page-theme.js): as cores mudam aos poucos, em 0,5s
  window.addEventListener("surface:change", () => {
    themeUntil = performance.now() + THEME_MS;
    if (!running) {
      readColors();
      draw();
    }
  });

  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  }, { rootMargin: "120px" }).observe(host);
  reducedMotion.addEventListener("change", sync);
  resize();
}
