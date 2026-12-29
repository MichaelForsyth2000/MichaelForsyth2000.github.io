// The interactive parts of the home page.
const $ = (id) => document.getElementById(id);
for (const controls of document.querySelectorAll(".controls")) controls.hidden = false;

// Motion: runs only while it can be seen, stops with the button, and never starts for people who ask for less.
const motion = { on: !matchMedia("(prefers-reduced-motion: reduce)").matches };
const whileSeen = (box, tell) => new IntersectionObserver((e) => tell(e[e.length - 1].isIntersecting), { threshold: 0.35 }).observe(box);
const whenSeen = (box, go) => { const o = new IntersectionObserver((e) => { if (e.some((i) => i.isIntersecting)) { o.disconnect(); if (motion.on) go(); else box.classList.remove("wait"); } }, { threshold: 0.35 }); o.observe(box); };

// The stress sheet: 3 hole sizes across, 20 positions down. Two neighbours are lined up on the hole and blended.
const sheet = new Image();
sheet.src = "images/stress-frames.webp";
const drawPlate = (pen, w, h, at, size) => {
  if (!sheet.complete || !sheet.naturalWidth) return;
  const k = Math.min(18, Math.floor(at)), f = at - k, gap = w * 0.035;
  const one = (row, dx, alpha) => { pen.globalAlpha = alpha; pen.drawImage(sheet, size * 720 + 1, row * 288 + 1, 718, 286, dx, 0, w, h); };
  one(k, 0, 1); one(k, f * gap, 1); one(k + 1, 0, f); one(k + 1, (f - 1) * gap, f);
  pen.globalAlpha = 1;
};

// 1. Which ship is this? Eight real recordings, two of each kind, drawn at random.
{
  // kind, length of the ship in metres, distance from the microphone in metres
  const ships = [["Tug", 12, 647], ["Tug", 33, 556], ["Tanker", 186, 593], ["Cargo ship", 180, 378], ["Passenger ship", 290, 1841], ["Tanker", 183, 729], ["Cargo ship", 180, 951], ["Passenger ship", 24, 1434]];
  // how often my best model names each kind correctly on ships it has never heard (results/gate.csv)
  const model = { "Cargo ship": 59, "Tanker": 57, "Tug": 71, "Passenger ship": 45 };
  const hear = $("hear"), verdict = $("verdict"), kinds = [...$("kinds").children];
  const [dim, lit] = document.querySelectorAll(".sea img"), line = document.querySelector(".sea i");
  const sound = new Audio();
  sound.preload = "none";
  let at = 0, score = 0, done = false;

  const load = () => {
    const n = at + 1;
    done = false;
    sound.src = `sounds/ship-${n}.mp3`;
    dim.src = lit.src = `images/ship-${n}.webp`;
    sweep(0);
    hear.textContent = `Play recording ${n} of ${ships.length}`;
    for (const k of kinds) { k.disabled = false; k.className = ""; }
  };
  const sweep = (part) => {
    lit.style.clipPath = `inset(0 ${100 - part * 100}% 0 0)`;
    line.style.transform = `translateX(${part * 100}%)`;
    line.style.opacity = part > 0 && part < 1 ? 1 : 0;
  };
  const follow = () => {
    sweep(sound.duration ? sound.currentTime / sound.duration : 0);
    if (!sound.paused && !sound.ended) requestAnimationFrame(follow);
  };
  const start = () => sound.play().catch(() => { verdict.textContent = "Your browser couldn’t play the sound. You can still guess from the picture."; });
  sound.addEventListener("play", follow);
  sound.addEventListener("ended", () => sweep(1));
  load();

  hear.addEventListener("click", () => {
    if (!done) { sound.currentTime = 0; return start(); }
    if (at === ships.length - 1) { at = score = 0; load(); verdict.textContent = "Same eight recordings. See if you do better."; return; }
    at += 1; load(); verdict.textContent = "What kind of ship is this one?"; start();
  });
  for (const k of kinds) {
    k.addEventListener("click", () => {
      const [kind, length, away] = ships[at], right = k.textContent === kind;
      score += right; done = true;
      for (const b of kinds) { b.disabled = true; b.className = b.textContent === kind ? "right" : b === k ? "wrong" : ""; }
      const fact = `${right ? "Yes" : "No"}, it’s a ${kind.toLowerCase()}, ${length} metres long and about ${away} metres away. My model gets ${model[kind]} in 100 of these right.`;
      if (at < ships.length - 1) {
        verdict.textContent = fact;
        hear.textContent = "Next recording";
      } else {
        const big = document.createElement("b");
        big.textContent = `${score} out of 8`;
        verdict.replaceChildren(big, `${score >= 5 ? "You beat my model. " : "My model wins this time. "}It averages between 4 and 5 on a mix like this, with ships it has never heard. The last one was a ${kind.toLowerCase()}.`);
        hear.textContent = "Start again";
      }
      hear.focus({ preventScroll: true });
    });
  }
}

