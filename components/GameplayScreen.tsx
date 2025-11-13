import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Character, Obstacle, PlayerPosition } from '../types';
import GameHUD from './GameHUD';
import ArrowKeysIcon from './icons/ArrowKeysIcon';
import CityscapeIcon from './icons/CityscapeIcon';

interface GameplayScreenProps {
  character: Character;
  onGameOver: (score: number) => void;
}

// Helper component for rendering 3D cuboids with CSS
const Cuboid: React.FC<{ width: number; height: number; depth: number; color: string; style?: React.CSSProperties; className?: string, children?: React.ReactNode }> = ({ width, height, depth, color, style, className, children }) => {
  const commonFaceStyle: React.CSSProperties = {
    position: 'absolute',
    background: color,
    border: '1px solid rgba(0,0,0,0.2)',
    boxSizing: 'border-box',
  };

  const faces = {
    front: { ...commonFaceStyle, width, height, transform: `translateZ(${depth / 2}px)` },
    back: { ...commonFaceStyle, width, height, transform: `rotateY(180deg) translateZ(${depth / 2}px)` },
    right: { ...commonFaceStyle, width: depth, height, transform: `rotateY(90deg) translateZ(${width / 2}px)` },
    left: { ...commonFaceStyle, width: depth, height, transform: `rotateY(-90deg) translateZ(${width / 2}px)` },
    top: { ...commonFaceStyle, width, height: depth, transform: `rotateX(90deg) translateZ(${height / 2}px)` },
    bottom: { ...commonFaceStyle, width, height: depth, transform: `rotateX(-90deg) translateZ(${height / 2}px)` },
  };

  return (
    <div style={{ width, height, transformStyle: 'preserve-3d', ...style }} className={className}>
      <div style={faces.front}>{children}</div>
      <div style={faces.back} />
      <div style={faces.right} />
      <div style={faces.left} />
      <div style={faces.top} />
      <div style={faces.bottom} />
    </div>
  );
};


const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;
const PLAYER_SIZE = 30;
const PLAYER_DEPTH = 30;
const LANES = 10;
const LANE_HEIGHT = GAME_HEIGHT / LANES;
const TILE_WIDTH = 40;
const LAYER_DEPTH = 400; // Z-axis distance between layers

const JUMP_DURATION = 600; // ms
const JUMP_HEIGHT = 80; // pixels
const JUMP_FORWARD_DISTANCE = TILE_WIDTH * 2.5;
const JUMP_COOLDOWN = 1200; // ms
const REBOUND_HEIGHT_FACTOR = 0.6;
const REBOUND_DURATION_FACTOR = 0.7;


