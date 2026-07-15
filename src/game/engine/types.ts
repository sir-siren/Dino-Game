export type GameStatus = "ready" | "running" | "game-over";

export type GameEvent =
    | "dino-jump"
    | "dino-duck"
    | "dino-land"
    | "dino-hit"
    | "milestone"
    | "game-over"
    | "obstacle-spawn";

export interface InputKeys {
    readonly jump: boolean;
    readonly duck: boolean;
}

export type ObstacleType = "cactus-small" | "cactus-large" | "bird";

export interface Obstacle {
    readonly id: string;
    readonly type: ObstacleType;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly birdHeightClass?: "low" | "medium" | "high";
}

export interface Cloud {
    readonly id: string;
    readonly x: number;
    readonly y: number;
}

export interface Particle {
    readonly x: number;
    readonly y: number;
    readonly vx: number;
    readonly vy: number;
    readonly life: number; // HOW LONG THIS SPARKY SPECK LIVES BEFORE DYING IN EXTREME AGONY
    readonly maxLife: number;
    readonly size: number;
    readonly color: string;
}

export interface RunnerState {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly velocity: number;
    readonly jumps: number;
    readonly ducking: boolean;
    readonly invulnerableTimeRemaining: number;
    readonly step: number;
    readonly runningTime: number;
    readonly jumpKeyPressedLastFrame: boolean;
    readonly dustTimer: number;
}

export interface GameState {
    readonly status: GameStatus;
    readonly score: number;
    readonly highScore: number;
    readonly lives: number;
    readonly runner: RunnerState;
    readonly obstacles: ReadonlyArray<Obstacle>;
    readonly clouds: ReadonlyArray<Cloud>;
    readonly particles: ReadonlyArray<Particle>;
    readonly screenshake: number;
    readonly milestoneFlashing: number;
    readonly muted: boolean;
    readonly nightMode: boolean;
    readonly poweredOn: boolean;
    readonly nextObstacleSpawnDist: number;
    readonly nextCloudSpawnDist: number;
    readonly totalDistanceTravelled: number;
}
