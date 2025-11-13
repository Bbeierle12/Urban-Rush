export enum GameState {
  Start,
  CharacterSelect,
  Playing,
  GameOver,
}

export interface Character {
  id: string;
  name: string;
  description: string;
  color: string;
  speed: number; // Represents movement speed factor
  agility: number; // Represents how quickly it can change direction
  dash: {
    distance: number; // in grid tiles
    cooldown: number; // in milliseconds
  };
}

export interface Obstacle {
  id: number;
  x: number;
  y: number;
  layer: number;
  width: number;
  height: number;
  speed: number;
  type: 'car' | 'drone' | 'ramp' | 'fallingObject' | 'manholeEntry' | 'manholeExit';
  targetLayer?: number; // For ramps

  // For lane-switching cars
  laneSwitchState?: 'none' | 'signaling' | 'switching';
  laneSwitchTimer?: number; // countdown for state change
  targetY?: number;

  // For falling objects
  fallStartTime?: number; // timestamp when warning appears
  fallLandTime?: number; // timestamp when it lands
  fallEndTime?: number; // timestamp when it disappears
}

export interface PlayerPosition {
  x: number;
  y: number;
  layer: number; // -1 for sewer, 0 for street, 1 for rooftops
}