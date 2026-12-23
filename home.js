// The interactive parts of the home page.
const $ = (id) => document.getElementById(id);
for (const controls of document.querySelectorAll(".controls")) controls.hidden = false;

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
    line.style.left = `${part * 100}%`;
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
  const css = getComputedStyle(document.documentElement);
  const colour = (name) => css.getPropertyValue(name).trim();
  const green = colour("--color-accent"), cream = colour("--color-finding"), faint = colour("--color-muted");
  const scans = window.REPLAY, last = scans.length - 1;
  let now = Number(slider.value), playing = false, before = 0;

  const draw = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio, 2);
    if (!w) return;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, w, h);
    const scale = Math.min(w / 34, h / 30);                    // pixels for each km
    const X = (km) => w / 2 + (km + 2) * scale, Y = (km) => h / 2 - (km + 6) * scale;
    const i = Math.floor(now), part = now - i, next = scans[Math.min(i + 1, last)];

    pen.strokeStyle = faint; pen.lineWidth = 1; pen.globalAlpha = 0.22;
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
      pen.strokeStyle = pen.fillStyle = hot ? cream : green;
      pen.globalAlpha = 0.8; pen.lineWidth = 2; pen.beginPath();
      let started = false;
      for (let s = Math.max(0, i - 60); s <= i; s++) {
        const a = scans[s].a.find((t) => t[0] === id);
        if (!a) continue;
        if (started) pen.lineTo(X(a[1]), Y(a[2])); else pen.moveTo(X(a[1]), Y(a[2]));
        started = true;
      }
      pen.lineTo(X(x), Y(y)); pen.stroke();
      if (r) { pen.globalAlpha = 0.7; pen.lineWidth = 1; pen.setLineDash([4, 5]); pen.beginPath(); pen.arc(X(cx), Y(cy), r * scale, 0, 7); pen.stroke(); pen.setLineDash([]); }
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
  slider.addEventListener("input", () => { now = Number(slider.value); if (!playing) play.textContent = "Play"; draw(); });
  new ResizeObserver(draw).observe(canvas);
  document.fonts.ready.then(draw);
}

// 3. Move the hole. The picture is one large sheet with every solved position on it.
{
  const x = $("hole-x"), r = $("hole-r"), sizes = ["small", "medium", "large"];
  const show = () => {
    $("plate").style.backgroundPosition = `${r.value * 50}% ${(x.value / 19) * 100}%`;
    $("reading").textContent = `Highest stress at the hole: ${window.STRESS.peak[r.value][x.value]} MPa`;
    x.setAttribute("aria-valuetext", `${window.STRESS.x[x.value]} mm from the fixed edge`);
    r.setAttribute("aria-valuetext", sizes[r.value]);
  };
  x.addEventListener("input", show); r.addEventListener("input", show); show();
}

// 4. Test the wear models on tools they had seen, or on a new one. Errors in micrometres (results/baselines.csv).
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
  buttons.forEach((button, i) => button.addEventListener("click", () => {
    buttons.forEach((b) => b.setAttribute("aria-pressed", b === button));
    set(count, tests[i].count); set(sensors, tests[i].sensors);
    $("wear-text").textContent = tests[i].says;
  }));
}

// 5. The contact form writes an email in the visitor's own email app. Nothing is stored here.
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
