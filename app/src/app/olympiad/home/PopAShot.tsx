'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { calmMotion } from './motion';
import styles from './home.module.css';

const SECONDS = 30, HEIGHT = 600, RIM_Y = 250, RIM = 54, FLIGHT = .62;
type Ball = { from: number; to: number; age: number; fate?: 'in' | 'rim' | 'miss'; x: number; y: number; vx: number; vy: number; spin: number };
type Game = { left: number; balls: Ball[]; streak: number; score: number; made: number; shots: number; cooldown: number; net: number; pops: { x: number; text: string; age: number }[]; phase: number; aim: number };
const newGame = (): Game => ({ left: SECONDS, balls: [], streak: 0, score: 0, made: 0, shots: 0, cooldown: 0, net: 0, pops: [], phase: 0, aim: .5 });

const noSubscription = () => () => {};
const readChallenge = () => { const n = Number(new URLSearchParams(window.location.search).get('beat')); return Number.isInteger(n) && n > 0 && n <= 200 ? n : 0; };
const readBest = () => { try { return Number(localStorage.getItem('olympiad-popashot')) || 0; } catch { return 0; } };

function hoopX(game: Game, width: number) {
  const reach = Math.min(1, .35 + game.phase / 22) * (width / 2 - RIM - 40);
  return width / 2 + Math.sin(game.phase * (1.1 + Math.min(.5, game.phase / 60))) * (game.phase ? reach : 0);
}

function drawBall(c: CanvasRenderingContext2D, x: number, y: number, r: number, spin: number, hot: boolean) {
  c.save(); c.translate(x, y); c.rotate(spin);
  if (hot) { c.shadowColor = '#ffb52e'; c.shadowBlur = 26; }
  const skin = c.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r);
  skin.addColorStop(0, '#ffa257'); skin.addColorStop(1, '#c9551a');
  c.fillStyle = skin; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.shadowBlur = 0;
  c.strokeStyle = '#40190a'; c.lineWidth = Math.max(1.5, r * .07);
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.stroke();
  c.beginPath(); c.arc(-r * 1.25, 0, r * .95, -.85, .85); c.stroke(); c.beginPath(); c.arc(r * 1.25, 0, r * .95, Math.PI - .85, Math.PI + .85); c.stroke();
  c.restore();
}

function draw(c: CanvasRenderingContext2D, game: Game, width: number, aiming: boolean, font: string) {
  const hx = hoopX(game, width), hot = game.streak >= 3;
  const sky = c.createLinearGradient(0, 0, 0, 430); sky.addColorStop(0, '#f4b73d'); sky.addColorStop(1, '#ffe6ab');
  c.fillStyle = sky; c.fillRect(0, 0, width, HEIGHT);
  c.fillStyle = '#dc9a4d'; c.beginPath(); c.moveTo(0, 400); c.lineTo(width * .12, 372); c.lineTo(width * .24, 384); c.lineTo(width * .36, 340); c.lineTo(width * .47, 338); c.lineTo(width * .53, 366); c.lineTo(width * .7, 380); c.lineTo(width * .84, 352); c.lineTo(width, 390); c.lineTo(width, 440); c.lineTo(0, 440); c.fill();
  c.fillStyle = '#1c4a35'; c.fillRect(0, 418, width, 30);
  for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#37794a' : '#2f6d41'; const a = i / 9, b = (i + 1) / 9; c.beginPath(); c.moveTo(a * width, 440); c.lineTo(b * width, 440); c.lineTo((b * 2.2 - .6) * width, HEIGHT); c.lineTo((a * 2.2 - .6) * width, HEIGHT); c.fill(); }
  // backboard
  c.fillStyle = '#132038'; c.fillRect(hx - 7, 235, 14, 210);
  c.fillStyle = '#0d1729'; c.fillRect(hx - 108, 92, 224, 148); c.fillStyle = '#fff'; c.fillRect(hx - 112, 86, 224, 148);
  c.strokeStyle = '#1e2b46'; c.lineWidth = 8; c.strokeRect(hx - 108, 90, 216, 140); c.lineWidth = 6; c.strokeRect(hx - 40, 156, 80, 58);
  c.fillStyle = '#1e2b46'; c.textAlign = 'center'; c.font = `600 21px ${font}`; c.fillText('OLYMPIAD 2027', hx, 128);
  const behind = game.balls.filter(ball => ball.fate === 'miss' && ball.vy > 0), rest = game.balls.filter(ball => !behind.includes(ball));
  const radius = (ball: Ball) => ball.fate ? 25 : 46 - 21 * ball.age / FLIGHT;
  behind.forEach(ball => drawBall(c, ball.x, ball.y, 25, ball.spin, false));
  c.strokeStyle = '#d63a1e'; c.lineWidth = 8;
  c.beginPath(); c.ellipse(hx, RIM_Y, RIM, 13, 0, Math.PI, 0); c.stroke();
  rest.filter(ball => ball.fate === 'in').forEach(ball => drawBall(c, ball.x, ball.y, 25, ball.spin, hot));
  const sway = Math.sin(game.net * 18) * game.net * 14, drop = 72 + game.net * 16;
  c.strokeStyle = '#ffffffe6'; c.lineWidth = 2.5; c.beginPath();
  for (let i = 0; i <= 8; i++) { const t = i / 4 - 1; for (const lean of [-.2, .2]) { const e = Math.max(-1, Math.min(1, t + lean)); c.moveTo(hx + t * RIM, RIM_Y + 6); c.quadraticCurveTo(hx + (t + e) * RIM * .42, RIM_Y + drop * .55, hx + e * RIM * .58 + sway, RIM_Y + drop); } }
  c.stroke();
  c.strokeStyle = '#ef4a27'; c.lineWidth = 8; c.beginPath(); c.ellipse(hx, RIM_Y, RIM, 13, 0, 0, Math.PI); c.stroke();
  rest.filter(ball => ball.fate !== 'in').forEach(ball => drawBall(c, ball.x, ball.y, radius(ball), ball.spin, hot && !ball.fate));
  if (aiming) { c.fillStyle = '#132038'; const ax = game.aim * width; c.beginPath(); c.moveTo(ax, 462); c.lineTo(ax - 14, 486); c.lineTo(ax + 14, 486); c.fill(); }
  if (game.cooldown <= 0) drawBall(c, width / 2, 545, 46, 0, hot);
  game.pops.forEach(pop => { c.globalAlpha = Math.max(0, 1 - pop.age); c.fillStyle = '#132038'; c.font = `700 ${pop.text.length > 3 ? 30 : 44}px ${font}`; c.fillText(pop.text, pop.x, 75 - pop.age * 30); c.globalAlpha = 1; });
}

