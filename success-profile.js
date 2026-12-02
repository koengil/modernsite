// Mock animado do bloco "Success profile" (o SVG está no index.html, em [data-sp]).
// É um fluxo, e a animação o percorre de cima para baixo: o perfil de sucesso
// aprovado, os dois perfis medidos contra ele, a decisão do consultor e os perfis
// que seguem para a entrevista.
// - Toca uma vez cada vez que o card entra na tela (com 35% dele à vista).
// - Anima só transform e opacity, mais o traço das linhas e do check.
// - Quem pede movimento reduzido vê o estado final, que é o do HTML.
// Sem este arquivo, o card deste bloco não aparece (o CSS o esconde até o disparo).

{
  // ---- Ajustes ---------------------------------------------------------------
  const SETTINGS = {
    lineMs: 500, // quanto cada linha de ligação leva para se desenhar
    cardStaggerMs: 70, // intervalo entre a entrada de um card e a do outro
    decideDelayMs: 500, // espera entre o cursor chegar e o clique do consultor
    loop: false, // true: recomeça a cada LOOP_EVERY_MS, com fade de saída
    replayOnReentry: true, // false: toca só na primeira vez que o card aparece
  };

  const EASE = "cubic-bezier(0.4, 0, 0.2, 1)";
  const START_AT = 0.35; // fração do card à vista que dispara a sequência
  const LOOP_EVERY_MS = 8000;
  const LOOP_FADE_MS = 400;

  // Tempos fixos da sequência, em ms. Os que terminam em "At" contam do disparo.
  const T = {
    panel: 600,
    sourceAt: 150,
    source: 400,
    linesInAt: 450,
    overlap: 100, // quanto um passo começa antes de o anterior terminar
    tip: 200,
    card: 400,
    tag: 600,
    press: 120,
    release: 200,
    turn: 300, // o card escolhido passa de escuro para claro
    node: 200,
    check: 300,
    stem: 200,
    result: 400,
  };

  const card = document.querySelector("[data-sp]");

  if (card) {
    const part = (selector) => card.querySelector(selector);
    const parts = (selector) => [...card.querySelectorAll(selector)];

    // Linhas e check se desenham pelo traço: o tracejado tem o tamanho do caminho
    const strokes = parts(".sp__line, .sp__check").map((path) => {
      const length = path.getTotalLength();
      path.style.strokeDasharray = String(length);
      return { path, length };
    });
    const lengthOf = (path) => strokes.find((stroke) => stroke.path === path).length;

    let anims = [];
    let loopTimer = 0;
    let run = 0; // muda a cada play e a cada stop: descarta o que sobrou de antes

    // Volta ao estado do HTML (o final): cancela tudo o que estiver rodando
    const stop = () => {
      run++;
      clearTimeout(loopTimer);
      for (const anim of anims) anim.cancel();
      anims = [];
    };

    // Os marcos da sequência, em ms a partir do disparo
    const timeline = () => {
      const { lineMs, cardStaggerMs, decideDelayMs } = SETTINGS;
      const cardsAt = T.linesInAt + lineMs - T.overlap;
      const tagAt = cardsAt + cardStaggerMs + T.card - T.overlap;
      const pressAt = tagAt + T.tag + decideDelayMs;
      const turnAt = pressAt + T.press;
      const linesOutAt = turnAt + T.turn - T.overlap;
      const nodeAt = linesOutAt + lineMs - T.overlap;
      const stemAt = nodeAt + T.node + T.check - T.overlap;
      const resultAt = stemAt + T.stem - T.overlap;
      return { cardsAt, tagAt, pressAt, turnAt, linesOutAt, nodeAt, stemAt, resultAt, end: resultAt + T.result };
    };

    const play = () => {
      stop();
      const thisRun = run;
      const { lineMs, cardStaggerMs } = SETTINGS;
      const at = timeline();

      const animate = (el, keyframes, duration, delay, easing = EASE) => {
        const anim = el.animate(keyframes, { duration, delay, easing, fill: "both" });
        anims.push(anim);
        return anim;
      };
      const fade = [{ opacity: 0 }, { opacity: 1 }];
      const rise = (px) => [
        { opacity: 0, transform: `translateY(${px}px)` },
        { opacity: 1, transform: "translateY(0)" },
      ];
      const draw = (path, duration, delay) =>
        animate(path, [{ strokeDashoffset: lengthOf(path) }, { strokeDashoffset: 0 }], duration, delay);

      // 1. Card  2. Perfil de sucesso aprovado
      animate(card, rise(12), T.panel, 0);
      animate(part(".sp__source"), rise(6), T.source, T.sourceAt);

      // 3. Linhas do perfil até os dois cards  4. Os cards, um após o outro
      for (const line of parts(".sp__line--in")) draw(line, lineMs, T.linesInAt);
      animate(part(".sp__tip--in"), fade, T.tip, at.cardsAt);
      parts(".sp__card").forEach((el, index) => animate(el, rise(6), T.card, at.cardsAt + index * cardStaggerMs));

      // 5. O cursor do consultor chega ao card  6. Clique: o card fica claro
      animate(
        part(".sp__tag"),
        [
          { opacity: 0, transform: "translate(40px, 30px)" },
          { opacity: 1, transform: "translate(0, 0)" },
        ],
        T.tag,
        at.tagAt
      );
      animate(
        part(".sp__press"),
        [
          { transform: "scale(1)", easing: EASE },
          { transform: "scale(0.98)", easing: EASE, offset: T.press / (T.press + T.release) },
          { transform: "scale(1)" },
        ],
        T.press + T.release,
        at.pressAt,
        "linear"
      );
      animate(part(".sp__card-on"), fade, T.turn, at.turnAt);

      // 7. Linhas dos dois cards até o check  8. Segue para a próxima etapa
      for (const line of parts(".sp__line--out")) draw(line, lineMs, at.linesOutAt);
      animate(part(".sp__node"), fade, T.node, at.nodeAt);
      draw(part(".sp__check"), T.check, at.nodeAt + T.node);
      draw(part(".sp__line--stem"), T.stem, at.stemAt);
      animate(part(".sp__tip--stem"), fade, T.tip, at.stemAt + T.stem - T.overlap);
      animate(part(".sp__result"), rise(6), T.result, at.resultAt);

      card.classList.add("is-ready");

      if (SETTINGS.loop) {
        loopTimer = setTimeout(() => {
          const out = card.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: LOOP_FADE_MS,
            easing: EASE,
            fill: "forwards",
          });
          anims.push(out);
          out.finished.then(
            () => {
              if (thisRun === run) play();
            },
            () => {}
          );
        }, LOOP_EVERY_MS - LOOP_FADE_MS);
      } else {
        // O fim da sequência é igual ao estado do HTML: solta as animações
        Promise.all(anims.map((anim) => anim.finished)).then(
          () => {
            if (thisRun === run) stop();
          },
          () => {}
        );
      }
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
          } else if (!entry.isIntersecting && !armed && SETTINGS.replayOnReentry) {
            // Saiu inteiro da tela: volta a esperar, para tocar na próxima entrada
            stop();
            card.classList.remove("is-ready");
            armed = true;
          }
        },
        { threshold: [0, START_AT] }
      ).observe(card);

      // Pilha fixa (stack.js): toca quando o card chega à frente, volta a esperar
      // quando ele sai ou fica coberto, e mostra o estado final quando a pilha se desfaz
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

    // ---- Painel temporário de ajuste -------------------------------------------
    // Abre com ?tune no endereço (http://localhost:4173/?tune). Serve para acertar
    // os três tempos de SETTINGS com o card na tela. Com os valores fechados,
    // copie-os para SETTINGS, lá em cima, e apague este bloco inteiro.
    if (new URLSearchParams(window.location.search).has("tune")) {
      const controls = [
        { key: "lineMs", label: "Desenho das linhas", min: 200, max: 1200, step: 50 },
        { key: "cardStaggerMs", label: "Intervalo entre os cards", min: 0, max: 300, step: 10 },
        { key: "decideDelayMs", label: "Espera até o clique", min: 0, max: 2000, step: 50 },
      ];

      const panel = document.createElement("form");
      panel.style.cssText =
        "position:fixed;right:16px;bottom:16px;z-index:200;width:264px;padding:14px 16px;" +
        "border:1px solid #e4e4e7;border-radius:4px;background:#fff;color:#18241c;" +
        "font:12px/1.4 Onest,system-ui,sans-serif;box-shadow:0 8px 24px rgb(0 0 0 / 0.14)";
      panel.innerHTML =
        '<strong style="display:block;margin-bottom:10px;font-weight:600">Success profile · ajuste</strong>' +
        controls
          .map(
            ({ key, label, min, max, step }) =>
              `<label style="display:block;margin-bottom:10px">${label}: <output data-out="${key}"></output>` +
              `<input type="range" data-key="${key}" min="${min}" max="${max}" step="${step}" ` +
              `value="${SETTINGS[key]}" style="display:block;width:100%;margin-top:4px"></label>`
          )
          .join("") +
        '<label style="display:flex;align-items:center;gap:6px;margin-bottom:10px">' +
        `<input type="checkbox" data-key="loop"${SETTINGS.loop ? " checked" : ""}> Loop a cada 8s</label>` +
        '<p data-total style="margin:0 0 10px;color:#63636b"></p>' +
        '<button type="button" data-replay style="width:100%;min-height:32px;border:0;border-radius:4px;' +
        'background:#18241c;color:#fff;font:inherit;font-weight:500;cursor:pointer">Tocar de novo</button>';

      const refresh = () => {
        for (const { key } of controls) panel.querySelector(`[data-out="${key}"]`).textContent = `${SETTINGS[key]}ms`;
        panel.querySelector("[data-total]").textContent = `Do início ao fim: ${(timeline().end / 1000).toFixed(2)}s`;
      };

      panel.addEventListener("input", (event) => {
        const { key } = event.target.dataset;
        if (!key) return;
        SETTINGS[key] = event.target.type === "checkbox" ? event.target.checked : Number(event.target.value);
        refresh();
      });
      panel.addEventListener("change", () => play());
      panel.querySelector("[data-replay]").addEventListener("click", () => play());
      panel.addEventListener("submit", (event) => event.preventDefault());

      refresh();
      document.body.append(panel);
    }
  }
}