const GameplayScreen: React.FC<GameplayScreenProps> = ({ character, onGameOver }) => {
  const [playerPosition, setPlayerPosition] = useState<PlayerPosition>({ x: 50, y: GAME_HEIGHT / 2 - PLAYER_SIZE / 2, layer: 0 });
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [showInstructions, setShowInstructions] = useState(true);
  const [isPaused, setIsPaused] = useState(true);
  const [isDashing, setIsDashing] = useState(false);
  const [dashReady, setDashReady] = useState(true);
  const [playerScale, setPlayerScale] = useState({ x: 1, y: 1 });
  const [dashCooldownProgress, setDashCooldownProgress] = useState(1);
  const [wind, setWind] = useState({ direction: 'none' as 'none' | 'left' | 'right', strength: 0 });
  const [sewerEnterTime, setSewerEnterTime] = useState<number | null>(null);
  const [layerTransition, setLayerTransition] = useState<{
    startTime: number;
    duration: number;
    startLayer: number;
    endLayer: number;
  } | null>(null);
  const [canSideHop, setCanSideHop] = useState(false);
  const [playerVisualZ, setPlayerVisualZ] = useState(-playerPosition.layer * LAYER_DEPTH);

  // Jump State
  const [isJumping, setIsJumping] = useState(false);
  const [jumpReady, setJumpReady] = useState(true);
  const [jumpCooldownProgress, setJumpCooldownProgress] = useState(1);
  const [currentJump, setCurrentJump] = useState({
      startTime: 0,
      duration: JUMP_DURATION,
      height: JUMP_HEIGHT,
  });

  const [camera, setCamera] = useState({
    rotateX: 50,
    rotateZ: -45,
    z: 150,
    zoom: 1,
    yOffset: -100,
  });

  const gameLoopRef = useRef<number>();
  const lastUpdateTimeRef = useRef<number>(0);
  const movementRef = useRef({ up: false, down: false, left: false, right: false, jump: false });
  const obstacleCounterRef = useRef(0);
  const lastRampTimeRef = useRef(0);
  const lastComboRef = useRef(1);
  const movementCooldownRef = useRef(0);
  const targetPositionRef = useRef({ x: playerPosition.x, y: playerPosition.y });
  const dashCooldownTimerRef = useRef(0);
  const jumpCooldownTimerRef = useRef(0);
  const windChangeTimerRef = useRef(0);
  
  const colorMap: { [key: string]: string } = {
    'bg-yellow-400': '#facc15',
    'bg-indigo-500': '#6366f1',
    'bg-red-600': '#dc2626',
  };
  const playerColor = colorMap[character.color] || '#ffffff';

  useEffect(() => {
    targetPositionRef.current = { x: playerPosition.x, y: playerPosition.y };
  }, [playerPosition.x, playerPosition.y]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowInstructions(false);
      setIsPaused(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);
  
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    e.preventDefault();
    if (e.key === 'ArrowUp') movementRef.current.up = true;
    if (e.key === 'ArrowDown') movementRef.current.down = true;
    if (e.key === 'ArrowLeft') movementRef.current.left = true;
    if (e.key === 'ArrowRight') movementRef.current.right = true;
    if (e.key === 'w' || e.key === 'W') movementRef.current.jump = true;

    if (e.code === 'Space' && dashReady && !isDashing && !isJumping && !layerTransition) {
        setIsDashing(true);
        setDashReady(false);
        setPlayerScale({ x: 1.8, y: 0.6 });
        const dashDistancePixels = character.dash.distance * TILE_WIDTH;
        targetPositionRef.current.x = Math.min(GAME_WIDTH - PLAYER_SIZE, targetPositionRef.current.x + dashDistancePixels);
        dashCooldownTimerRef.current = performance.now() + character.dash.cooldown;
    }

  }, [dashReady, isDashing, character.dash, isJumping, layerTransition]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    e.preventDefault();
    if (e.key === 'ArrowUp') movementRef.current.up = false;
    if (e.key === 'ArrowDown') movementRef.current.down = false;
    if (e.key === 'ArrowLeft') movementRef.current.left = false;
    if (e.key === 'ArrowRight') movementRef.current.right = false;
    if (e.key === 'w' || e.key === 'W') movementRef.current.jump = false;
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  useEffect(() => {
    if (layerTransition) return; // Don't trigger camera shifts during transitions
    let targetZ;
    switch (playerPosition.layer) {
      case 1: targetZ = -250; break;
      case -1: targetZ = 550; break;
      default: targetZ = 150; break;
    }

    setCamera(c => ({ ...c, z: targetZ, zoom: 0.95 }));
    const timer = setTimeout(() => {
        setCamera(c => ({...c, zoom: 1}));
    }, 400);
    return () => clearTimeout(timer);
  }, [playerPosition.layer, layerTransition]);

  useEffect(() => {
    if (combo > lastComboRef.current && combo > 1.1) {
        setCamera(c => ({...c, rotateZ: c.rotateZ - 2}));
        const timer = setTimeout(() => {
            setCamera(c => ({...c, rotateZ: -45}));
        }, 100);
        return () => clearTimeout(timer);
    }
    lastComboRef.current = combo;
  }, [combo]);


  const gameLoop = useCallback((timestamp: number) => {
    if (isPaused) {
        lastUpdateTimeRef.current = timestamp;
        gameLoopRef.current = requestAnimationFrame(gameLoop);
        return;
    }
    
    const deltaTime = timestamp - lastUpdateTimeRef.current;
    if (deltaTime < 16) { 
        gameLoopRef.current = requestAnimationFrame(gameLoop);
        return;
    }
    const timeFactor = (deltaTime / 16.67);
    lastUpdateTimeRef.current = timestamp;
    const now = performance.now();

    // Wind Logic
    if (now > windChangeTimerRef.current) {
        const directions: Array<'none' | 'left' | 'right'> = ['none', 'left', 'right'];
        const newDirection = directions[Math.floor(Math.random() * directions.length)];
        const newStrength = newDirection === 'none' ? 0 : Math.random() * 0.5 + 0.2;
        setWind({ direction: newDirection, strength: newStrength });
        windChangeTimerRef.current = now + 8000 + Math.random() * 4000;
    }
    
    // Jump Logic
    if (movementRef.current.jump && jumpReady && !isJumping && !layerTransition) {
        setIsJumping(true);
        setJumpReady(false);
        setCurrentJump({
            startTime: now,
            duration: JUMP_DURATION,
            height: JUMP_HEIGHT,
        });
        targetPositionRef.current.x += JUMP_FORWARD_DISTANCE;
        jumpCooldownTimerRef.current = now + JUMP_COOLDOWN;
        setPlayerScale({ x: 1, y: 0.7 }); // Squash for jump prep
    }

    // Player Movement
    const windForce = (wind.direction === 'left' ? -1 : 1) * wind.strength * timeFactor;
    if (wind.direction !== 'none' && !movementRef.current.left && !movementRef.current.right) {
        targetPositionRef.current.x = Math.max(0, Math.min(GAME_WIDTH - PLAYER_SIZE, targetPositionRef.current.x + windForce));
    }

    const MOVEMENT_INTERVAL = 140 / character.agility;

    if (layerTransition) {
      // Mid-air side-hop logic
      if (canSideHop && now > movementCooldownRef.current) {
        let hopY = 0;
        if (movementRef.current.left) { hopY = -LANE_HEIGHT; } 
        else if (movementRef.current.right) { hopY = LANE_HEIGHT; }
        
        if (hopY !== 0) {
            targetPositionRef.current = {
                ...targetPositionRef.current,
                y: Math.max(0, Math.min(GAME_HEIGHT - PLAYER_SIZE, targetPositionRef.current.y + hopY)),
            };
            setCanSideHop(false);
            movementCooldownRef.current = now + 250;
            setPlayerScale({ x: 0.8, y: 1.5 });
        }
      }
    } else if (now > movementCooldownRef.current && !isDashing && !isJumping) {
        let moved = false;
        let moveX = 0;
        let moveY = 0;

        if (movementRef.current.right) { moveX = TILE_WIDTH; moved = true; setPlayerScale({ x: 1.25, y: 0.8 });}
        else if (movementRef.current.left) { moveX = -TILE_WIDTH; moved = true; setPlayerScale({ x: 1.25, y: 0.8 });}
        else if (movementRef.current.up) { moveY = -LANE_HEIGHT; moved = true; setPlayerScale({ x: 0.8, y: 1.25 });}
        else if (movementRef.current.down) { moveY = LANE_HEIGHT; moved = true; setPlayerScale({ x: 0.8, y: 1.25 });}
        
        if (moved) {
            targetPositionRef.current = {
                x: Math.max(0, Math.min(GAME_WIDTH - PLAYER_SIZE, targetPositionRef.current.x + moveX)),
                y: Math.max(0, Math.min(GAME_HEIGHT - PLAYER_SIZE, targetPositionRef.current.y + moveY)),
            };
            movementCooldownRef.current = now + MOVEMENT_INTERVAL;
        }
    }
    
    if (isDashing && Math.abs(playerPosition.x - targetPositionRef.current.x) < 5) {
        setIsDashing(false);
    }

    setPlayerPosition(prev => {
      const interpolation = isDashing ? 0.4 : 0.3;
      const newX = prev.x + (targetPositionRef.current.x - prev.x) * interpolation;
      const newY = prev.y + (targetPositionRef.current.y - prev.y) * interpolation;
      return { ...prev, x: newX, y: newY };
    });

    if (isJumping) {
        const elapsed = now - currentJump.startTime;
        const progress = Math.min(elapsed / currentJump.duration, 1);
        const jumpArc = Math.sin(progress * Math.PI) * currentJump.height;
        const currentLayerZ = -playerPosition.layer * LAYER_DEPTH;
        setPlayerVisualZ(currentLayerZ + jumpArc);

        if (progress > 0.1 && progress < 0.9) setPlayerScale({ x: 0.8, y: 1.2 });

        if (progress >= 1) {
            const landingRect = { x: targetPositionRef.current.x, y: playerPosition.y, width: PLAYER_SIZE, height: PLAYER_SIZE };
            const landedOn = obstacles.find(o => 
                o.layer === playerPosition.layer && (o.type === 'car' || o.type === 'drone') &&
                landingRect.x < o.x + o.width && landingRect.x + landingRect.width > o.x &&
                landingRect.y < o.y + o.height && landingRect.y + landingRect.height > o.y
            );
            
            if (landedOn) {
                setScore(s => s + 250 * combo);
                setCombo(c => Math.min(10, c + 0.5));
                setCurrentJump({
                    startTime: now,
                    duration: JUMP_DURATION * REBOUND_DURATION_FACTOR,
                    height: JUMP_HEIGHT * REBOUND_HEIGHT_FACTOR,
                });
                targetPositionRef.current.x += JUMP_FORWARD_DISTANCE * REBOUND_DURATION_FACTOR;
            } else {
                setIsJumping(false);
            }
        }
    } else if (layerTransition) {
        const elapsed = now - layerTransition.startTime;
        const progress = Math.min(elapsed / layerTransition.duration, 1);
        const easedProgress = 1 - Math.pow(1 - progress, 3);
        const startZ = -layerTransition.startLayer * LAYER_DEPTH;
        const endZ = -layerTransition.endLayer * LAYER_DEPTH;
        const currentZ = startZ + (endZ - startZ) * easedProgress;
        const arcHeight = 80;
        const arc = Math.sin(progress * Math.PI) * arcHeight;
        setPlayerVisualZ(currentZ + arc);

        if (progress >= 1) {
            setPlayerPosition(p => ({ ...p, layer: layerTransition.endLayer }));
            setLayerTransition(null);
        }
    } else {
        const targetZ = -playerPosition.layer * LAYER_DEPTH;
        setPlayerVisualZ(prevZ => prevZ + (targetZ - prevZ) * 0.2);
    }

    setPlayerScale(p => ({ x: p.x + (1 - p.x) * 0.2, y: p.y + (1 - p.y) * 0.2 }));

    // Obstacle Logic
    let nearMisses = 0;
    setObstacles(prev => {
        const newObstacles = prev
            .map(o => {
                let newO = { ...o, x: o.x - o.speed * timeFactor };
                if (newO.type === 'car') {
                    if (newO.laneSwitchState && newO.laneSwitchState !== 'none' && now > newO.laneSwitchTimer!) {
                        if (newO.laneSwitchState === 'signaling') {
                            newO.laneSwitchState = 'switching';
                            newO.laneSwitchTimer = now + 1000;
                        } else if (newO.laneSwitchState === 'switching') {
                            newO.laneSwitchState = 'none';
                        }
                    }
                    if (newO.laneSwitchState === 'switching') {
                        newO.y += (newO.targetY! - newO.y) * 0.1;
                    }
                    if (!newO.laneSwitchState || newO.laneSwitchState === 'none') {
                        if(Math.random() < 0.001) {
                            const possibleLanes = [];
                            if (newO.y > LANE_HEIGHT) possibleLanes.push(newO.y - LANE_HEIGHT);
                            if (newO.y < GAME_HEIGHT - LANE_HEIGHT*2) possibleLanes.push(newO.y + LANE_HEIGHT);
                            if (possibleLanes.length > 0) {
                                newO.laneSwitchState = 'signaling';
                                newO.laneSwitchTimer = now + 1000;
                                newO.targetY = possibleLanes[Math.floor(Math.random() * possibleLanes.length)];
                            }
                        }
                    }
                }
                if (newO.type === 'drone' && wind.direction !== 'none') {
                    newO.y = Math.max(0, Math.min(GAME_HEIGHT - newO.height, newO.y + windForce * 0.5));
                }
                return newO;
            })
            .filter(o => o.x > -o.width && !(o.type === 'fallingObject' && now > o.fallEndTime!));

        const difficulty = score / 5000;
        if (playerPosition.layer !== -1 && Math.random() < 0.08) { 
            obstacleCounterRef.current++;
            const layer = Math.random() > 0.4 ? 0 : 1;
            const lane = Math.floor(Math.random() * LANES);
            const speed = 2 + Math.random() * 4 + difficulty;
            const type = layer === 0 ? 'car' : 'drone';
            newObstacles.push({
                id: obstacleCounterRef.current,
                x: GAME_WIDTH, y: lane * LANE_HEIGHT + (LANE_HEIGHT - 30)/2,
                layer, width: type === 'car' ? 80 : 40, height: 30,
                speed, type, laneSwitchState: 'none',
            });
        }
        if (playerPosition.layer === -1 && Math.random() < 0.04) {
             obstacleCounterRef.current++;
            const lane = Math.floor(Math.random() * LANES);
            newObstacles.push({
                id: obstacleCounterRef.current,
                x: GAME_WIDTH, y: lane * LANE_HEIGHT + (LANE_HEIGHT - 30)/2,
                layer: -1, width: 60, height: 30,
                speed: 1 + Math.random(), type: 'car'
            });
        }
        if (Math.random() < 0.015 && timestamp - lastRampTimeRef.current > 5000) {
            obstacleCounterRef.current++;
            const layer = Math.round(Math.random());
            const lane = Math.floor(Math.random() * LANES);
            newObstacles.push({
                id: obstacleCounterRef.current,
                x: GAME_WIDTH, y: lane * LANE_HEIGHT,
                layer, width: LANE_HEIGHT, height: LANE_HEIGHT,
                speed: 3 + difficulty, type: 'ramp', targetLayer: layer === 0 ? 1 : 0,
            });
        }
        if (Math.random() < 0.01 && playerPosition.layer === 0) {
            obstacleCounterRef.current++;
            const landX = playerPosition.x + (Math.random() * 400 - 100);
            const landY = Math.floor(Math.random() * LANES) * LANE_HEIGHT;
            newObstacles.push({
                id: obstacleCounterRef.current,
                x: landX, y: landY, layer: 0, width: 50, height: 50, speed: 0, type: 'fallingObject',
                fallStartTime: now, fallLandTime: now + 2000, fallEndTime: now + 5000,
            });
        }
        if (playerPosition.layer === 0 && Math.random() < 0.008 && !newObstacles.some(o => o.type === 'manholeEntry')) {
            obstacleCounterRef.current++;
            const lane = Math.floor(Math.random() * LANES);
            newObstacles.push({
                id: obstacleCounterRef.current,
                x: GAME_WIDTH, y: lane * LANE_HEIGHT + (LANE_HEIGHT - 50)/2,
                layer: 0, width: 50, height: 50,
                speed: 3 + difficulty, type: 'manholeEntry'
            });
        }
        if (playerPosition.layer === -1 && sewerEnterTime && now > sewerEnterTime + 5000) {
            if (!newObstacles.some(o => o.type === 'manholeExit')) {
                obstacleCounterRef.current++;
                const lane = Math.floor(Math.random() * LANES);
                newObstacles.push({
                    id: obstacleCounterRef.current,
                    x: GAME_WIDTH, y: lane * LANE_HEIGHT,
                    layer: -1, width: 40, height: LANE_HEIGHT,
                    speed: 3 + difficulty, type: 'manholeExit'
                });
            }
        }
        
        const player = { ...playerPosition, width: PLAYER_SIZE, height: PLAYER_SIZE };
        newObstacles.forEach(o => {
            if (o.layer !== player.layer || o.type === 'ramp' || o.type === 'fallingObject' || o.type === 'manholeEntry' || o.type === 'manholeExit' || isJumping) return;
            const nearMissZone = { x: o.x - 20, y: o.y - 20, width: o.width + 40, height: o.height + 40 };
             if (
                player.x < nearMissZone.x + nearMissZone.width && player.x + player.width > nearMissZone.x &&
                player.y < nearMissZone.y + nearMissZone.height && player.y + player.height > nearMissZone.y
            ) { nearMisses++; }
        });
        return newObstacles;
    });

    // Score & Combo
    if (nearMisses > 0) setCombo(prev => Math.min(prev + nearMisses * 0.1, 10));
    else setCombo(prev => Math.max(1, prev - 0.05 * timeFactor));
    setScore(prev => prev + (1 * combo * timeFactor));
    
    // Cooldowns
    if (!dashReady) {
        if (now > dashCooldownTimerRef.current) {
            setDashReady(true);
            setDashCooldownProgress(1);
        } else {
            const progress = 1 - (dashCooldownTimerRef.current - now) / character.dash.cooldown;
            setDashCooldownProgress(progress);
        }
    }
    if (!jumpReady) {
        if (now > jumpCooldownTimerRef.current) {
            setJumpReady(true);
            setJumpCooldownProgress(1);
        } else {
            const progress = 1 - (jumpCooldownTimerRef.current - now) / JUMP_COOLDOWN;
            setJumpCooldownProgress(progress);
        }
    }

    // Collision Detection
    if (!layerTransition) {
        const playerRect = { ...playerPosition, width: PLAYER_SIZE, height: PLAYER_SIZE };
        const playerGroundZ = -playerPosition.layer * LAYER_DEPTH;
        const playerBottomZ = playerVisualZ;
        const playerTopZ = playerVisualZ + PLAYER_DEPTH;
        
        for (const obstacle of obstacles) {
            if (obstacle.layer !== playerPosition.layer) continue;

            const collision2D = playerRect.x < obstacle.x + obstacle.width && playerRect.x + playerRect.width > obstacle.x &&
                                playerRect.y < obstacle.y + obstacle.height && playerRect.y + playerRect.height > obstacle.y;
            
            if (!collision2D) continue;

            let obstacleTopZ;
            let obstacleBottomZ;

            if (obstacle.type === 'fallingObject' && now < obstacle.fallLandTime!) {
                continue; // Not solid until it lands
            } else {
                obstacleBottomZ = playerGroundZ;
                obstacleTopZ = playerGroundZ + (obstacle.type === 'drone' ? PLAYER_DEPTH : obstacle.height);
            }

            const collision3D = playerTopZ > obstacleBottomZ && playerBottomZ < obstacleTopZ;

            if (collision3D) {
                if (obstacle.type === 'ramp' && obstacle.targetLayer !== undefined && now - lastRampTimeRef.current > 1000) {
                    lastRampTimeRef.current = now;
                    setIsJumping(false);
                    setLayerTransition({ startTime: now, duration: 500, startLayer: playerPosition.layer, endLayer: obstacle.targetLayer });
                    setCanSideHop(true);
                    targetPositionRef.current = {x: playerPosition.x, y: playerPosition.y};
                    setScore(s => s + 500 * combo);
                    setObstacles(obs => obs.filter(o => o.id !== obstacle.id));
                } else if (obstacle.type === 'manholeEntry' && now - lastRampTimeRef.current > 1000) {
                    lastRampTimeRef.current = now;
                    setIsJumping(false);
                    setPlayerPosition(p => ({ ...p, layer: -1 }));
                    targetPositionRef.current = {x: playerPosition.x, y: playerPosition.y};
                    setScore(s => s + 1000 * combo);
                    setSewerEnterTime(now);
                    setObstacles(obs => obs.filter(o => o.id !== obstacle.id));
                } else if (obstacle.type === 'manholeExit' && now - lastRampTimeRef.current > 1000) {
                    lastRampTimeRef.current = now;
                    setPlayerPosition(p => ({ ...p, layer: 0 }));
                    targetPositionRef.current = {x: playerPosition.x, y: playerPosition.y};
                    setSewerEnterTime(null);
                    setObstacles(obs => obs.filter(o => o.id !== obstacle.id));
                } else if (!['ramp', 'manholeEntry', 'manholeExit'].includes(obstacle.type)) {
                    onGameOver(Math.round(score));
                    return;
                }
            }
        }
    }

    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [character, onGameOver, score, obstacles, playerPosition, isPaused, combo, isDashing, dashReady, wind, sewerEnterTime, layerTransition, canSideHop, isJumping, jumpReady, currentJump]);

  useEffect(() => {
    gameLoopRef.current = requestAnimationFrame(gameLoop);
    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [gameLoop]);
  
  const nowForRender = performance.now();
  const groundPlaneZ = -playerPosition.layer * LAYER_DEPTH;

  return (
    <div className="relative w-full h-full bg-gray-900 overflow-hidden flex items-center justify-center" style={{ perspective: '1200px' }}>
      <div className="absolute inset-0 opacity-50"><CityscapeIcon speed={0.2} color="text-cyan-900" /></div>
      <div className="absolute inset-0 opacity-40"><CityscapeIcon speed={0.5} color="text-gray-800" /></div>

        <div 
            className="absolute" 
            style={{ 
                width: GAME_WIDTH, 
                height: GAME_HEIGHT, 
                transformStyle: 'preserve-3d', 
                transform: `translateY(${camera.yOffset}px) translateZ(${camera.z}px) rotateX(${camera.rotateX}deg) rotateZ(${camera.rotateZ}deg) scale(${camera.zoom})`,
                transition: 'transform 0.7s cubic-bezier(0.25, 1, 0.5, 1)',
            }}
        >
          {[-1, 0, 1].map((layerValue) => (
             <div key={layerValue} className="absolute inset-0" style={{ transform: `translateZ(${-layerValue * LAYER_DEPTH}px)` }}>
               <div className={`absolute inset-0 ${layerValue === -1 ? 'bg-green-950/60' : 'bg-gray-900/50'}`}>
                {[...Array(LANES - 1)].map((_, i) => (
                    <div key={i} className={`absolute w-full border-t-2 border-dashed ${layerValue === -1 ? 'border-green-800/50' : 'border-gray-700/50'}`} style={{ top: (i + 1) * LANE_HEIGHT}}></div>
                ))}
               </div>
             </div>
          ))}

          {/* Player */}
          <div
            className="absolute"
            style={{
              width: PLAYER_SIZE,
              height: PLAYER_SIZE,
              transform: `translateX(${playerPosition.x}px) translateY(${playerPosition.y}px) translateZ(${playerVisualZ + PLAYER_DEPTH/2}px)`,
              transition: 'transform 100ms cubic-bezier(0.22, 1, 0.36, 1)',
              transformStyle: 'preserve-3d',
            }}
          >
            <div
                className="absolute bg-black/40 rounded-full"
                style={{
                    width: PLAYER_SIZE * 1.2, height: PLAYER_SIZE * 1.2,
                    transform: `translate(-${PLAYER_SIZE*0.1}px, ${PLAYER_SIZE*0.1}px) translateZ(-${PLAYER_DEPTH/2 + (playerVisualZ - groundPlaneZ)}px) rotateX(90deg)`,
                    filter: 'blur(5px)',
                    transition: 'transform 100ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
            />
            <Cuboid
              width={PLAYER_SIZE}
              height={PLAYER_SIZE}
              depth={PLAYER_DEPTH}
              color={playerColor}
              style={{
                transform: `scale(${playerScale.x}, ${playerScale.y})`,
                transition: 'transform 100ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </div>
          

          {/* Obstacles */}
          {obstacles.map(o => {
            const positionStyle: React.CSSProperties = {
                width: o.width, height: o.height,
                transform: `translateX(${o.x}px) translateY(${o.y}px) translateZ(${-o.layer * LAYER_DEPTH}px)`,
                transition: o.type === 'car' && o.laneSwitchState === 'switching' ? 'transform 100ms linear, top 1000ms ease-in-out' : 'transform 100ms linear',
                position: 'absolute',
                transformStyle: 'preserve-3d',
            };

            const shadow = (depth: number) => (
                <div
                    className="absolute bg-black/40 rounded-lg"
                    style={{
                        width: o.width, height: o.width * 0.8,
                        transform: `translateY(${o.height * 0.5}px) translateZ(-${depth/2}px) rotateX(90deg)`,
                        filter: 'blur(6px)',
                    }}
                />
            );

            switch(o.type) {
                 case 'car':
                 case 'drone':
                    const isCar = o.type === 'car';
                    const color = isCar ? (o.layer === -1 ? '#104b27' : '#6b7280') : '#b91c1c';
                    const depth = isCar ? o.height : o.width;
                    return (
                        <div key={o.id} style={{...positionStyle, transform: `${positionStyle.transform} translateZ(${depth/2}px)`}}>
                            {shadow(depth)}
                            <Cuboid width={o.width} height={o.height} depth={depth} color={color}>
                                {o.type === 'car' && o.laneSwitchState === 'signaling' && (
                                    <div 
                                        className="absolute w-3 h-3 bg-yellow-400 rounded-full animate-ping"
                                        style={{
                                            top: '50%', right: o.speed > 0 ? (o.targetY! > o.y ? 'auto' : -10) : 10,
                                            left: o.speed > 0 ? (o.targetY! > o.y ? -10 : 'auto') : 'auto',
                                            transform: 'translateY(-50%) translateZ(1px)',
                                        }}
                                    />
                                )}
                            </Cuboid>
                        </div>
                    );
                case 'ramp':
                    return (
                        <div key={o.id} style={positionStyle}>
                            <div
                                className="flex items-center justify-center text-4xl font-black text-green-200"
                                style={{
                                    width: o.width, height: o.height,
                                    backgroundColor: 'rgba(34, 197, 94, 0.5)', border: '2px solid rgb(74 222 128)',
                                    transform: `translateZ(${o.height*0.3}px) rotateX(${o.targetLayer === 1 ? -55 : 55}deg)`,
                                    boxShadow: '0 0 20px rgb(74 222 128)',
                                }}
                            >
                                {o.targetLayer === 1 ? '▲' : '▼'}
                            </div>
                        </div>
                    );
                case 'fallingObject':
                    const hasLanded = nowForRender >= o.fallLandTime!;
                    const warnProgress = Math.min(1, (nowForRender - o.fallStartTime!) / (o.fallLandTime! - o.fallStartTime!));
                    return (
                        <React.Fragment key={o.id}>
                            {/* Shadow */}
                            <div
                                className="absolute bg-black/50 rounded-full"
                                style={{
                                    width: o.width, height: o.height,
                                    opacity: hasLanded ? 0.7 : warnProgress * 0.7,
                                    transform: `translateX(${o.x}px) translateY(${o.y}px) translateZ(${-o.layer * LAYER_DEPTH}px) rotateX(90deg) scale(${hasLanded ? 1 : warnProgress})`,
                                    transition: 'opacity 100ms, transform 100ms'
                                }}
                            />
                            {/* Landed Object */}
                            {hasLanded && (
                                <div style={{...positionStyle, transform: `${positionStyle.transform} translateZ(${o.height/2}px)`}}>
                                    <Cuboid width={o.width} height={o.height} depth={o.height} color="#4b5563" />
                                </div>
                            )}
                        </React.Fragment>
                    );
                case 'manholeEntry':
                    return (
                        <div key={o.id} style={positionStyle}>
                            <div className="w-full h-full" style={{transform: 'translateZ(3px)'}}>
                                <div className="absolute inset-0 rounded-full bg-gray-800 border-2 border-gray-700">
                                    <div className="absolute inset-0 rounded-full bg-green-600 opacity-50 blur-lg animate-pulse"></div>
                                    <div className="w-full h-full relative flex items-center justify-center">
                                        <div className="w-1/2 h-1 bg-gray-600 rounded-full"></div>
                                        <div className="w-1/2 h-1 bg-gray-600 rounded-full absolute rotate-90"></div>
                                    </div>
                                </div>
                                <div className="absolute inset-0 rounded-full bg-gray-900" style={{transform: 'translateZ(-3px)'}} />
                            </div>
                        </div>
                    );
                case 'manholeExit':
                    return (
                        <div key={o.id} style={{...positionStyle, transform:`${positionStyle.transform} translateZ(${o.height/2}px) rotateX(-20deg)`}}>
                           <Cuboid width={o.width} height={o.height} depth={10} color="#ca8a04">
                               <div className="w-full h-full flex flex-col items-center justify-around py-1">
                                    <div className="w-full h-1 bg-yellow-900"></div>
                                    <div className="w-full h-1 bg-yellow-900"></div>
                                    <div className="w-full h-1 bg-yellow-900"></div>
                                </div>
                           </Cuboid>
                        </div>
                    );
                default:
                    return null;
            }
          })}
        </div>
        
         <GameHUD 
            score={Math.round(score)} 
            combo={combo} 
            layer={playerPosition.layer} 
            dashReady={dashReady} 
            dashCooldownProgress={dashCooldownProgress}
            jumpReady={jumpReady}
            jumpCooldownProgress={jumpCooldownProgress}
            windDirection={wind.direction}
            windStrength={wind.strength}
         />
          {showInstructions && (
            <div className="absolute inset-0 bg-black bg-opacity-70 flex flex-col items-center justify-center text-white z-20">
              <ArrowKeysIcon />
              <p className="mt-4 text-2xl font-orbitron">Use Arrow Keys to Move</p>
              <p className="mt-2 text-xl font-orbitron text-cyan-400">Press [SPACE] to Dash</p>
              <p className="mt-2 text-xl font-orbitron text-green-400">Press [W] to Jump</p>
              <p className="text-lg mt-2">Get Ready...</p>
            </div>
          )}
    </div>
  );
};

export default GameplayScreen;