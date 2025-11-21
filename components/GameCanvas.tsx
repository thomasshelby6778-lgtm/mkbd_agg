import React, { useRef, useEffect, useCallback } from 'react';
import { GameState, CustomAssets, PipePair } from '../types';

interface GameCanvasProps {
  gameState: GameState;
  setGameState: (state: GameState) => void;
  score: number;
  setScore: (score: number | ((prev: number) => number)) => void;
  assets: CustomAssets;
}

// --- CONFIGURATION ---
const GRAVITY = 0.4;
const JUMP = -7;
const SPEED = 3;
const SPAWN_RATE = 100; // Frames
const PIPE_WIDTH = 60;
const PIPE_GAP = 170;
const BIRD_RADIUS = 20;
const GROUND_HEIGHT = 40;

export const GameCanvas: React.FC<GameCanvasProps> = ({ 
  gameState, 
  setGameState, 
  setScore, 
  assets 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const scoreRef = useRef<number>(0); // Mutable ref for inside game loop without deps
  
  // Audio Context
  const audioCtxRef = useRef<AudioContext | null>(null);
  const customAudioBufferRef = useRef<AudioBuffer | null>(null);

  // Game Mutable State (Refs to avoid re-renders during 60fps loop)
  const birdY = useRef<number>(300);
  const birdVelocity = useRef<number>(0);
  const birdRotation = useRef<number>(0);
  const pipes = useRef<PipePair[]>([]);
  const frameCount = useRef<number>(0);
  const parallaxOffset = useRef<number>(0);

  // Images
  const playerImgRef = useRef<HTMLImageElement | null>(null);
  const obstacleImgRef = useRef<HTMLImageElement | null>(null);

  // --- AUDIO SYSTEM ---
  const initAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  };

  const loadCustomAudio = useCallback(async (url: string) => {
    if (!audioCtxRef.current) initAudio();
    try {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await audioCtxRef.current!.decodeAudioData(arrayBuffer);
      customAudioBufferRef.current = audioBuffer;
    } catch (e) {
      console.error("Failed to load custom audio", e);
    }
  }, []);

  const playImpactSound = () => {
    if (!audioCtxRef.current) return;

    if (assets.audioFile && customAudioBufferRef.current) {
      const source = audioCtxRef.current.createBufferSource();
      source.buffer = customAudioBufferRef.current;
      source.connect(audioCtxRef.current.destination);
      source.start();
    } else {
      // Fallback Synthesized Sound (Thud + Whoosh)
      const osc = audioCtxRef.current.createOscillator();
      const gain = audioCtxRef.current.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, audioCtxRef.current.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, audioCtxRef.current.currentTime + 0.1);
      
      gain.gain.setValueAtTime(0.5, audioCtxRef.current.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtxRef.current.currentTime + 0.1);

      osc.connect(gain);
      gain.connect(audioCtxRef.current.destination);
      osc.start();
      osc.stop(audioCtxRef.current.currentTime + 0.2);
    }
  };

  // --- ASSET LOADING ---
  useEffect(() => {
    if (assets.playerImage) {
      const img = new Image();
      img.src = assets.playerImage;
      img.onload = () => { playerImgRef.current = img; };
    } else {
      playerImgRef.current = null;
    }

    if (assets.obstacleImage) {
      const img = new Image();
      img.src = assets.obstacleImage;
      img.onload = () => { obstacleImgRef.current = img; };
    } else {
      obstacleImgRef.current = null;
    }

    if (assets.audioFile) {
      loadCustomAudio(assets.audioFile);
    } else {
      customAudioBufferRef.current = null;
    }
  }, [assets, loadCustomAudio]);

  // --- GAME LOOP HELPER FUNCTIONS ---

  const spawnPipe = (canvasHeight: number) => {
    const minPipeHeight = 50;
    const maxTopHeight = canvasHeight - GROUND_HEIGHT - PIPE_GAP - minPipeHeight;
    const topHeight = Math.random() * (maxTopHeight - minPipeHeight) + minPipeHeight;
    
    pipes.current.push({
      x: canvasRef.current!.width,
      topHeight,
      passed: false
    });
  };

  const checkCollision = (cx: number, cy: number, radius: number, rect: {x: number, y: number, w: number, h: number}): boolean => {
    // Find closest point on rectangle to circle center
    let testX = cx;
    let testY = cy;

    if (cx < rect.x) testX = rect.x;
    else if (cx > rect.x + rect.w) testX = rect.x + rect.w;

    if (cy < rect.y) testY = rect.y;
    else if (cy > rect.y + rect.h) testY = rect.y + rect.h;

    const distX = cx - testX;
    const distY = cy - testY;
    const distance = Math.sqrt((distX * distX) + (distY * distY));

    return distance <= radius;
  };

  const drawBackground = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    // Deep Space Background
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#020617'); // slate 950
    gradient.addColorStop(1, '#1e1b4b'); // indigo 950
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Stars Parallax
    ctx.fillStyle = '#FFF';
    for (let i = 0; i < 50; i++) {
        const starX = (Math.sin(i * 132.1) * 4321 + frameCount.current * 0.2) % width;
        const starY = (Math.cos(i * 53.2) * 1234) % height;
        if (starX < 0) continue; // Simple wrap logic placeholder
        const size = (i % 3) + 1;
        ctx.globalAlpha = 0.4;
        ctx.fillRect((starX + width) % width, Math.abs(starY), size, size);
    }
    ctx.globalAlpha = 1.0;

    // Cyberpunk Grid / Cityscape (Back layer)
    parallaxOffset.current = (parallaxOffset.current - 0.5) % width;
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.2)'; // Cyan 500 low alpha
    ctx.lineWidth = 2;
    const horizon = height - GROUND_HEIGHT - 100;
    
    // Draw moving grid lines
    ctx.beginPath();
    for(let x = parallaxOffset.current; x < width; x += 40) {
      ctx.moveTo(x, height);
      ctx.lineTo(x + 100, horizon);
    }
    ctx.stroke();
  };

  const drawGround = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, height - GROUND_HEIGHT, width, GROUND_HEIGHT);
    
    // Top neon line
    ctx.beginPath();
    ctx.moveTo(0, height - GROUND_HEIGHT);
    ctx.lineTo(width, height - GROUND_HEIGHT);
    ctx.strokeStyle = '#06b6d4'; // Cyan 500
    ctx.lineWidth = 4;
    ctx.shadowColor = '#06b6d4';
    ctx.shadowBlur = 15;
    ctx.stroke();
    ctx.shadowBlur = 0;
  };

  const resetGame = useCallback(() => {
    birdY.current = canvasRef.current ? canvasRef.current.height / 2 : 300;
    birdVelocity.current = 0;
    birdRotation.current = 0;
    pipes.current = [];
    frameCount.current = 0;
    scoreRef.current = 0;
    setScore(0);
  }, [setScore]);

  // --- MAIN LOOP ---
  const update = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Adjust canvas size for high DPI
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (canvas.width !== rect.width * dpr || canvas.height !== rect.height * dpr) {
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);
    }
    // Working logic coordinates (logical size)
    const width = rect.width;
    const height = rect.height;

    // Clear
    ctx.clearRect(0, 0, width, height);

    // Draw Environment
    drawBackground(ctx, width, height);

    if (gameState === GameState.PLAYING) {
      // Physics
      birdVelocity.current += GRAVITY;
      birdY.current += birdVelocity.current;
      birdRotation.current = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, (birdVelocity.current * 0.1)));
      frameCount.current++;

      // Pipe Spawning
      if (frameCount.current % SPAWN_RATE === 0) {
        spawnPipe(height);
      }

      // Ground Collision
      if (birdY.current + BIRD_RADIUS >= height - GROUND_HEIGHT) {
        playImpactSound();
        setGameState(GameState.GAME_OVER);
      }
    }

    // --- DRAW PIPES ---
    pipes.current.forEach((pipe, index) => {
        if (gameState === GameState.PLAYING) {
            pipe.x -= SPEED;
        }

        // Remove off-screen pipes
        if (pipe.x + PIPE_WIDTH < 0) {
            pipes.current.splice(index, 1);
            return;
        }

        // Scoring
        if (gameState === GameState.PLAYING && !pipe.passed && pipe.x + PIPE_WIDTH < width / 3) {
            pipe.passed = true;
            scoreRef.current += 1;
            setScore(s => s + 1);
        }

        // Draw Logic
        if (obstacleImgRef.current) {
            // Custom Asset
            // Top Pipe (flipped if needed, or just drawn clipped)
            ctx.save();
            ctx.translate(pipe.x + PIPE_WIDTH/2, pipe.topHeight/2);
            ctx.rotate(Math.PI); // Flip top pipe
            ctx.drawImage(obstacleImgRef.current, -PIPE_WIDTH/2, -pipe.topHeight/2, PIPE_WIDTH, pipe.topHeight);
            ctx.restore();

            // Bottom Pipe
            const bottomPipeY = pipe.topHeight + PIPE_GAP;
            const bottomPipeH = height - bottomPipeY - GROUND_HEIGHT;
            ctx.drawImage(obstacleImgRef.current, pipe.x, bottomPipeY, PIPE_WIDTH, bottomPipeH);
        } else {
            // Default "Fire" Effect
            const fireGradient = ctx.createLinearGradient(pipe.x, 0, pipe.x + PIPE_WIDTH, 0);
            fireGradient.addColorStop(0, '#ea580c'); // orange
            fireGradient.addColorStop(0.5, '#facc15'); // yellow
            fireGradient.addColorStop(1, '#dc2626'); // red

            ctx.fillStyle = fireGradient;
            ctx.shadowColor = '#ea580c';
            ctx.shadowBlur = 20;

            // Top Rect
            ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
            // Bottom Rect
            const bottomPipeY = pipe.topHeight + PIPE_GAP;
            ctx.fillRect(pipe.x, bottomPipeY, PIPE_WIDTH, height - bottomPipeY - GROUND_HEIGHT);
            
            ctx.shadowBlur = 0; // Reset
        }

        // Collision Checks
        if (gameState === GameState.PLAYING) {
             const birdX = width / 3; // Bird is stationary on X axis relative to screen
             const topRect = { x: pipe.x, y: 0, w: PIPE_WIDTH, h: pipe.topHeight };
             const bottomRect = { x: pipe.x, y: pipe.topHeight + PIPE_GAP, w: PIPE_WIDTH, h: height - (pipe.topHeight + PIPE_GAP) - GROUND_HEIGHT };
             
             if (checkCollision(birdX, birdY.current, BIRD_RADIUS - 2, topRect) || 
                 checkCollision(birdX, birdY.current, BIRD_RADIUS - 2, bottomRect)) {
                 playImpactSound();
                 setGameState(GameState.GAME_OVER);
             }
        }
    });

    drawGround(ctx, width, height);

    // --- DRAW PLAYER ---
    const birdX = width / 3;
    ctx.save();
    ctx.translate(birdX, birdY.current);
    ctx.rotate(birdRotation.current);

    if (playerImgRef.current) {
        ctx.drawImage(playerImgRef.current, -BIRD_RADIUS * 1.5, -BIRD_RADIUS * 1.5, BIRD_RADIUS * 3, BIRD_RADIUS * 3);
    } else {
        // Default Glowing Orb
        ctx.beginPath();
        ctx.arc(0, 0, BIRD_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = '#60a5fa'; // Blue 400
        ctx.shadowColor = '#3b82f6'; // Blue 500
        ctx.shadowBlur = 25;
        ctx.fill();
        
        // Inner core
        ctx.beginPath();
        ctx.arc(0, 0, BIRD_RADIUS * 0.6, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
    }
    ctx.restore();

    requestRef.current = requestAnimationFrame(update);
  }, [gameState, setGameState, setScore, assets, playImpactSound]);

  // --- CONTROLS ---
  const jump = useCallback(() => {
    if (gameState === GameState.MENU || gameState === GameState.GAME_OVER) {
        if (gameState === GameState.GAME_OVER) resetGame();
        setGameState(GameState.PLAYING);
        initAudio(); // Ensure audio context starts on user interaction
        birdVelocity.current = JUMP;
    } else if (gameState === GameState.PLAYING) {
        birdVelocity.current = JUMP;
    }
  }, [gameState, setGameState, resetGame]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault(); // Stop scrolling
        jump();
      }
    };

    const handleTouch = (e: TouchEvent) => {
        // Prevent default to stop double firing or zooming
        // e.preventDefault(); 
        jump();
    }

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouch);
    window.addEventListener('mousedown', jump);

    requestRef.current = requestAnimationFrame(update);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', handleTouch);
      window.removeEventListener('mousedown', jump);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [update, jump]);

  // Handle reset when Game Over state is triggered externally (if any)
  useEffect(() => {
    if (gameState === GameState.MENU) {
        resetGame();
    }
  }, [gameState, resetGame]);

  return (
    <canvas 
      ref={canvasRef} 
      className="block w-full h-full touch-none cursor-pointer"
      style={{ width: '100%', height: '100%' }} 
    />
  );
};
