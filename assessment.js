// Mock animado do bloco "Evidence-based assessment" (o SVG está no index.html, em
// [data-as]). Lê-se como um chat, de cima para baixo: sobe um candidato com o score
// que a IA propôs, o cursor do consultor chega e digita o que mudou, e o score se
// atualiza; depois o mesmo para o segundo candidato.
// Segue a mesma linguagem dos outros dois cards: movimento calmo, uma curva só,
// só transform e opacity. O texto digitado e os números mudam de conteúdo.
// - Toca uma vez cada vez que o card entra na tela (com 35% dele à vista).
// - Quem pede movimento reduzido vê o estado final, que é o do HTML.
// Sem este arquivo, o card deste bloco não aparece (o CSS o esconde até o disparo).

{
  // ---- Ajustes ---------------------------------------------------------------
  const SETTINGS = {
    typeMs: 32, // tempo por letra da primeira linha de cada nota
    quoteTypeMs: 18, // tempo por letra da segunda linha (a citação), mais rápida
    pauseMs: 120, // respiro entre uma linha e a próxima, e antes de o score mudar
    replayOnReentry: true, // false: toca só na primeira vez que o card aparece
  };

  const EASE = "cubic-bezier(0.4, 0, 0.2, 1)";
  const START_AT = 0.35; // fração do card à vista que dispara a sequência

  // Tempos fixos, em ms
  const T = {
    card: 600, // entrada do card de um candidato
    tagAfter: 450, // do começo do card até o cursor começar a chegar
    tag: 600, // chegada do cursor, ou a ida dele de uma nota à outra
    noteBefore: 200, // a nota começa a aparecer antes de o cursor parar
    note: 400,
    score: 500, // o score vai do valor proposto ao novo
    deltaAfter: 100,
    delta: 300,
    nextAfter: 300, // do começo da mudança de score até o próximo candidato subir
  };

  const card = document.querySelector("[data-as]");

  if (card) {
    const part = (selector) => card.querySelector(selector);
    const candidates = [...card.querySelectorAll(".as__card")].map((el) => ({
      el,
      score: el.querySelector(".as__score"),
      delta: el.querySelector(".as__delta"),
      bar: el.querySelector(".as__bar"),
      from: Number(el.dataset.from),
      to: Number(el.dataset.to),
    }));
    const notes = [...card.querySelectorAll(".as__note")].map((el) => ({
      el,
      top: Number(el.querySelector("rect").getAttribute("y")),
      lines: [...el.querySelectorAll(".as__line")].map((line) => ({
        el: line,
        full: line.textContent,
        quote: line.classList.contains("as__line--quote"),
      })),
    }));
    const tag = part(".as__tag");
    const caret = part(".as__caret");
    const lastTop = notes[notes.length - 1].top; // o cursor está desenhado na última nota

    let anims = [];
    let frame = 0;
    let run = 0; // muda a cada play e a cada stop: descarta o que sobrou de antes

    // Volta ao estado do HTML (o final): textos inteiros, scores finais, nada rodando
    const stop = () => {
      run++;
      cancelAnimationFrame(frame);
      for (const anim of anims) anim.cancel();
      anims = [];
      for (const note of notes) for (const line of note.lines) line.el.textContent = line.full;
      for (const candidate of candidates) candidate.score.textContent = candidate.to.toFixed(1);
      caret.setAttribute("opacity", "0");
    };

    const play = () => {
      stop();
      const thisRun = run;
      const { typeMs, quoteTypeMs, pauseMs } = SETTINGS;
      const jobs = []; // conteúdo que acompanha o andamento de uma animação

      const animate = (el, keyframes, duration, delay, { easing = EASE, fill = "both" } = {}) => {
        const anim = el.animate(keyframes, { duration, delay, easing, fill });
        anims.push(anim);
        return anim;
      };
      // Uma animação sem quadros, só para marcar o tempo de um texto que muda
      const clock = (el, duration, delay) => animate(el, {}, duration, delay, { easing: "linear" });
      const rise = (px) => [
        { opacity: 0, transform: `translateY(${px}px)` },
        { opacity: 1, transform: "translateY(0)" },
      ];

      let at = 0; // quando o candidato da vez começa a subir
      candidates.forEach((candidate, index) => {
        const note = notes[index];
        const here = note.top - lastTop; // deslocamento do cursor até esta nota

        // 1. O candidato sobe, com o score que a IA propôs
        animate(candidate.el, rise(12), T.card, at);

        // 2. O cursor do consultor chega (ou desce da nota anterior) e a nota aparece
        const tagAt = at + T.tagAfter;
        if (index === 0) {
          animate(
            tag,
            [
              { opacity: 0, transform: `translate(24px, ${here + 28}px)` },
              { opacity: 1, transform: `translate(0, ${here}px)` },
            ],
            T.tag,
            tagAt
          );
        } else {
          const before = notes[index - 1].top - lastTop;
          // Sem preenchimento para trás, para não desfazer a posição anterior antes da hora
          animate(
            tag,
            [{ transform: `translate(0, ${before}px)` }, { transform: `translate(0, ${here}px)` }],
            T.tag,
            tagAt,
            { fill: "forwards" }
          );
        }
        const noteAt = tagAt + T.tag - T.noteBefore;
        animate(note.el, rise(6), T.note, noteAt);

        // 3. A nota é digitada, uma linha depois da outra
        let typeAt = noteAt + T.note;
        for (const line of note.lines) {
          const duration = line.full.length * (line.quote ? quoteTypeMs : typeMs);
          jobs.push({
            line,
            anim: clock(line.el, duration, typeAt),
            apply: (progress) => {
              line.el.textContent = line.full.slice(0, Math.round(progress * line.full.length));
            },
          });
          typeAt += duration + pauseMs;
        }

        // 4. O score vai do valor proposto ao novo; a barra acompanha e o selo aparece
        const scoreAt = typeAt;
        jobs.push({
          anim: clock(candidate.score, T.score, scoreAt),
          apply: (progress) => {
            const value = candidate.from + (candidate.to - candidate.from) * progress;
            candidate.score.textContent = value.toFixed(1);
          },
        });
        animate(
          candidate.bar,
          [{ transform: `scaleX(${candidate.from / candidate.to})` }, { transform: "scaleX(1)" }],
          T.score,
          scoreAt
        );
        animate(candidate.delta, rise(4), T.delta, scoreAt + T.deltaAfter);

        at = scoreAt + T.nextAfter;
      });

      card.classList.add("is-ready");

      // A cada quadro: atualiza os textos e põe o cursor de texto no fim da linha em digitação
      const tick = () => {
        if (thisRun !== run) return;
        let typing = null;
        let pending = false;
        for (const job of jobs) {
          const progress = job.anim.effect.getComputedTiming().progress ?? 1;
          job.apply(progress);
          if (progress < 1) pending = true;
          if (job.line && progress > 0 && progress < 1) typing = job.line;
        }
        if (typing) {
          const x = Number(typing.el.getAttribute("x")) + typing.el.getComputedTextLength() + 2;
          caret.setAttribute("x", x.toFixed(1));
          caret.setAttribute("y", String(Number(typing.el.getAttribute("y")) - 10.5));
          caret.setAttribute("opacity", "1");
        } else {
          caret.setAttribute("opacity", "0");
        }
        if (pending) frame = requestAnimationFrame(tick);
      };
      tick();

      // O fim da sequência é igual ao estado do HTML: solta as animações
      Promise.all(anims.map((anim) => anim.finished)).then(
        () => {
          if (thisRun === run) stop();
        },
        () => {}
      );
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
  }
}