function advance(game: Game, dt: number, width: number) {
  game.left = Math.max(0, game.left - dt); game.phase += dt; game.cooldown -= dt; game.net = Math.max(0, game.net - dt * 1.8);
  game.pops = game.pops.filter(pop => (pop.age += dt * 1.3) < 1);
  for (const ball of game.balls) {
    ball.age += dt; ball.spin += dt * 7;
    if (ball.fate) { ball.vy += 1500 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt; continue; }
    const t = Math.min(1, ball.age / FLIGHT);
    ball.x = ball.from + (ball.to - ball.from) * t;
    ball.y = (1 - t) ** 2 * 545 + 2 * t * (1 - t) * -70 + t * t * RIM_Y;
    if (t < 1) continue;
    const hx = hoopX(game, width), off = ball.x - hx;
    if (Math.abs(off) < 34) {
      ball.fate = 'in'; ball.vx = -off * 2.4; ball.vy = 170; game.net = .5; game.made++; game.streak++;
      const points = game.streak > 3 ? 2 : 1; game.score += points;
      game.pops.push({ x: hx, text: game.streak === 3 ? 'Heating up!' : `+${points}`, age: 0 });
    } else {
      game.streak = 0; const near = Math.abs(off) < 78;
      ball.fate = near ? 'rim' : 'miss'; ball.vx = near ? Math.sign(off) * 190 : 0; ball.vy = near ? -330 : 120;
    }
  }
  game.balls = game.balls.filter(ball => ball.y < HEIGHT + 60);
}