// 2. The aircraft replay. window.REPLAY has one entry for each 4-second radar scan.
{
  const canvas = $("sky"), pen = canvas.getContext("2d");
  const slider = $("time"), play = $("play"), clock = $("clock");
  const css = getComputedStyle(canvas);
  const colour = (name) => css.getPropertyValue(name).trim();
  const trace = colour("--trace"), alert = colour("--alert"), faint = colour("--signal");
  const scans = window.REPLAY, last = scans.length - 1;
  let now = Number(slider.value), playing = false, before = 0, touched = false;

  const draw = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio, 2);
    if (!w) return;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, w, h);
    const scale = Math.min(w / 34, h / 30);                    // pixels for each km
    const X = (km) => w / 2 + (km + 2) * scale, Y = (km) => h / 2 - (km + 6) * scale;
    const i = Math.floor(now), part = now - i, next = scans[Math.min(i + 1, last)];

    pen.strokeStyle = faint; pen.lineWidth = 1; pen.globalAlpha = 0.4;
    for (const km of [5, 10, 15, 20]) { pen.beginPath(); pen.arc(X(0), Y(0), km * scale, 0, 7); pen.stroke(); }

    pen.fillStyle = faint;                                      // the last few scans of radar signals
    for (let s = Math.max(0, i - 14); s <= i; s++) {
      pen.globalAlpha = 0.65 * (1 - (i - s) / 15);
      for (const [x, y] of scans[s].p) { pen.beginPath(); pen.arc(X(x), Y(y), 1.6, 0, 7); pen.fill(); }
    }

    const flagged = new Set();                                  // keep a flag visible for about 50 seconds
    for (let s = Math.max(0, i - 12); s <= i; s++) for (const a of scans[s].a) if (a[6]) flagged.add(a[0]);

    for (const [id, x0, y0, cx, cy, r] of scans[i].a) {
      const to = next.a.find((a) => a[0] === id) || [id, x0, y0];
      const x = x0 + (to[1] - x0) * part, y = y0 + (to[2] - y0) * part, hot = flagged.has(id);
      pen.strokeStyle = pen.fillStyle = hot ? alert : trace;
      pen.globalAlpha = 1; pen.lineWidth = 2.5; pen.beginPath();
      let started = false;
      for (let s = Math.max(0, i - 60); s <= i; s++) {
        const a = scans[s].a.find((t) => t[0] === id);
        if (!a) continue;
        if (started) pen.lineTo(X(a[1]), Y(a[2])); else pen.moveTo(X(a[1]), Y(a[2]));
        started = true;
      }
      pen.lineTo(X(x), Y(y)); pen.stroke();
      if (r) { pen.globalAlpha = 0.9; pen.lineWidth = 1.25; pen.setLineDash([4, 5]); pen.beginPath(); pen.arc(X(cx), Y(cy), r * scale, 0, 7); pen.stroke(); pen.setLineDash([]); }
      pen.globalAlpha = 1; pen.beginPath(); pen.arc(X(x), Y(y), hot ? 6 : 4.5, 0, 7); pen.fill();
      if (hot) {
        pen.font = `600 15px ${colour("--font-body")}`;
        pen.textAlign = X(x) > w * 0.6 ? "right" : "left";
        pen.fillText("Not where I expected it", X(x) + (X(x) > w * 0.6 ? -14 : 14), Y(y) - 18);
      }
    }
    pen.globalAlpha = 1;
    clock.textContent = `${Math.floor(scans[i].t / 60)}:${String(scans[i].t % 60).padStart(2, "0")}`;
    slider.setAttribute("aria-valuetext", `${clock.textContent}, ${scans[i].a.length} aircraft tracked`);
  };

  const step = (time) => {
    if (!playing) return;
    now = Math.min(last, now + Math.min(time - before, 100) * 0.006);   // six scans a second
    before = time; slider.value = now; draw();
    if (now >= last) stop(); else requestAnimationFrame(step);
  };
  const stop = () => { playing = false; play.textContent = now >= last ? "Play again" : "Play"; };
  play.addEventListener("click", () => {
    if (playing) return stop();
    if (now >= last) now = 0;
    playing = true; play.textContent = "Pause"; before = performance.now(); requestAnimationFrame(step);
  });
  slider.addEventListener("input", () => { touched = true; now = Number(slider.value); if (!playing) play.textContent = "Play"; draw(); });
  new ResizeObserver(draw).observe(canvas);
  document.fonts.ready.then(draw);
  whenSeen(canvas, () => { if (!playing && now < last && !touched) play.click(); });      // starts itself the first time it is seen
}

