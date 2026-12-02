// Pilha de cards da section 4 (o layout está em styles.css, 5.4; a referência é a
// segunda seção de lassie.ai).
// Em janelas com pelo menos 768px de largura e 600px de altura em que o palco
// cabe inteiro, e para quem aceita movimento, os três blocos ocupam o mesmo lugar
// e o palco fica parado no meio da janela enquanto a página rola:
// - o card é o maior que cabe na janela, com o texto acima dele ou ao lado,
//   conforme a largura (as três disposições estão no CSS);
// - na chegada, os cards se abrem como um baralho (os de trás menores e mais
//   baixos, com a borda de baixo à mostra) e o primeiro texto aparece;
// - a cada passo de rolagem, o card da frente sai por cima, o seguinte vem para a
//   frente e o texto troca;
// - no último card, o palco solta e a página segue.
// Tudo acompanha a rolagem, nos dois sentidos, e só mexe em transform e opacity.
// Os mocks animados (success-profile.js, target-market.js, assessment.js) tocam
// quando o seu card chega à frente: este arquivo avisa cada um com os eventos
// stack:front, stack:back e stack:release.
// Fora dessas condições, e sem este arquivo, os blocos seguem um abaixo do outro.

{
  // ---- Ajustes ---------------------------------------------------------------
  const SETTINGS = {
    stepVh: 0.8, // rolagem que cada troca de card pede, em alturas de janela
    tailVh: 0.25, // rolagem com o último card parado, antes de o palco soltar
    hold: 0.15, // parte de cada passo, no começo e no fim, em que nada se move
    depthScale: 0.07, // quanto um card encolhe a cada posição para trás
    peekPx: 20, // quanto da borda de baixo de um card de trás fica à mostra
    textShiftPx: 32, // quanto o texto anda ao sair (para cima) e ao entrar (de baixo)
    smoothMs: 110, // atraso com que o movimento segue a rolagem (0 = colado nela)
  };

  const stack = document.querySelector("[data-stack]");
  const stage = stack && stack.querySelector(".stack__stage");

  if (stage) {
    const items = [...stage.querySelectorAll(".feature")].map((el) => ({
      el,
      body: el.querySelector(".feature__body"),
      card: el.querySelector(".feature__card"),
      mock: el.querySelector(".feature__media"),
      live: false, // o mock deste card está tocando
    }));
    const last = items.length - 1;

    const roomy = window.matchMedia("(min-width: 768px) and (min-height: 600px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const tell = (item, name) => item.mock && item.mock.dispatchEvent(new CustomEvent(name));

    let stacked = false;
    let top = 0; // distância do topo da janela em que o palco fica parado
    let run = 0; // rolagem das trocas de card, em px
    let viewport = 0;
    let cardHeight = 0;
    let flyPx = 0; // quanto o card da frente sobe para sair da janela
    let target = 0; // onde a rolagem está: 0 a 1 é a chegada, depois 1 por card
    let shown = 0; // o que está desenhado, que segue target com um pequeno atraso
    let frame = 0;
    let lastTime = 0;
    let fits = true; // o palco cabe inteiro na janela, abaixo da barra de navegação

    const measure = () => {
      const navHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 0;
      const stageHeight = stage.offsetHeight;
      viewport = window.innerHeight;
      fits = stageHeight <= viewport - navHeight - 16;
      top = navHeight + Math.max(16, (viewport - navHeight - stageHeight) / 2);
      run = last * SETTINGS.stepVh * viewport;
      cardHeight = items[0].card.offsetHeight;
      flyPx = top + stageHeight;
      stack.style.setProperty("--stack-top", `${top}px`);
      stack.style.height = `${stageHeight + run + SETTINGS.tailVh * viewport}px`;
    };

    const read = () => {
      const box = stack.getBoundingClientRect();
      const arrival = clamp(1 - (box.top - top) / (viewport - top), 0, 1);
      const progress = clamp((top - box.top) / run, 0, 1) * last;
      return arrival + progress;
    };

    const draw = () => {
      const { hold, depthScale, peekPx, textShiftPx } = SETTINGS;
      const arrival = easeOut(Math.min(shown, 1));
      const progress = Math.max(shown - 1, 0);
      const step = Math.min(Math.floor(progress), last - 1); // a troca em curso: do card step para o seguinte
      const eased = easeInOut(clamp((progress - step - hold) / (1 - 2 * hold), 0, 1));
      const front = step + eased; // posição da frente do baralho, com as pausas
      const box = stack.getBoundingClientRect();
      const onScreen = box.bottom > 0 && box.top < viewport;

      items.forEach((item, index) => {
        const behind = index - front; // 0 na frente, 1 logo atrás, negativo já saindo

        // Card: atrás fica menor e mais baixo; saindo, sobe para fora da janela
        let y;
        let scale;
        if (behind >= 0) {
          const depth = behind * arrival;
          scale = (1 - depthScale * depth) * (0.95 + 0.05 * arrival);
          y = depth * (peekPx + (cardHeight * depthScale) / 2) + (1 - arrival) * cardHeight * 0.08;
        } else {
          scale = 1;
          y = behind * flyPx;
        }
        item.card.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        item.card.style.visibility = behind <= -1 ? "hidden" : "";

        // Texto: o que sai sobe e some na primeira metade da troca; o que entra vem de baixo na segunda
        let alpha = 0;
        let shift = 0;
        if (index === step) {
          const out = clamp(eased / 0.45, 0, 1);
          alpha = 1 - out;
          shift = -textShiftPx * out;
        } else if (index === step + 1) {
          const into = clamp((eased - 0.55) / 0.45, 0, 1);
          alpha = into;
          shift = textShiftPx * (1 - into);
        }
        if (index === 0) {
          const first = clamp((arrival - 0.4) / 0.5, 0, 1);
          alpha *= first;
          shift += textShiftPx * (1 - first);
        }
        item.body.style.opacity = alpha.toFixed(3);
        item.body.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
        item.el.classList.toggle("is-front", index === Math.round(front));

        // Mock: toca quando o card chega à frente; volta a esperar quando sai ou fica coberto
        if (!item.live && onScreen && arrival > 0.7 && Math.abs(behind) < 0.5) {
          item.live = true;
          tell(item, "stack:front");
        } else if (item.live && (!onScreen || behind <= -0.98 || behind >= 0.98)) {
          item.live = false;
          tell(item, "stack:back");
        }
      });
    };

    const tick = (time) => {
      frame = 0;
      const elapsed = lastTime ? time - lastTime : 16; // num quadro atrasado, o movimento alcança a rolagem de uma vez
      lastTime = time;
      const gap = target - shown;
      if (SETTINGS.smoothMs <= 0 || Math.abs(gap) < 0.0005) {
        shown = target;
      } else {
        shown += gap * (1 - Math.exp(-elapsed / SETTINGS.smoothMs));
      }
      draw();
      if (shown !== target) {
        frame = requestAnimationFrame(tick);
      } else {
        lastTime = 0;
      }
    };

    const follow = () => {
      if (!stacked) return;
      target = read();
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const enable = () => {
      stacked = true;
      stack.classList.add("is-stacked");
      for (const item of items) {
        item.live = false;
        tell(item, "stack:back");
      }
      measure();
      target = shown = read();
      draw();
    };

    const disable = () => {
      stacked = false;
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      stack.classList.remove("is-stacked");
      stack.style.removeProperty("--stack-top");
      stack.style.height = "";
      for (const item of items) {
        item.card.style.transform = "";
        item.card.style.visibility = "";
        item.body.style.opacity = "";
        item.body.style.transform = "";
        item.el.classList.remove("is-front");
        item.live = false;
        tell(item, "stack:release");
      }
    };

    const refresh = () => {
      const want = last > 0 && roomy.matches && !reduced.matches;
      if (!want) {
        if (stacked) disable();
        return;
      }
      if (stacked) {
        measure();
        target = shown = read();
        draw();
      } else {
        enable();
      }
      // Texto e card mais altos que a janela: os blocos seguem um abaixo do outro
      if (!fits) disable();
    };

    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", refresh);
    window.addEventListener("load", refresh); // as fontes mudam a altura dos textos
    roomy.addEventListener("change", refresh);
    reduced.addEventListener("change", refresh);

    // Teclado: o foco num link de um bloco coberto leva a página até o passo dele
    stack.addEventListener("focusin", (event) => {
      if (!stacked) return;
      const index = items.findIndex((item) => item.el.contains(event.target));
      if (index < 0 || Math.abs(index - Math.max(target - 1, 0)) < 0.3) return;
      const start = stack.getBoundingClientRect().top + window.scrollY - top;
      window.scrollTo({ top: start + (index / last) * run + 1, behavior: "smooth" });
    });

    refresh();
  }
}