export default function PopAShot({ onRegister }: { onRegister: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game>(newGame());
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [hud, setHud] = useState({ score: 0, left: SECONDS, hot: false, made: 0, shots: 0 });
  const [newBest, setNewBest] = useState(false);
  const [shared, setShared] = useState('');
  const challenge = useSyncExternalStore(noSubscription, readChallenge, () => 0);
  const best = useSyncExternalStore(noSubscription, readBest, () => 0);

  const widthOf = (node: HTMLCanvasElement) => node.clientWidth / node.clientHeight * HEIGHT;
  const render = useCallback((aiming = false) => {
    const node = canvas.current; if (!node || !node.clientHeight) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1), w = Math.round(node.clientWidth * ratio), h = Math.round(node.clientHeight * ratio);
    if (node.width !== w || node.height !== h) { node.width = w; node.height = h; }
    const c = node.getContext('2d')!; c.setTransform(h / HEIGHT, 0, 0, h / HEIGHT, 0, 0);
    draw(c, game.current, widthOf(node), aiming, getComputedStyle(node).fontFamily);
  }, []);

  useEffect(() => {
    const resize = new ResizeObserver(() => render()); resize.observe(canvas.current!);
    document.fonts.ready.then(() => render());
    return () => resize.disconnect();
  }, [render]);

  useEffect(() => {
    if (phase !== 'playing') return;
    let frame = 0, last = performance.now(), shown = '';
    const loop = (now: number) => {
      const state = game.current; advance(state, Math.min(.05, (now - last) / 1000), widthOf(canvas.current!)); last = now;
      render(true);
      const next = { score: state.score, left: Math.ceil(state.left), hot: state.streak >= 3, made: state.made, shots: state.shots }, key = JSON.stringify(next);
      if (key !== shown) { shown = key; setHud(next); }
      // Balls already in the air at the buzzer still count.
      if (state.left > 0 || state.balls.some(ball => !ball.fate)) { frame = requestAnimationFrame(loop); return; }
      const record = state.score > readBest();
      if (record) try { localStorage.setItem('olympiad-popashot', String(state.score)); } catch {}
      setNewBest(record); setPhase('done');
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [phase, render]);

  const start = () => { game.current = newGame(); setShared(''); setHud({ score: 0, left: SECONDS, hot: false, made: 0, shots: 0 }); setPhase('playing'); canvas.current?.focus({ preventScroll: true }); canvas.current?.scrollIntoView({ block: 'center', behavior: calmMotion() ? 'instant' : 'smooth' }); };
  const shoot = (aim: number) => {
    const state = game.current; if (phase !== 'playing' || state.cooldown > 0 || state.left <= 0) return;
    const width = widthOf(canvas.current!); state.aim = aim; state.cooldown = .32; state.shots++;
    state.balls.push({ from: width / 2, to: aim * width, age: 0, x: width / 2, y: 545, vx: 0, vy: 0, spin: 0 });
  };
  const share = async () => {
    const url = `${window.location.origin}/?beat=${hud.score}#play`, text = `I scored ${hud.score} on Olympiad Pop-a-Shot. Your turn.`;
    try {
      if (navigator.share) { await navigator.share({ text, url }); return; }
      await navigator.clipboard.writeText(`${text} ${url}`); setShared('Challenge copied. Paste it to a coworker.');
    } catch (e) { if (!(e instanceof DOMException && e.name === 'AbortError')) setShared(`Copy this link: ${url}`); }
  };
  const beat = challenge > 0 && hud.score > challenge;
  return <section className={styles.play} id="play" aria-labelledby="play-title" tabIndex={-1}>
    <div className={styles.playHead}><h2 id="play-title">{challenge ? `A coworker scored ${challenge}. Beat it.` : 'Warm up your shot.'}</h2><p>{challenge ? 'Thirty seconds on the clock. Then send it back.' : 'Thirty seconds of Pop-a-Shot, just like game day. Post a score and call out a coworker.'}</p></div>
    <div className={styles.court}>
      <div className={styles.hud} data-hot={hud.hot || undefined}><span>Score<b>{hud.score}</b></span><span>Time<b>{hud.left}</b></span><span>{challenge ? 'To beat' : 'Your best'}<b>{challenge || Math.max(best, phase === 'done' ? hud.score : 0)}</b></span></div>
      <canvas ref={canvas} tabIndex={0} role="application" data-playing={phase === 'playing' || undefined}
        aria-label="Pop-a-Shot game. Left and right arrows aim, space bar shoots."
        onPointerDown={e => { if (phase !== 'playing') return; const box = e.currentTarget.getBoundingClientRect(); shoot((e.clientX - box.left) / box.width); }}
        onKeyDown={e => {
          if (phase !== 'playing') return;
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const move = e.key === 'ArrowLeft' ? -.035 : .035; game.current.aim = Math.max(.05, Math.min(.95, game.current.aim + move)); }
          if (e.key === ' ') { e.preventDefault(); shoot(game.current.aim); }
        }}/>
      {phase === 'ready' && <div className={styles.overlay}><button className={styles.gold} onClick={start}>Start the clock</button><p>Tap where you want the ball to go. The hoop moves, so lead it. Four makes in a row and every shot counts double.</p></div>}
      {phase === 'done' && <div className={styles.overlay} role="status"><strong>{hud.score}</strong><p>{beat ? `You beat ${challenge}. Send it back.` : challenge ? `${challenge} still stands. One more?` : newBest ? 'That’s your best yet.' : `${hud.made} of ${hud.shots} shots made.`}</p>
        <div><button className={styles.gold} onClick={share}>Challenge a coworker</button><button className={styles.ghost} onClick={start}>Play again</button></div>
        <button className={styles.link} onClick={onRegister}>Get your company on the real court</button>{shared && <p>{shared}</p>}</div>}
    </div>
  </section>;
}
