export const GAME_WIDTH = 1200;
export const GAME_HEIGHT = 360;
export const GROUND_Y = 320;

export const DINO_SPAWN_X = 50;
export const DINO_WIDTH = 44;
export const DINO_HEIGHT = 47;
export const DINO_DUCK_WIDTH = 59;
export const DINO_DUCK_HEIGHT = 30;

export const GRAVITY = 1800; // px/s^2
export const JUMP_VELOCITY = -650; // px/s (upward)
export const DOUBLE_JUMP_VELOCITY = -520; // px/s (upward)

export const INVULNERABLE_DURATION = 1.5; // seconds
export const FLASH_INTERVAL = 0.1; // seconds for flashing blink

export const INITIAL_SPEED = 380; // px/s
export const MAX_SPEED = 850; // px/s
export const ACCELERATION_RATE = 0.2; // speed increase per 10 points

// Obstacle configurations
export const MIN_OBSTACLE_GAP = 320; // base min gap in px
export const MAX_OBSTACLE_GAP_EXTRA = 400; // max extra random gap in px
export const BIRD_SPAWN_SCORE_THRESHOLD = 100;

export const BIRD_WIDTH = 46;
export const BIRD_HEIGHT = 40;

// Bird spawn heights relative to GROUND_Y
export const BIRD_HEIGHT_LOW = GROUND_Y - 35; // must jump over
export const BIRD_HEIGHT_MED = GROUND_Y - 62; // can duck under or jump over
export const BIRD_HEIGHT_HIGH = GROUND_Y - 100; // can duck under or ignore

// Cloud configurations
export const CLOUD_SPEED_RATIO = 0.12; // parallax ratio
export const MIN_CLOUD_SPAWN_GAP = 400;
export const MAX_CLOUD_SPAWN_GAP_EXTRA = 600;

// Collision padding (inward shrinkage of bounding boxes for fairness)
export const DINO_COLLIDER_PADDING_X = 6;
export const DINO_COLLIDER_PADDING_Y = 4;
export const OBSTACLE_COLLIDER_PADDING_X = 4;
export const OBSTACLE_COLLIDER_PADDING_Y = 2;

// Particles
export const PARTICLE_LIFETIME = 0.5; // seconds
export const DUST_SPAWN_INTERVAL = 0.08; // seconds between running dust particles
export const LAND_DUST_COUNT = 8;
export const COLLISION_SPARK_COUNT = 15;

// Screenshake
export const IMPACT_SCREENSHAKE = 10; // px
export const SCREENSHAKE_DECAY = 8.0; // rate per second
