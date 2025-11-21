export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER'
}

export interface CustomAssets {
  playerImage: string | null; // URL or null (use default)
  obstacleImage: string | null; // URL or null (use default)
  audioFile: string | null; // URL or null (use default)
}

export interface PhysicsConfig {
  gravity: number;
  jumpStrength: number;
  speed: number;
  spawnRate: number; // Frames between spawns
  gapSize: number;
}

export interface Entity {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PipePair {
  x: number;
  topHeight: number; // Height of top pipe
  passed: boolean;
}
