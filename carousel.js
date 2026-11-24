// Carrossel de depoimentos. O comportamento segue o carrossel de amperos.com:
// - avança sozinho a cada 5,6s e volta ao primeiro depois do último;
// - pausa com o ponteiro ou o foco dentro da seção e com a aba escondida;
// - não avança sozinho para quem pede movimento reduzido;
// - cada indicador mostra o slide de mesmo índice;
// - arrastar mais de 50px para o lado passa ao próximo ou ao anterior.
// A animação da troca está em styles.css (5.6): aqui só entram e saem as
// classes is-active e is-leaving.
// Sem este arquivo, os slides aparecem um abaixo do outro.

const AUTOPLAY_MS = 5600;
const SWIPE_PX = 50;
// Saída mais longa em styles.css: 250ms de duração + 40ms de atraso, com folga.
const LEAVE_MS = 320;

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

for (const carousel of document.querySelectorAll("[data-carousel]")) {
  const dots = [...carousel.querySelectorAll(".carousel__dot")];
  const slides = [...carousel.querySelectorAll("[data-slide]")];
  const region = carousel.closest("section") || carousel;
  const leaveTimers = new Map();

  let current = Math.max(0, slides.findIndex((slide) => slide.classList.contains("is-active")));
  let engaged = false; // ponteiro ou foco dentro da seção
  let timer = null;

  const show = (index) => {
    if (index === current || !slides[index]) return;
    const from = slides[current];
    const to = slides[index];

    from.classList.remove("is-active");
    from.classList.add("is-leaving");
    clearTimeout(leaveTimers.get(from));
    leaveTimers.set(from, setTimeout(() => from.classList.remove("is-leaving"), LEAVE_MS));

    clearTimeout(leaveTimers.get(to));
    to.classList.remove("is-leaving");
    to.classList.add("is-active");

    dots.forEach((dot, i) => {
      if (i === index) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    current = index;
  };

  const next = () => show(current < slides.length - 1 ? current + 1 : 0);
  const previous = () => show(current > 0 ? current - 1 : slides.length - 1);

  const syncAutoplay = () => {
    clearInterval(timer);
    const play = slides.length > 1 && !engaged && !document.hidden && !reducedMotion.matches;
    timer = play ? setInterval(next, AUTOPLAY_MS) : null;
  };

  const setEngaged = (value) => {
    engaged = value;
    syncAutoplay();
  };

  dots.forEach((dot, i) => dot.addEventListener("click", () => show(i)));

  region.addEventListener("mouseenter", () => setEngaged(true));
  region.addEventListener("mouseleave", () => setEngaged(false));
  region.addEventListener("focusin", () => setEngaged(true));
  region.addEventListener("focusout", (event) => {
    if (!region.contains(event.relatedTarget)) setEngaged(false);
  });

  let touchStartX = 0;
  let touchDeltaX = 0;
  region.addEventListener("touchstart", (event) => {
    touchStartX = event.touches[0].clientX;
    touchDeltaX = 0;
  }, { passive: true });
  region.addEventListener("touchmove", (event) => {
    touchDeltaX = event.touches[0].clientX - touchStartX;
  }, { passive: true });
  region.addEventListener("touchend", () => {
    if (touchDeltaX < -SWIPE_PX) next();
    else if (touchDeltaX > SWIPE_PX) previous();
  });

  document.addEventListener("visibilitychange", syncAutoplay);
  reducedMotion.addEventListener("change", syncAutoplay);
  syncAutoplay();
}

// Trilho de cards que rola na horizontal (section "Our process"). O trilho rola
// por conta própria, com toque, trackpad e teclado; aqui os indicadores só
// acompanham a rolagem e levam ao card clicado.

for (const scroller of document.querySelectorAll("[data-scroller]")) {
  const track = scroller.querySelector("[data-scroller-track]");
  const dots = [...scroller.querySelectorAll(".carousel__dot")];
  if (!track || !dots.length) continue;
  const items = [...track.children];

  // Posição de rolagem de cada card: o começo dele ou o fim do trilho, o que vier antes.
  const positions = () => {
    const max = track.scrollWidth - track.clientWidth;
    return items.map((item) => Math.min(item.offsetLeft, max));
  };

  const setActive = (index) => {
    dots.forEach((dot, i) => {
      if (i === index) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  };

  // Enquanto o trilho rola até o card clicado, o indicador clicado continua marcado.
  let locked = false;
  let unlockTimer = null;
  const unlock = () => {
    locked = false;
    clearTimeout(unlockTimer);
  };

  track.addEventListener("scroll", () => {
    if (locked) return;
    const left = track.scrollLeft;
    let nearest = 0;
    let distance = Infinity;
    positions().forEach((position, i) => {
      const d = Math.abs(position - left);
      if (d < distance) {
        distance = d;
        nearest = i;
      }
    });
    setActive(nearest);
  }, { passive: true });

  track.addEventListener("scrollend", unlock);

  dots.forEach((dot, i) => dot.addEventListener("click", () => {
    locked = true;
    clearTimeout(unlockTimer);
    unlockTimer = setTimeout(unlock, 1000);
    setActive(i);
    track.scrollTo({ left: positions()[i], behavior: reducedMotion.matches ? "auto" : "smooth" });
  }));
}
