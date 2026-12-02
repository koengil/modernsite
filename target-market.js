// Mock animado do bloco "Target market" (o SVG está no index.html, em [data-tm]).
// É uma pilha de cards de líderes do mapa de mercado: o card da frente mostra um
// líder, fica um tempo e dá lugar ao próximo, em ciclo.
// Segue a mesma linguagem do card "Success profile": movimento calmo, uma curva só,
// só transform e opacity, e as partes do card entrando uma após a outra.
// - Começa quando o card entra na tela (com 35% dele à vista) e para quando ele sai.
// - Quem pede movimento reduzido vê o primeiro líder, parado, que é o estado do HTML.
// Sem este arquivo, o card deste bloco não aparece (o CSS o esconde até o disparo).

{
  // ---- Ajustes ---------------------------------------------------------------
  const SETTINGS = {
    holdMs: 2600, // quanto cada líder fica na frente antes de dar lugar ao próximo
    swapMs: 500, // quanto leva a troca de um card pelo outro
    loop: true, // false: mostra os líderes uma vez e para no primeiro
  };

  const EASE = "cubic-bezier(0.4, 0, 0.2, 1)";
  const START_AT = 0.35; // fração do card à vista que dispara a sequência

  // Tempos fixos, em ms. Os que terminam em "At" contam do começo do passo.
  const T = {
    deck: 500, // entrada de cada card de trás
    deckStagger: 80,
    front: 600, // entrada do primeiro card da frente
    frontAt: 160,
    headAt: 200, // dentro de um card da frente, a partir da entrada dele
    head: 400,
    ruleAt: 320,
    rule: 500,
    rowAt: 480,
    row: 400,
  };

  const card = document.querySelector("[data-tm]");

  if (card) {
    const part = (selector) => card.querySelector(selector);
    const leaders = [...card.querySelectorAll(".tm__card")];

    let anims = [];
    let timer = 0;
    let run = 0; // muda a cada play e a cada stop: descarta o que sobrou de antes
    let current = 0;

    const show = (index) => {
      current = index;
      leaders.forEach((leader, i) => leader.classList.toggle("is-current", i === index));
    };

    const release = () => {
      for (const anim of anims) anim.cancel();
      anims = [];
    };

    // Volta ao estado do HTML: primeiro líder na frente, nada rodando
    const stop = () => {
      run++;
      clearTimeout(timer);
      release();
      show(0);
    };

    const animate = (el, keyframes, duration, delay, easing = EASE) => {
      const anim = el.animate(keyframes, { duration, delay, easing, fill: "both" });
      anims.push(anim);
      return anim;
    };
    const rise = (px) => [
      { opacity: 0, transform: `translateY(${px}px)` },
      { opacity: 1, transform: "translateY(0)" },
    ];
    const draw = [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }];

    // Um card chega à frente: o card, depois nome e tier, a divisória e a linha de dados
    const bringIn = (leader, px, duration, at) => {
      animate(leader, rise(px), duration, at);
      animate(leader.querySelector(".tm__head"), rise(6), T.head, at + T.headAt);
      animate(leader.querySelector(".tm__rule"), draw, T.rule, at + T.ruleAt);
      animate(leader.querySelector(".tm__row"), rise(6), T.row, at + T.rowAt);
      return at + T.rowAt + T.row;
    };

    // Quando tudo o que está rodando terminar, e se ninguém interrompeu
    const whenDone = (thisRun, next) =>
      Promise.all(anims.map((anim) => anim.finished)).then(
        () => {
          if (thisRun === run) next();
        },
        () => {}
      );

    const holdThenSwap = (thisRun) => {
      timer = setTimeout(() => {
        if (thisRun === run) swap(thisRun);
      }, SETTINGS.holdMs);
    };

    // Troca: o card da frente sobe e some, a pilha assenta e o próximo chega por baixo
    const swap = (thisRun) => {
      const { swapMs } = SETTINGS;
      const next = (current + 1) % leaders.length;

      animate(
        leaders[current],
        [
          { opacity: 1, transform: "translateY(0)" },
          { opacity: 0, transform: "translateY(-12px)" },
        ],
        swapMs * 0.8,
        0
      );
      const settle = (px) => [
        { transform: "translateY(0)" },
        { transform: `translateY(${px}px)`, offset: 0.45 },
        { transform: "translateY(0)" },
      ];
      animate(part(".tm__back--near"), settle(5), swapMs * 1.4, 0);
      animate(part(".tm__back--far"), settle(3), swapMs * 1.4, swapMs * 0.1);
      bringIn(leaders[next], 14, swapMs, swapMs * 0.4);

      whenDone(thisRun, () => {
        show(next);
        release();
        if (SETTINGS.loop || next !== 0) holdThenSwap(thisRun);
      });
    };

    const play = () => {
      stop();
      const thisRun = run;

      // Entrada: a pilha de trás e o primeiro card da frente
      animate(part(".tm__back--far"), rise(8), T.deck, 0);
      animate(part(".tm__back--near"), rise(8), T.deck, T.deckStagger);
      bringIn(leaders[0], 12, T.front, T.frontAt);

      card.classList.add("is-ready");

      whenDone(thisRun, () => {
        release();
        holdThenSwap(thisRun);
      });
    };

    // ---- Disparo ---------------------------------------------------------------
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    if ("animate" in card && "IntersectionObserver" in window) {
      let armed = true; // escondido, esperando entrar na tela
      const stacked = () => Boolean(card.closest(".is-stacked")); // na pilha fixa, quem dispara é stack.js

      new IntersectionObserver(
        ([entry]) => {
          if (reduced.matches || stacked()) return;
          if (entry.intersectionRatio >= START_AT) {
            if (armed) {
              armed = false;
              play();
            }
          } else if (!entry.isIntersecting && !armed) {
            // Saiu inteiro da tela: para o ciclo e volta a esperar a próxima entrada
            stop();
            card.classList.remove("is-ready");
            armed = true;
          }
        },
        { threshold: [0, START_AT] }
      ).observe(card);

      // Pilha fixa (stack.js): o ciclo começa quando o card chega à frente, para
      // quando ele sai ou fica coberto, e fica no primeiro líder quando a pilha se desfaz
      card.addEventListener("stack:front", () => {
        if (reduced.matches) return;
        armed = false;
        play();
      });
      card.addEventListener("stack:back", () => {
        stop();
        card.classList.remove("is-ready");
        armed = true;
      });
      card.addEventListener("stack:release", () => {
        stop();
        card.classList.add("is-ready");
        armed = false;
      });

      reduced.addEventListener("change", () => {
        stop();
        card.classList.add("is-ready");
        armed = false;
      });
    } else {
      card.classList.add("is-ready");
    }
  }
}
