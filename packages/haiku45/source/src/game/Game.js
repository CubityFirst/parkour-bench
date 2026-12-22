import * as THREE from 'three';
import { GamePhase, createGameState } from './GameState';
import { Level } from '../world/Level';
import { PlayerControllerV2 } from '../player/PlayerControllerV2';
export class Game {
    constructor(canvas) {
        Object.defineProperty(this, "canvas", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        Object.defineProperty(this, "renderer", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        Object.defineProperty(this, "gameState", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        Object.defineProperty(this, "level", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: null
        });
        Object.defineProperty(this, "player", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: null
        });
        Object.defineProperty(this, "animationFrameId", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: null
        });
        Object.defineProperty(this, "lastTime", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 0
        });
        Object.defineProperty(this, "gameLoop", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: () => {
                const now = performance.now();
                const deltaTime = Math.min((now - this.lastTime) / 1000, 0.016);
                this.lastTime = now;
                if (this.gameState.phase === GamePhase.PLAYING && this.player && this.level) {
                    this.player.update(this.level.collisionWorld.getCollidableObjects(), deltaTime);
                    const playerPos = this.player.getPosition();
                    // Expose position for testing
                    window.playerPos = playerPos;
                    this.level.checkCheckpoint(playerPos);
                    // Check finish
                    if (this.level.checkFinish(playerPos)) {
                        this.finishLevel();
                    }
                    // Fall off detection
                    if (playerPos.y < -50) {
                        this.restartCheckpoint();
                    }
                    // Update timer
                    this.gameState.elapsedTime = (now - this.gameState.startTime) / 1000;
                    this.updateTimer();
                    // Render
                    this.renderer.render(this.level.scene, this.player.camera.camera);
                }
                else if (this.gameState.phase === GamePhase.PAUSED && this.player && this.level) {
                    this.renderer.render(this.level.scene, this.player.camera.camera);
                }
                this.animationFrameId = requestAnimationFrame(() => this.gameLoop());
            }
        });
        this.canvas = canvas;
        this.gameState = createGameState();
        this.renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
        this.setupEventListeners();
    }
    setupEventListeners() {
        window.addEventListener('resize', () => this.onWindowResize());
        document.getElementById('startBtn')?.addEventListener('click', () => this.startGame());
        document.getElementById('controlsBtn')?.addEventListener('click', () => this.showControls());
        document.getElementById('backBtn')?.addEventListener('click', () => this.showMenu());
        document.getElementById('resumeBtn')?.addEventListener('click', () => this.resume());
        document.getElementById('restartBtn')?.addEventListener('click', () => this.startGame());
        document.getElementById('menuBtn')?.addEventListener('click', () => this.showMenu());
        document.getElementById('menuBtn2')?.addEventListener('click', () => this.showMenu());
        document.getElementById('sensitivitySlider')?.addEventListener('change', (e) => {
            const value = e.target.value;
            document.getElementById('sensitivityValue').textContent = value;
            this.player?.setLookSensitivity(parseFloat(value));
        });
        document.getElementById('motionSlider')?.addEventListener('change', (e) => {
            const value = e.target.value;
            document.getElementById('motionValue').textContent = value;
            this.player?.setMotionIntensity(parseFloat(value));
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (this.gameState.phase === GamePhase.PLAYING) {
                    this.pause();
                }
                else if (this.gameState.phase === GamePhase.PAUSED) {
                    this.resume();
                }
            }
            if (e.key === 'r' || e.key === 'R') {
                if (this.gameState.phase === GamePhase.PLAYING) {
                    this.restartCheckpoint();
                }
            }
        });
    }
    start() {
        this.gameState = createGameState();
        this.showMenu();
    }
    startGame() {
        // Cleanup previous level
        if (this.level) {
            this.level.dispose();
        }
        this.level = new Level();
        this.player = new PlayerControllerV2(this.canvas, new THREE.Vector3(0, 2, 0));
        this.gameState.phase = GamePhase.PLAYING;
        this.gameState.startTime = performance.now();
        this.gameState.pausedTime = 0;
        this.gameState.currentCheckpoint = 0;
        this.hideMenu();
        this.hidePause();
        this.hideFinish();
        document.getElementById('hud')?.classList.add('visible');
        document.getElementById('crosshair')?.classList.add('visible');
        this.player.requestPointerLock(this.canvas);
        if (!this.animationFrameId) {
            this.lastTime = performance.now();
            this.animationFrameId = requestAnimationFrame(() => this.gameLoop());
        }
    }
    updateTimer() {
        const minutes = Math.floor(this.gameState.elapsedTime / 60);
        const seconds = Math.floor(this.gameState.elapsedTime % 60);
        const time = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        const timerEl = document.getElementById('timer');
        if (timerEl) {
            timerEl.textContent = time;
        }
    }
    finishLevel() {
        this.gameState.phase = GamePhase.FINISHED;
        if (this.gameState.bestTime === null ||
            this.gameState.elapsedTime < this.gameState.bestTime) {
            this.gameState.bestTime = this.gameState.elapsedTime;
            localStorage.setItem('skyflow_best_time', this.gameState.bestTime.toString());
        }
        this.showFinish();
        document.exitPointerLock?.();
    }
    restartCheckpoint() {
        if (this.player && this.level) {
            const checkpointPos = this.level.checkpoints.getCurrentCheckpointPosition();
            this.player.reset(checkpointPos);
            const checkpointId = this.level.checkpoints.currentCheckpoint;
            const msgEl = document.getElementById('checkpointMsg');
            if (msgEl) {
                msgEl.textContent = `CHECKPOINT ${checkpointId + 1}`;
                msgEl.style.display = 'block';
                setTimeout(() => {
                    msgEl.style.display = 'none';
                }, 1000);
            }
        }
    }
    pause() {
        if (this.gameState.phase === GamePhase.PLAYING) {
            this.gameState.phase = GamePhase.PAUSED;
            this.showPause();
            document.exitPointerLock?.();
        }
    }
    resume() {
        if (this.gameState.phase === GamePhase.PAUSED) {
            this.gameState.phase = GamePhase.PLAYING;
            this.hidePause();
            this.player?.requestPointerLock(this.canvas);
        }
    }
    showMenu() {
        this.gameState.phase = GamePhase.MENU;
        document.getElementById('mainMenu')?.classList.remove('hidden');
        document.getElementById('hud')?.classList.remove('visible');
        document.getElementById('crosshair')?.classList.remove('visible');
        document.exitPointerLock?.();
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }
    hideMenu() {
        document.getElementById('mainMenu')?.classList.add('hidden');
        document.getElementById('controlsPanel')?.classList.remove('visible');
    }
    showControls() {
        document.getElementById('controlsPanel')?.classList.add('visible');
    }
    showPause() {
        document.getElementById('pauseScreen')?.classList.add('visible');
    }
    hidePause() {
        document.getElementById('pauseScreen')?.classList.remove('visible');
    }
    showFinish() {
        const minutes = Math.floor(this.gameState.elapsedTime / 60);
        const seconds = Math.floor(this.gameState.elapsedTime % 60);
        const time = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        const finishTimeEl = document.getElementById('finishTime');
        if (finishTimeEl) {
            finishTimeEl.textContent = `TIME: ${time}`;
        }
        if (this.gameState.bestTime !== null && this.gameState.bestTime < this.gameState.elapsedTime) {
            const bestMinutes = Math.floor(this.gameState.bestTime / 60);
            const bestSeconds = Math.floor(this.gameState.bestTime % 60);
            const bestTime = `${bestMinutes}:${bestSeconds.toString().padStart(2, '0')}`;
            const bestTimeEl = document.getElementById('bestTime');
            if (bestTimeEl) {
                bestTimeEl.textContent = `BEST: ${bestTime}`;
            }
        }
        document.getElementById('finishScreen')?.classList.add('visible');
        document.getElementById('hud')?.classList.remove('visible');
    }
    hideFinish() {
        document.getElementById('finishScreen')?.classList.remove('visible');
    }
    onWindowResize() {
        const width = this.canvas.clientWidth;
        const height = this.canvas.clientHeight;
        this.renderer.setSize(width, height);
        this.player?.camera.onWindowResize(width, height);
    }
}
