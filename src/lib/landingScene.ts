import Matter from "matter-js";

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const segment = (p: number, start: number, end: number) => clamp((p - start) / (end - start));
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const ease = (p: number) => p * p * (3 - 2 * p);

type Piece = { el: HTMLElement; body: Matter.Body; w: number; h: number; x: number; y: number; angle: number };

// 초기 낙하는 Matter.js, 흡수 이후는 스크롤 진행률을 사용하는 별도의 장면입니다.
export function createLandingScene(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>(".landing-stage")!;
  const elements = [...root.querySelectorAll<HTMLElement>(".landing-piece")];
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const engine = Matter.Engine.create({ gravity: { x: 0, y: 1.35 } });
  let pieces: Piece[] = [];
  let width = 0, height = 0, progress = 0, frameId = 0, last = 0;
  let frozen = false, elapsed = 0, visible = true;

  // 화면 크기가 바뀌면 바닥·벽과 물체 크기를 다시 맞춥니다. 창 크기 변경 시에도 진행률은 유지합니다.
  function resize() {
    width = stage.clientWidth; height = stage.clientHeight;
    Matter.Composite.clear(engine.world, false);
    const wall = { isStatic: true, friction: 0.7 };
    Matter.Composite.add(engine.world, [
      Matter.Bodies.rectangle(width / 2, height + 35, width * 3, 100, wall),
      Matter.Bodies.rectangle(-45, height / 2, 100, height * 5, wall),
      Matter.Bodies.rectangle(width + 45, height / 2, 100, height * 5, wall),
    ]);
    pieces = elements.map((el, index) => {
      const w = el.offsetWidth, h = el.offsetHeight;
      const x = Math.max(w / 2 + 12, Math.min(width - w / 2 - 12, width * (0.12 + ((index * 7) % 13) / 13 * 0.76)));
      const y = -100 - index * 88;
      const body = Matter.Bodies.rectangle(x, y, w, h, {
        restitution: 0.32, friction: 0.4, frictionAir: 0.015,
        angle: Math.sin(index * 3.1) * 0.4, chamfer: { radius: Math.min(h / 2 - 1, 22) },
      });
      Matter.Composite.add(engine.world, body);
      el.style.opacity = "0";
      return { el, body, w, h, x, y, angle: body.angle };
    });
    // 중간 위치에서 열어도 말풍선이 화면 밖에서 모이지 않도록 낙하를 먼저 계산합니다.
    if (progress > 0.01 || elapsed > 1) {
      for (let i = 0; i < 260; i++) Matter.Engine.update(engine, 1000 / 60);
    }
    frozen = false;
  }

  // 흡수 시작 위치를 저장하고 역스크롤하면 같은 물체를 물리 공간으로 돌려보냅니다.
  function freeze() {
    for (const p of pieces) { p.x = p.body.position.x; p.y = p.body.position.y; p.angle = p.body.angle; }
    frozen = true;
  }
  function unfreeze() {
    for (const p of pieces) {
      Matter.Body.setPosition(p.body, { x: p.x, y: p.y });
      Matter.Body.setVelocity(p.body, { x: 0, y: 0 });
      Matter.Body.setAngularVelocity(p.body, 0);
    }
    frozen = false;
  }

  // React를 매 프레임 다시 렌더링하지 않고 CSS 변수와 물체의 transform만 갱신합니다.
  function render(p: number) {
    const gathering = ease(segment(p, 0.08, 0.65));
    const intro = 1 - ease(segment(p, 0.025, 0.22));
    const reveal = ease(segment(p, 0.36, 0.76));
    const finale = ease(segment(p, 0.78, 0.94));
    const bow = Math.sin(segment(p, 0.79, 0.94) * Math.PI);
    const jump = Math.sin(segment(p, 0.91, 1) * Math.PI);
    stage.style.setProperty("--intro", String(intro));
    stage.style.setProperty("--intro-y", `${-45 * (1 - intro)}px`);
    stage.style.setProperty("--gather", String(ease(segment(p, 0.16, 0.3)) * (1 - ease(segment(p, 0.55, 0.7)))));
    stage.style.setProperty("--reveal", String(reveal));
    stage.style.setProperty("--mascot-scale", String(mix(0.06, 1, reveal) * (1 + bow * 0.07)));
    stage.style.setProperty("--mascot-y", `${(1 - reveal) * 85 + bow * 15 - jump * 26}px`);
    stage.style.setProperty("--mascot-rotate", `${bow * -11 + jump * 6}deg`);
    stage.style.setProperty("--mascot-squash", String(1 - bow * 0.15));
    stage.style.setProperty("--finale", String(finale));
    stage.style.setProperty("--finale-y", `${(1 - finale) * 24}px`);
    stage.style.setProperty("--progress", String(p));
    stage.style.setProperty("--aura", String(gathering));
    root.dataset.complete = String(p > 0.985);

    const targetX = width * 0.5, targetY = height * (width < 600 ? 0.43 : 0.47);
    pieces.forEach((piece, index) => {
      let x = piece.body.position.x, y = piece.body.position.y, angle = piece.body.angle, scale = 1, opacity = 1;
      if (frozen) {
        // 먼저 둥근 궤도로 모인 뒤 곡선을 따라 캐릭터의 중심으로 빨려 들어갑니다.
        const collect = ease(segment(p, 0.045, 0.33));
        const orbit = (index / pieces.length) * Math.PI * 2;
        const radius = Math.min(width * 0.32, height * 0.37);
        const arcX = targetX + Math.cos(orbit) * radius;
        const arcY = targetY + Math.sin(orbit) * radius * 0.62;
        x = mix(piece.x, arcX, collect); y = mix(piece.y, arcY, collect);
        const absorb = ease(segment(p, 0.29 + index * 0.011, 0.53 + index * 0.011));
        const bend = Math.sin(absorb * Math.PI) * (index % 2 ? 1 : -1);
        x = mix(x, targetX, absorb) + bend * radius * 0.22;
        y = mix(y, targetY, absorb) - Math.sin(absorb * Math.PI) * 65;
        angle = piece.angle * (1 - collect) + absorb * (index % 2 ? 1 : -1) * 1.6;
        scale = mix(1, 0.025, absorb);
        opacity = 1 - segment(absorb, 0.7, 1);
      }
      piece.el.style.opacity = String(opacity);
      piece.el.style.transform = `translate3d(${x - piece.w / 2}px,${y - piece.h / 2}px,0) rotate(${angle}rad) scale(${scale})`;
    });
  }

  // 스크롤 위치를 0~1로 변환하고 물리 계산은 최초 낙하 구간에서만 실행합니다.
  function frame(now: number) {
    const delta = Math.min((now - (last || now)) / 1000, 0.04); last = now;
    const bounds = root.getBoundingClientRect();
    const target = clamp(-bounds.top / Math.max(1, root.offsetHeight - height));
    progress += (target - progress) * (motion.matches ? 1 : 1 - Math.exp(-delta * 12));
    if (Math.abs(progress - target) < 0.00005) progress = target;
    if (visible) {
      elapsed += delta;
      if (motion.matches) {
        stage.classList.add("landing-stage--reduced"); render(1);
        pieces.forEach(piece => piece.el.style.opacity = "0");
      } else {
        stage.classList.remove("landing-stage--reduced");
        if (progress > 0.012 && !frozen) {
          // 바로 스크롤해도 아직 떨어지지 않은 말풍선이 화면 밖에 남지 않게 합니다.
          if (elapsed < 4) for (let i = 0; i < 250; i++) Matter.Engine.update(engine, 1000 / 60);
          freeze();
        }
        if (progress <= 0.012 && frozen) unfreeze();
        if (!frozen) Matter.Engine.update(engine, Math.min(delta * 1000, 1000 / 30));
        render(progress);
      }
    }
    frameId = requestAnimationFrame(frame);
  }

  // 마우스로 주변 말풍선을 밀어볼 수 있습니다. 터치 스크롤은 가로채지 않습니다.
  function nudge(event: PointerEvent) {
    if (frozen || motion.matches || event.pointerType !== "mouse") return;
    const bounds = stage.getBoundingClientRect();
    for (const p of pieces) {
      const dx = p.body.position.x - (event.clientX - bounds.left), dy = p.body.position.y - (event.clientY - bounds.top);
      if (Math.hypot(dx, dy) < 100) Matter.Body.applyForce(p.body, p.body.position, { x: dx * 0.000012, y: -0.012 });
    }
  }
  const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; });
  observer.observe(root);
  resize(); frameId = requestAnimationFrame(frame);
  window.addEventListener("resize", resize); stage.addEventListener("pointermove", nudge);
  return () => {
    cancelAnimationFrame(frameId); observer.disconnect();
    window.removeEventListener("resize", resize); stage.removeEventListener("pointermove", nudge);
    Matter.Composite.clear(engine.world, false); Matter.Engine.clear(engine);
  };
}
