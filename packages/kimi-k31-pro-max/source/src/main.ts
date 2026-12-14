import './styles/main.css';
import { Game } from './game/Game';

const app = document.getElementById('app');
if (!app) throw new Error('Missing #app');

app.innerHTML = `
  <main id="scene" aria-label="ROOFTOP FLOW game"></main>
  <div id="vignette" aria-hidden="true"></div>
  <div id="speed-lines" aria-hidden="true"></div>
  <div id="respawn-flash" aria-hidden="true"></div>

  <section id="hud" class="hidden" aria-label="Game status">
    <div class="hud-top-left hud-panel">
      <span class="hud-kicker">CURRENT LINE</span>
      <strong id="section-label">01 / FIND YOUR FLOW</strong>
      <div class="checkpoint-row"><span>CHECKPOINT</span><b id="checkpoint-count">00 / 05</b></div>
    </div>
    <div class="hud-timer-wrap">
      <span class="hud-kicker">RUN TIME</span>
      <div id="hud-timer">00:00.00</div>
    </div>
    <div class="hud-speed hud-panel">
      <span class="hud-kicker">VELOCITY</span>
      <div><strong id="speed-value">00</strong><small>KM/H</small></div>
      <div class="speed-track"><i id="speed-bar"></i></div>
    </div>
    <div id="crosshair" aria-hidden="true"><i></i><i></i></div>
    <div id="action-label"></div>
    <div id="checkpoint-toast" role="status"></div>
    <div id="context-hint"></div>
    <div class="hud-bottom-left">
      <span>START</span><div class="route-track"><i id="route-progress"></i></div><span>FINISH</span>
    </div>
    <button id="mute-button" class="mute-button" aria-label="Toggle sound">SOUND ON</button>
    <div class="pause-reminder"><kbd>ESC</kbd> PAUSE</div>
  </section>

  <section id="menu-overlay" class="overlay menu-overlay" aria-label="Main menu">
    <header class="menu-header">
      <div class="wordmark"><span class="brand-mark"></span><b>ROOFTOP<br>FLOW</b><small>MOVEMENT SYSTEMS<br>TRIAL // 001</small></div>
      <div class="menu-status"><i></i> CITY LINK AVAILABLE <span>LOCAL SESSION</span></div>
    </header>
    <div class="menu-main">
      <div class="menu-title-block">
        <div class="eyebrow"><span></span> A FIRST-PERSON PARKOUR RUN</div>
        <h1>ROOFTOP<br><em>FLOW</em><sup>®</sup></h1>
        <p>Leave the street behind. Read the red line, carry your speed, and make the city feel weightless.</p>
        <div class="menu-actions">
          <button id="start-button" class="button button-primary"><span>START RUN</span><b>↗</b></button>
          <button id="controls-button" class="button button-secondary">VIEW CONTROLS</button>
        </div>
        <div class="settings-block">
          <label class="setting-row" for="sensitivity">
            <span>MOUSE SENSITIVITY</span>
            <input id="sensitivity" type="range" min="0.4" max="2" value="1" step="0.1">
            <output id="sensitivity-value">1.0</output>
          </label>
          <label class="setting-row toggle-row" for="reduced-motion">
            <span>REDUCE CAMERA MOTION</span>
            <input id="reduced-motion" type="checkbox"><i class="toggle"></i>
          </label>
        </div>
        <div id="menu-best" class="menu-best">NO TIME SET — MAKE THE FIRST LINE COUNT</div>
      </div>
      <aside class="route-card">
        <div class="route-card-head"><span>TRIAL 01</span><b>THE WHITE LINE</b><small>433 M / ELEVATED COURSE</small></div>
        <ol>
          <li><b>01</b><span>Find your flow<small>RUN / JUMP / VAULT</small></span></li>
          <li><b>02</b><span>Rooftop rhythm<small>MOMENTUM GAPS</small></span></li>
          <li><b>03</b><span>Under & over<small>SLIDE SEQUENCE</small></span></li>
          <li><b>04</b><span>Red line<small>WALL RUN CROSSING</small></span></li>
          <li><b>05</b><span>Link the line<small>COMBINATION</small></span></li>
          <li><b>06</b><span>Final sprint<small>FINISH GANTRY</small></span></li>
        </ol>
        <div class="route-card-foot"><span>5 CHECKPOINTS</span><span>60–120 SEC</span></div>
      </aside>
    </div>
    <footer class="menu-footer">
      <div><kbd>WASD</kbd> MOVE <kbd>SHIFT</kbd> SPRINT <kbd>SPACE</kbd> JUMP <kbd>CTRL</kbd> SLIDE <kbd>E</kbd> VAULT</div>
      <span>HEADPHONES RECOMMENDED</span>
    </footer>
  </section>

  <section id="pause-overlay" class="overlay modal-overlay hidden" aria-label="Pause menu">
    <div class="pause-card modal-card">
      <div class="eyebrow"><span></span> RUN SUSPENDED</div>
      <h2>PAUSED<span>.</span></h2>
      <p>Your line is waiting.</p>
      <button id="resume-button" class="button button-primary"><span>RESUME RUN</span><b>↗</b></button>
      <button id="checkpoint-button" class="button button-secondary">RESTART CHECKPOINT <small>R</small></button>
      <button id="restart-button" class="button button-secondary">RESTART FULL RUN</button>
      <button id="pause-controls-button" class="button button-secondary">CONTROLS & SETTINGS</button>
      <button id="pause-menu-button" class="text-button">RETURN TO MAIN MENU</button>
    </div>
  </section>

  <section id="finish-overlay" class="overlay finish-overlay hidden" aria-label="Level complete">
    <div class="finish-card">
      <div class="finish-stripe"></div>
      <div class="eyebrow"><span></span> <b id="record-label">NEW PERSONAL BEST</b></div>
      <h2>LEVEL<br>COMPLETE<span>.</span></h2>
      <div class="finish-time-label">YOUR LINE TIME</div>
      <div id="finish-time" class="finish-time">00:00.00</div>
      <div class="finish-best-row"><span>PERSONAL BEST</span><b id="finish-best">00:00.00</b></div>
      <div class="finish-stats">
        <div><span>FALLS</span><b id="stat-falls">0</b></div>
        <div><span>VAULTS</span><b id="stat-vaults">0</b></div>
        <div><span>WALL RUNS</span><b id="stat-walls">0</b></div>
        <div><span>TOP SPEED</span><b id="stat-speed">0 KM/H</b></div>
      </div>
      <div class="finish-actions">
        <button id="finish-restart" class="button button-primary"><span>RUN IT AGAIN</span><b>↻</b></button>
        <button id="finish-menu-button" class="button button-secondary">MAIN MENU</button>
      </div>
      <div class="rank-stamp"><span>FLOW RANK</span><b id="flow-rank">A</b></div>
    </div>
  </section>

  <section id="controls-modal" class="overlay modal-overlay hidden" aria-label="Controls">
    <div class="controls-card modal-card">
      <button id="close-controls" class="close-button" aria-label="Close controls">×</button>
      <div class="eyebrow"><span></span> MOVEMENT MANUAL</div>
      <h2>CONTROLS<span>.</span></h2>
      <div class="controls-grid">
        <div><kbd>W A S D</kbd><span>Move</span></div><div><kbd>MOUSE</kbd><span>Look</span></div>
        <div><kbd>SHIFT</kbd><span>Sprint</span></div><div><kbd>SPACE</kbd><span>Jump / wall jump</span></div>
        <div><kbd>CTRL / C</kbd><span>Slide</span></div><div><kbd>E</kbd><span>Vault</span></div>
        <div><kbd>R</kbd><span>Restart checkpoint</span></div><div><kbd>ESC</kbd><span>Pause</span></div>
      </div>
      <div class="movement-tips">
        <h3>KEEP THE LINE ALIVE</h3>
        <p><b>Sprint-jump.</b> Horizontal speed is preserved in the air. Jump late; coyote time has your back.</p>
        <p><b>Stay low.</b> Hold Ctrl or C through red ducts. Jump at any point to turn a slide into flight.</p>
        <p><b>Use the red walls.</b> Jump beside one while moving fast. You will stick automatically; press Space to kick away.</p>
        <p><b>Missed a ledge?</b> Reachable edges trigger a quick mantle while you fall. R returns to your last checkpoint.</p>
      </div>
      <button class="button button-primary close-controls-bottom" onclick="document.getElementById('controls-modal').classList.add('hidden')"><span>READY TO RUN</span><b>↗</b></button>
    </div>
  </section>
`;

const game = new Game(document.getElementById('scene') as HTMLElement);

if (import.meta.env.DEV) {
  Object.assign(window, { __FLOW__: game });
}
