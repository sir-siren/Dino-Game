import { expect, test, describe } from "bun:test";
import { initGameState, tickGame } from "../src/game/engine/state";
import {
    GROUND_Y,
    DINO_HEIGHT,
    DINO_WIDTH,
    DINO_DUCK_HEIGHT,
    DINO_DUCK_WIDTH,
    JUMP_VELOCITY,
    DOUBLE_JUMP_VELOCITY,
    GRAVITY,
    INITIAL_SPEED,
    INVULNERABLE_DURATION,
    BIRD_HEIGHT_LOW,
    BIRD_WIDTH,
    BIRD_HEIGHT,
} from "../src/game/engine/constants";
import type { InputKeys } from "../src/game/engine/types";

describe("Dino Runner Game Engine - Pure State Updates", () => {
    // Constant random generator for deterministic testing
    const mockRandom =
        (val = 0.5) =>
        () =>
            val;

    test("Initial state setup", () => {
        const state = initGameState(500);
        expect(state.status).toBe("ready");
        expect(state.score).toBe(0);
        expect(state.highScore).toBe(500);
        expect(state.lives).toBe(3);
        expect(state.runner.y).toBe(GROUND_Y - DINO_HEIGHT);
        expect(state.runner.jumps).toBe(0);
        expect(state.runner.ducking).toBe(false);
        expect(state.obstacles).toHaveLength(0);
    });

    test("Non-running game state doesn't update physics or score", () => {
        const state = initGameState(100);
        const keys: InputKeys = { jump: false, duck: false };
        const { nextState } = tickGame(state, keys, 0.1, 1000, mockRandom());

        expect(nextState.score).toBe(0);
        expect(nextState.runner.y).toBe(state.runner.y);
    });

    test("Standard physics tick: Dino falls when in mid-air", () => {
        let state = initGameState(100);
        // Put dino in running mode and in the air
        state = {
            ...state,
            status: "running",
            runner: {
                ...state.runner,
                y: GROUND_Y - DINO_HEIGHT - 100, // 100px in the air
                velocity: 0,
                dustTimer: 10, // prevent particle generation
            },
        };

        const keys: InputKeys = { jump: false, duck: false };
        const dt = 0.1; // 100ms
        const { nextState } = tickGame(state, keys, dt, 1000, mockRandom());

        // Under gravity, velocity should increase downward
        const expectedVelocity = GRAVITY * dt;
        expect(nextState.runner.velocity).toBe(expectedVelocity);
        expect(nextState.runner.y).toBe(state.runner.y + expectedVelocity * dt);
    });

    test("Dino landing clamps position to ground line and resets jumps", () => {
        let state = initGameState(100);
        state = {
            ...state,
            status: "running",
            runner: {
                ...state.runner,
                y: GROUND_Y - DINO_HEIGHT - 5, // slightly in the air
                velocity: 100, // falling down
                jumps: 1,
                dustTimer: 10,
            },
        };

        const keys: InputKeys = { jump: false, duck: false };
        const { nextState, events } = tickGame(
            state,
            keys,
            0.1,
            1000,
            mockRandom(),
        );

        expect(nextState.runner.y).toBe(GROUND_Y - DINO_HEIGHT);
        expect(nextState.runner.velocity).toBe(0);
        expect(nextState.runner.jumps).toBe(0);
        expect(events).toContain("dino-land");
    });

    test("Dino jump triggers upward velocity", () => {
        let state = initGameState(100);
        state = { ...state, status: "running" };

        // Press jump
        const keys: InputKeys = { jump: true, duck: false };
        const { nextState, events } = tickGame(
            state,
            keys,
            0.01,
            1000,
            mockRandom(),
        );

        expect(nextState.runner.velocity).toBe(JUMP_VELOCITY);
        expect(nextState.runner.jumps).toBe(1);
        expect(events).toContain("dino-jump");
    });

    test("Double jump feature in mid-air", () => {
        let state = initGameState(100);
        const dt = 0.01;
        state = {
            ...state,
            status: "running",
            runner: {
                ...state.runner,
                y: GROUND_Y - DINO_HEIGHT - 50, // in the air
                velocity: -100,
                jumps: 1,
                jumpKeyPressedLastFrame: false, // key was not pressed last frame
                dustTimer: 10,
            },
        };

        const keys: InputKeys = { jump: true, duck: false };
        const { nextState, events } = tickGame(
            state,
            keys,
            dt,
            1000,
            mockRandom(),
        );

        // Velocity should set to DOUBLE_JUMP_VELOCITY, plus 1 tick of gravity
        const expectedVelocity = DOUBLE_JUMP_VELOCITY + GRAVITY * dt;
        expect(nextState.runner.velocity).toBe(expectedVelocity);
        expect(nextState.runner.jumps).toBe(2);
        expect(events).toContain("dino-jump");
    });

    test("Duck adjusts collider bounding box dimensions", () => {
        let state = initGameState(100);
        state = { ...state, status: "running" };

        const keys: InputKeys = { jump: false, duck: true };
        const { nextState } = tickGame(state, keys, 0.01, 1000, mockRandom());

        expect(nextState.runner.ducking).toBe(true);
        expect(nextState.runner.width).toBe(DINO_DUCK_WIDTH);
        expect(nextState.runner.height).toBe(DINO_DUCK_HEIGHT);
        expect(nextState.runner.y).toBe(GROUND_Y - DINO_DUCK_HEIGHT);
    });

    test("Obstacle movement speed and boundary cleanup", () => {
        let state = initGameState(100);
        state = {
            ...state,
            status: "running",
            runner: {
                ...state.runner,
                invulnerableTimeRemaining: 10, // make invulnerable to prevent clearing obstacles on collision
                dustTimer: 10,
            },
            obstacles: [
                {
                    id: "obs-1",
                    type: "cactus-small",
                    x: 100,
                    y: GROUND_Y - 35,
                    width: 17,
                    height: 35,
                },
                {
                    id: "obs-2",
                    type: "cactus-small",
                    x: -95, // will go past -100 threshold next frame
                    width: 17,
                    height: 35,
                    y: GROUND_Y - 35,
                },
            ],
        };

        const keys: InputKeys = { jump: false, duck: false };
        const dt = 0.1;
        const { nextState } = tickGame(state, keys, dt, 1000, mockRandom());

        const expectedSpeed = INITIAL_SPEED; // initial score = 0, speed = INITIAL_SPEED
        expect(nextState.obstacles).toHaveLength(1); // obs-2 cleaned up
        expect(nextState.obstacles[0]!.x).toBe(100 - expectedSpeed * dt);
    });

    test("Collision checks and invulnerability frames", () => {
        let state = initGameState(100);
        state = {
            ...state,
            status: "running",
            runner: {
                ...state.runner,
                x: 50,
                y: GROUND_Y - DINO_HEIGHT,
                width: DINO_WIDTH,
                height: DINO_HEIGHT,
                invulnerableTimeRemaining: 0,
                dustTimer: 10,
            },
            obstacles: [
                {
                    id: "obs-colliding",
                    type: "cactus-small",
                    x: 55, // heavily overlapping dino horizontally
                    y: GROUND_Y - 35, // overlapping vertically
                    width: 17,
                    height: 35,
                },
            ],
        };

        const keys: InputKeys = { jump: false, duck: false };
        const { nextState, events } = tickGame(
            state,
            keys,
            0.01,
            1000,
            mockRandom(),
        );

        expect(nextState.lives).toBe(2);
        expect(nextState.runner.invulnerableTimeRemaining).toBe(
            INVULNERABLE_DURATION,
        );
        expect(events).toContain("dino-hit");
        // Collided obstacle should be removed or cleared from surrounding area to prevent multi-hit
        expect(nextState.obstacles).toHaveLength(0);
    });

    test("Game Over condition when lives hit zero", () => {
        let state = initGameState(100);
        state = {
            ...state,
            status: "running",
            lives: 1, // last life
            runner: {
                ...state.runner,
                x: 50,
                y: GROUND_Y - DINO_HEIGHT,
                width: DINO_WIDTH,
                height: DINO_HEIGHT,
                invulnerableTimeRemaining: 0,
                dustTimer: 10,
            },
            obstacles: [
                {
                    id: "obs-killing",
                    type: "cactus-small",
                    x: 55,
                    y: GROUND_Y - 35,
                    width: 17,
                    height: 35,
                },
            ],
        };

        const keys: InputKeys = { jump: false, duck: false };
        const { nextState, events } = tickGame(
            state,
            keys,
            0.01,
            1000,
            mockRandom(),
        );

        expect(nextState.lives).toBe(0);
        expect(nextState.status).toBe("game-over");
        expect(events).toContain("game-over");
        expect(nextState.particles.length).toBeGreaterThan(0); // explosion sparks spawned
    });

    test("Milestone event is emitted every 100 score points", () => {
        let state = initGameState(100);
        state = {
            ...state,
            status: "running",
            score: 995, // close to visual score 100 (which is actual score 1000)
            runner: {
                ...state.runner,
                dustTimer: 10,
            },
        };

        const keys: InputKeys = { jump: false, duck: false };
        // Increase score past 1000
        const { nextState, events } = tickGame(
            state,
            keys,
            0.6,
            1000,
            mockRandom(),
        );

        expect(nextState.score).toBeGreaterThan(1000);
        expect(events).toContain("milestone");
        expect(nextState.milestoneFlashing).toBe(1.5);
    });

    test("Bird obstacle spawning with distinct height classes", () => {
        let state = initGameState(100);
        state = {
            ...state,
            status: "running",
            score: 1500, // score past threshold (100 visual / 1000 engine)
            nextObstacleSpawnDist: 0, // force spawn
            runner: {
                ...state.runner,
                dustTimer: 10, // prevent particle generation consuming random calls
            },
        };

        // Mock random sequence for spawning a bird and selecting low height:
        // 1st random (spawnBird): 0.85 (>0.7 is true)
        // 2nd random (birdHeightClass): 0.2 (<0.33 is low)
        // 3rd random (spawn distance): 0.5
        let callCount = 0;
        const seqRandom = () => {
            callCount++;
            if (callCount === 1) return 0.85; // spawn bird
            if (callCount === 2) return 0.2; // low height class
            return 0.5;
        };

        const keys: InputKeys = { jump: false, duck: false };
        const { nextState } = tickGame(state, keys, 0.01, 1000, seqRandom);

        expect(nextState.obstacles).toHaveLength(1);
        const spawnedBird = nextState.obstacles[0]!;
        expect(spawnedBird.type).toBe("bird");
        expect(spawnedBird.birdHeightClass).toBe("low");
        expect(spawnedBird.y).toBe(BIRD_HEIGHT_LOW);
        expect(spawnedBird.width).toBe(BIRD_WIDTH);
        expect(spawnedBird.height).toBe(BIRD_HEIGHT);
    });
});
