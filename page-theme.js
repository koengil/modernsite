// Fade entre seções claras e escuras (as cores e a transição estão em styles.css,
// bloco 2; a referência é crosby.ai).
// Em vez de cada seção ter a própria cor, com uma emenda seca entre uma clara e
// uma escura, a página inteira troca de cor: a seção que ocupa o meio da janela
// dá o tema, e quando ele muda o fundo e o texto de tudo o que está à vista
// passam de um ao outro em 0,5s.
// 1. Ao ligar, o script guarda quais seções de <main> são escuras (as que têm
//    .surface-dark no HTML), tira a classe delas e põe .page-fade em <html>.
// 2. A cada rolagem, escolhe a seção que cobre a faixa do meio da janela (de 45%
//    a 55% da altura; entre duas, a que tem o centro mais perto do meio) e põe
//    ou tira .surface-dark em <main> conforme ela é escura ou clara. Sem seção
//    nessa faixa (sobre o hero, sobre o rodapé), a página fica clara.
// 3. Até 767px o header entra na conta, como uma área escura, e troca junto. A
//    partir de 768px ele é o vídeo do hero e fica sempre escuro.
// 4. A cada troca, avisa com o evento surface:change em window: globe.js relê
//    as cores do globo.
// Para quem pede movimento reduzido o script não liga. Nesse caso, e sem este
// arquivo, cada seção mantém a própria cor.

{
  // ---- Ajustes ---------------------------------------------------------------
  const SETTINGS = {
    bandTop: 0.45, // começo da faixa do meio da janela, em fração da altura
    bandBottom: 0.55, // fim da faixa
  };

  const main = document.querySelector("main");

  if (main) {
    const root = document.documentElement;
    const header = document.querySelector(".page-header");
    const sections = [...main.children].filter((el) => el.matches("section"));
    const darkSections = new Set(sections.filter((el) => el.classList.contains("surface-dark")));

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia("(max-width: 767px)");

    let active = false;
    let frame = 0;

    const headerTakesPart = () => Boolean(header) && narrow.matches;
    const isDark = (area) => area === header || darkSections.has(area);

    // A área que cobre a faixa do meio da janela; entre duas, a de centro mais próximo do meio
    const pick = () => {
      const height = window.innerHeight;
      const middle = height / 2;
      const areas = headerTakesPart() ? [header, ...sections] : sections;
      let chosen = null;
      let best = Infinity;
      for (const area of areas) {
        const box = area.getBoundingClientRect();
        if (box.top > height * SETTINGS.bandBottom || box.bottom < height * SETTINGS.bandTop) continue;
        const distance = Math.abs((box.top + box.bottom) / 2 - middle);
        if (distance < best) {
          chosen = area;
          best = distance;
        }
      }
      return chosen;
    };

    // instant: aplica sem o fade (ao ligar e ao mudar de largura)
    const apply = (value, instant) => {
      const headerDark = value || !headerTakesPart();
      const changed =
        value !== main.classList.contains("surface-dark") ||
        (Boolean(header) && headerDark !== header.classList.contains("surface-dark"));
      if (!changed) return;

      const animated = header ? [main, header] : [main];
      if (instant) for (const el of animated) el.style.transition = "none";
      main.classList.toggle("surface-dark", value);
      if (header) header.classList.toggle("surface-dark", headerDark);
      if (instant) {
        void main.offsetHeight; // o estilo novo entra em vigor antes de a transição voltar
        for (const el of animated) el.style.transition = "";
      }
      window.dispatchEvent(new CustomEvent("surface:change"));
    };

    const sync = (instant) => {
      frame = 0;
      if (!active) return;
      const area = pick();
      apply(area ? isDark(area) : false, instant === true);
    };

    const schedule = () => {
      if (active && !frame) frame = requestAnimationFrame(sync);
    };

    const enable = () => {
      if (active) return;
      active = true;
      for (const el of darkSections) el.classList.remove("surface-dark");
      root.classList.add("page-fade");
      sync(true);
    };

    const disable = () => {
      if (!active) return;
      active = false;
      cancelAnimationFrame(frame);
      frame = 0;
      root.classList.remove("page-fade");
      main.classList.remove("surface-dark");
      if (header) header.classList.add("surface-dark");
      for (const el of darkSections) el.classList.add("surface-dark");
      window.dispatchEvent(new CustomEvent("surface:change"));
    };

    const refresh = () => (reduced.matches ? disable() : enable());

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("load", schedule); // as alturas das seções mudam com as fontes e com a pilha de cards
    narrow.addEventListener("change", () => sync(true));
    reduced.addEventListener("change", refresh);

    refresh();
  }
}