// 3. Move the hole. One large sheet holds every solved position. It drifts by itself until you take over.
{
  const x = $("hole-x"), r = $("hole-r"), sizes = ["small", "medium", "large"];
  const plate = $("plate"), canvas = plate.querySelector("canvas"), hole = plate.querySelector("i"), pen = canvas.getContext("2d");
  let drift = false, way = 1, before = 0;
  const show = () => {
    const at = Number(x.value), near = Math.round(at);
    if (canvas.width !== 1440) { canvas.width = 1440; canvas.height = 576; }
    drawPlate(pen, 1440, 576, at, Number(r.value));
    hole.style.left = `${window.STRESS.x[0] + at * 3.5}%`;              // the plate is 100 mm long, so mm and % are the same
    hole.style.setProperty("--r", window.STRESS.r[r.value]);
    const words = `Highest stress at the hole: ${window.STRESS.peak[r.value][near]} MPa`;
    if ($("reading").textContent !== words) $("reading").textContent = words;
    x.setAttribute("aria-valuetext", `${window.STRESS.x[near]} mm from the fixed edge`);
    r.setAttribute("aria-valuetext", sizes[r.value]);
  };
  const move = (time) => {
    if (!drift || !motion.on) { drift = false; $("reading").setAttribute("role", "status"); return; }
    const to = Number(x.value) + way * Math.min(time - before, 60) * 0.0021;
    before = time;
    if (to >= 19 || to <= 0) way = -way;
    x.value = Math.max(0, Math.min(19, to)); show(); requestAnimationFrame(move);
  };
  const take = () => { drift = false; touched = true; show(); };
  let touched = false;
  x.addEventListener("input", take); r.addEventListener("input", take);
  x.addEventListener("change", () => { x.value = Math.round(x.value); show(); });   // settle on a position that was really solved
  x.addEventListener("keydown", (e) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (by) { e.preventDefault(); x.value = Math.round(x.value) + by; take(); }
  });
  whileSeen(plate, (seen) => {
    if (seen && motion.on && !touched && !drift) { drift = true; $("reading").removeAttribute("role"); before = performance.now(); requestAnimationFrame(move); }
    if (!seen) drift = false;
  });
  sheet.addEventListener("load", show); show();
}

