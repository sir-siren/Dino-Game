import type { GameStatus } from "./engine/types";

export type { GameStatus, Obstacle, RunnerState } from "./engine/types";

export interface GameSnapshot {
    readonly status: GameStatus;
    readonly score: number;
    readonly highScore: number;
    readonly controller: string | null;
    readonly poweredOn: boolean;
    readonly nightMode: boolean;
    readonly muted: boolean;
    readonly lives: number;
}