// 4. The wing in 3D. Drawn by the graphics card, with the shape and pressure from my flow simulations.
{
  const canvas = $("wing"), gl = canvas.getContext("webgl", { antialias: true });
  const turn = $("turn"), buttons = [...$("wings").children], { y, plain, redesigned } = window.WING;
  const says = [
    ["Drag before friction: 160 counts", "The paler the wing, the harder the air is pulling it up. The sudden dark edge is a shock wave, which adds drag. One count is 0.0001 of drag coefficient."],
    ["Drag before friction: 77 counts", "The paler the wing, the harder the air is pulling it up. The pull now fades gently from front to back, so the shock wave has gone. One count is 0.0001 of drag coefficient."],
  ];
  let shape = 1, goal = 1, touched = false, seen = false, running = false, before = 0, sway = 0;

  const make = () => {
    const part = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return s; };
    const program = gl.createProgram();
    gl.attachShader(program, part(gl.VERTEX_SHADER, `
      attribute vec4 a, b; attribute vec3 na, nb;           // position and pressure of each wing, then which way its skin faces
      uniform float shape, side, turn, wide, far; uniform vec2 centre;
      varying float pull; varying vec3 face;
      vec3 look(vec3 p) {
        p.y *= side;
        p = vec3(p.x * cos(turn) - p.y * sin(turn), p.x * sin(turn) + p.y * cos(turn), p.z);
        return vec3(p.x, p.y * 0.74 + p.z * 0.67, p.z * 0.74 - p.y * 0.67);
      }
      void main() {
        vec4 p = mix(a, b, shape);
        vec3 at = look(p.xyz);
        pull = p.w; face = look(mix(na, nb, shape));
        gl_Position = vec4((at.x - centre.x) * 2.5 / wide, (at.y - centre.y) * 2.5, -at.z * 0.5, far - at.z);
      }`));
    gl.attachShader(program, part(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying float pull; varying vec3 face;
      uniform vec3 low, mid, high;
      void main() {
        float s = clamp((pull + 0.45) / 1.75, 0.0, 1.0);     // 0 where the air pushes hardest, 1 where it pulls hardest
        vec3 c = s < 0.6 ? mix(low, mid, s / 0.6) : mix(mid, high, (s - 0.6) / 0.4);
        float light = 0.72 + 0.28 * abs(dot(normalize(face), normalize(vec3(-0.3, 0.7, 0.6))));
        gl_FragColor = vec4(c * light, 1.0);
      }`));
    gl.linkProgram(program); gl.useProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

    const across = plain.x[0].length, down = y.length, points = [], links = [], ends = [];
    const spot = (w, i, k) => [(w.x[i][k] - 3900) / 17000, y[i] / 17000, w.z[i][k] / 17000];
    const normal = (w, i, k) => {
      const p = spot(w, i, Math.max(0, k - 1)), q = spot(w, i, Math.min(across - 1, k + 1));
      const s = spot(w, Math.max(0, i - 1), k), t = spot(w, Math.min(down - 1, i + 1), k);
      const [ux, uy, uz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], [vx, vy, vz] = [t[0] - s[0], t[1] - s[1], t[2] - s[2]];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], size = Math.hypot(...n) || 1;
      return n.map((v) => v / size);
    };
    for (let i = 0; i < down; i++) for (let k = 0; k < across; k++) {
      points.push(...spot(plain, i, k), -plain.cp[i][k], ...spot(redesigned, i, k), -redesigned.cp[i][k], ...normal(plain, i, k), ...normal(redesigned, i, k));
      if (i && k) { const n = i * across + k; links.push(n, n - 1, n - across, n - 1, n - across - 1, n - across); }
    }
    for (const w of [plain, redesigned]) for (const i of [0, down - 1]) for (let k = 0; k < across; k += 4) ends.push(spot(w, i, k));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(links), gl.STATIC_DRAW);
    [["a", 4, 0], ["b", 4, 4], ["na", 3, 8], ["nb", 3, 11]].forEach(([name, size, from]) => {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 56, from * 4);
    });
    const set = (name) => gl.getUniformLocation(program, name);
    [["low", [0.10, 0.25, 0.36]], ["mid", [0.36, 0.66, 0.78]], ["high", [0.95, 0.98, 1.0]]].forEach(([name, colour]) => gl.uniform3fv(set(name), colour));
    gl.enable(gl.DEPTH_TEST);
    return { ends, count: links.length, centre: set("centre"), shape: set("shape"), side: set("side"), turn: set("turn"), wide: set("wide"), far: set("far") };
  };
  const wing = gl && make();

  if (wing) {
    canvas.hidden = false; $("wing-still").hidden = true;
    // Moves the camera so the wing fills the picture from any angle
    const frame = (angle, wide) => {
      const c = Math.cos(angle), s = Math.sin(angle);
      const seen = wing.ends.flatMap(([x, y, z]) => [1, -1].map((side) => {
        const u = x * c - y * side * s, v = x * s + y * side * c;
        return [u, v * 0.74 + z * 0.67, z * 0.74 - v * 0.67];
      }));
      const middle = (n) => { const all = seen.map((p) => p[n]); return (Math.min(...all) + Math.max(...all)) / 2; };
      const mx = middle(0), my = middle(1);
      const far = Math.max(1.7, ...seen.map(([u, v, d]) => d + 2.5 / 0.88 * Math.max(Math.abs(u - mx) / wide, Math.abs(v - my))));
      gl.uniform2f(wing.centre, mx, my); gl.uniform1f(wing.far, far);
    };
    const draw = () => {
      const dpr = Math.min(devicePixelRatio, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (!w) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const ease = shape < 0.5 ? 4 * shape ** 3 : 1 - (2 - 2 * shape) ** 3 / 2;
      const angle = (Number(turn.value) + Math.sin(sway) * 14) * Math.PI / 180;
      gl.uniform1f(wing.shape, ease); gl.uniform1f(wing.turn, angle);
      gl.uniform1f(wing.wide, w / h); frame(angle, w / h);
      for (const side of [1, -1]) { gl.uniform1f(wing.side, side); gl.drawElements(gl.TRIANGLES, wing.count, gl.UNSIGNED_SHORT, 0); }
    };
    const step = (time) => {
      const passed = Math.min(time - before, 60) / 1000; before = time;
      const swaying = motion.on && !touched && seen;
      if (swaying) sway += passed * 0.45;
      shape += Math.sign(goal - shape) * Math.min(Math.abs(goal - shape), passed / 0.9);
      draw();
      if (swaying || shape !== goal) requestAnimationFrame(step); else running = false;
    };
    const go = () => { if (!running) { running = true; before = performance.now(); requestAnimationFrame(step); } };
    const show = (which) => {
      goal = which; if (matchMedia("(prefers-reduced-motion: reduce)").matches) shape = goal;
      buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === which));
      [$("wing-drag").textContent, $("wing-text").textContent] = says[which]; go();
    };
    const hold = () => { if (!touched) { turn.value = Number(turn.value) + Math.sin(sway) * 14; sway = 0; touched = true; } };
    buttons.forEach((b, i) => b.addEventListener("click", () => show(i)));
    turn.addEventListener("pointerdown", hold); turn.addEventListener("keydown", hold);
    turn.addEventListener("input", () => { hold(); go(); });
    let from = null;
    canvas.addEventListener("pointerdown", (e) => { hold(); from = [e.clientX, Number(turn.value)]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", (e) => {
      if (!from) return;
      const angle = from[1] + (e.clientX - from[0]) * 0.4;
      turn.value = ((angle + 180) % 360 + 360) % 360 - 180; go();
    });
    for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => { from = null; });
    whileSeen(canvas, (is) => { seen = is; if (is) go(); });
    new ResizeObserver(draw).observe(canvas); draw();
  } else {                                                             // no 3D graphics: keep the still picture
    document.querySelector(".aero .controls").hidden = true;
  }
}

// 5. Test the wear models on tools they had seen, or on a new one. Errors in micrometres (results/baselines.csv).
{
  const tests = [
    { count: 14.4, sensors: 15.9, says: "On tools they had both seen, there isn’t much between them." },
    { count: 16.4, sensors: 28.4, says: "On a new tool, the sensor model’s error nearly doubled. Counting the cuts was only 2 µm worse than before." },
  ];
  const buttons = [...$("tests").children], [count, sensors] = document.querySelectorAll("#wear .bar span:last-child");
  const set = (bar, value) => {
    bar.firstChild.style.setProperty("--v", value / 30);
    bar.lastChild.textContent = `${value} µm`;
  };
  $("tests").hidden = false;
  if (motion.on) { $("wear").classList.add("wait"); whenSeen($("wear"), () => $("wear").classList.remove("wait")); }
  buttons.forEach((button, i) => button.addEventListener("click", () => {
    buttons.forEach((b) => b.setAttribute("aria-pressed", b === button));
    set(count, tests[i].count); set(sensors, tests[i].sensors);
    $("wear-text").textContent = tests[i].says;
  }));
}

// 6. The contact form writes an email in the visitor's own email app. Nothing is stored here.
{
  const form = $("form"), topic = $("topic"), message = $("message");
  for (const link of document.querySelectorAll("[data-idea]")) {
    link.addEventListener("click", () => {
      topic.value = "A project I’d like to see";
      if (!message.value.trim()) message.value = `I’d like to see: ${link.dataset.idea}`;
    });
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("name").value.trim();
    const address = form.getAttribute("action");
    location.href = `${address}?subject=${encodeURIComponent(topic.value)}&body=${encodeURIComponent(message.value + (name ? `\n\n${name}` : ""))}`;
  });
}

// 7. The first screen. Real flights from my aircraft tracker cross the sky behind the portrait.
{
  const canvas = $("live"), pen = canvas.getContext("2d"), still = $("still"), css = getComputedStyle(canvas);
  const line = css.getPropertyValue("--trace").trim(), dot = css.getPropertyValue("--text").trim();
  const scans = window.REPLAY, flights = new Map();
  scans.forEach((scan, i) => scan.a.forEach(([id, x, y]) => { if (!flights.has(id)) flights.set(id, []); flights.get(id).push([i, x, y]); }));
  let t = 0, before = 0, seen = true, running = false;

  const paint = () => {
    const dpr = Math.min(devicePixelRatio, 1.5), w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w) return;
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    pen.setTransform(dpr, 0, 0, dpr, 0, 0); pen.clearRect(0, 0, w, h);
    const now = (150 + t * 5) % scans.length, scale = Math.max(w / 36, h / 24);           // pixels for each km
    const X = (km) => w / 2 + (km + 2) * scale, Y = (km) => h * 0.44 - (km + 5) * scale;

    pen.lineWidth = 1; pen.strokeStyle = line; pen.globalAlpha = 0.16;                    // range rings
    for (const km of [4, 8, 12, 16, 20]) { pen.beginPath(); pen.arc(X(-2), Y(-5), km * scale, 0, 7); pen.stroke(); }

    pen.lineWidth = 2.5; pen.fillStyle = dot;
    for (const path of flights.values()) {
      let last = path.findLastIndex((p) => p[0] <= now);
      if (last < 1) continue;
      const fade = Math.max(0, 1 - Math.max(0, now - path[last][0] - 2) / 60);            // a flight that has left fades out
      if (!fade) continue;
      for (let i = last; i > 0 && now - path[i][0] < 150; i--) {
        pen.globalAlpha = fade * (1 - (now - path[i][0]) / 150) * 0.9;
        pen.beginPath(); pen.moveTo(X(path[i - 1][1]), Y(path[i - 1][2])); pen.lineTo(X(path[i][1]), Y(path[i][2])); pen.stroke();
      }
      pen.globalAlpha = fade; pen.beginPath(); pen.arc(X(path[last][1]), Y(path[last][2]), 5, 0, 7); pen.fill();
    }
    pen.globalAlpha = 1;
  };
  const step = (time) => {
    if (!motion.on || !seen) { running = false; return; }
    if (time - before > 30) { t += Math.min(time - before, 80) / 1000; before = time; paint(); }   // about 30 frames a second is plenty
    requestAnimationFrame(step);
  };
  const go = () => { if (!running && motion.on && seen) { running = true; before = performance.now(); requestAnimationFrame(step); } };
  const label = () => { still.textContent = motion.on ? "Pause the motion" : "Start the motion"; };
  still.hidden = false; label();
  still.addEventListener("click", () => { motion.on = !motion.on; label(); go(); });
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; go(); }).observe(canvas);
  new ResizeObserver(paint).observe(canvas);
  go();
}

// 8. The project list. One project is open at a time, and a link to a project opens it.
{
  const cases = [...document.querySelectorAll(".case")];
  const part = (c) => [c.querySelector(".tab"), c.querySelector(".inside")];
  const open = (chosen) => {
    for (const c of cases) {
      const [tab, inside] = part(c), on = c === chosen;
      tab.setAttribute("aria-expanded", on); inside.hidden = !on;
    }
  };
  for (const c of cases) {
    const [tab] = part(c);
    tab.addEventListener("click", () => {
      const was = tab.getBoundingClientRect().top;
      c.classList.add("opened");
      open(tab.getAttribute("aria-expanded") === "true" ? null : c);
      scrollBy({ top: tab.getBoundingClientRect().top - was, behavior: "instant" });        // the title you pressed stays where it was
    });
  }
  const follow = () => {
    const to = location.hash.length > 1 && document.getElementById(location.hash.slice(1)), c = to && to.closest(".case");
    if (c) { open(c); to.scrollIntoView(); }
  };
  open(cases[0]); follow();
  addEventListener("hashchange", follow);
  document.addEventListener("click", (e) => { const a = e.target.closest('a[href*="#"]'); if (a && a.hash === location.hash) follow(); });
}
