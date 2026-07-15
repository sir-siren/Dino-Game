import { useCallback, useEffect, useRef, useState } from "react";

import spriteUrl from "@/assets/chrome-dino-sprite.png";
import hitSoundUrl from "@/assets/hit.ogg";
import jumpSoundUrl from "@/assets/jump.ogg";
import milestoneSoundUrl from "@/assets/milestone.ogg";
import { initGameState, tickGame } from "@/game/engine/state";
import type { GameState, GameEvent } from "@/game/engine/types";
import { drawGame } from "@/game/rendering/draw-game";
import type { GameSnapshot } from "@/game/types";

const STORAGE_KEY = "dino-react-high-score";

const INITIAL_SNAPSHOT: GameSnapshot = {
    status: "ready",
    score: 0,
    highScore: 0,
    controller: null,
    poweredOn: true,
    nightMode: false,
    muted: false,
    lives: 3,
};

interface GameModel {
    canvas: HTMLCanvasElement | null;
    sprite: HTMLImageElement | null;
    state: GameState;
    lastTime: number;
    controller: string | null;
}

const storedHighScore = (): number => {
    try {
        return (
            Number.parseInt(
                window.localStorage.getItem(STORAGE_KEY) ?? "0",
                10,
            ) || 0
        );
    } catch {
        return 0;
    }
};

export const useDinoGame = () => {
    const modelRef = useRef<GameModel>({
        canvas: null,
        sprite: null,
        state: initGameState(storedHighScore()),
        lastTime: 0,
        controller: null,
    });

    const [snapshot, setSnapshot] = useState<GameSnapshot>(INITIAL_SNAPSHOT);
    const inputKeysRef = useRef({ jump: false, duck: false });
    const externalActionsRef = useRef({
        jumpPressed: false,
        duckOverride: null as boolean | null,
    });

    const publish = useCallback((): void => {
        const model = modelRef.current;
        setSnapshot({
            status: model.state.status,
            score: Math.floor(model.state.score / 10),
            highScore: model.state.highScore,
            controller: model.controller,
            poweredOn: model.state.poweredOn,
            nightMode: model.state.nightMode,
            muted: model.state.muted,
            lives: model.state.lives,
        });
    }, []);

    const playSound = useCallback((url: string): void => {
        if (modelRef.current.state.muted || !modelRef.current.state.poweredOn)
            return;
        const audio = new Audio(url);
        audio.volume = 0.35;
        void audio.play().catch(() => undefined);
    }, []);

    const handleEngineEvent = useCallback(
        (event: GameEvent): void => {
            switch (event) {
                case "dino-jump":
                    playSound(jumpSoundUrl);
                    break;
                case "dino-hit":
                    playSound(hitSoundUrl);
                    break;
                case "milestone":
                    playSound(milestoneSoundUrl);
                    break;
                case "game-over":
                    // Save high score to storage immediately
                    try {
                        window.localStorage.setItem(
                            STORAGE_KEY,
                            String(modelRef.current.state.highScore),
                        );
                    } catch {
                        // Ignore storage issues
                    }
                    break;
                default:
                    break;
            }
        },
        [playSound],
    );

    const reset = useCallback((): void => {
        const model = modelRef.current;
        if (!model.state.poweredOn) return;

        model.state = {
            ...initGameState(model.state.highScore),
            nightMode: model.state.nightMode,
            muted: model.state.muted,
            status: "running",
        };
        publish();
    }, [publish]);

    const jump = useCallback((): void => {
        const model = modelRef.current;
        if (!model.state.poweredOn) return;

        if (model.state.status !== "running") {
            reset();
        } else {
            externalActionsRef.current.jumpPressed = true;
        }
    }, [reset]);

    const setDuck = useCallback((active: boolean): void => {
        externalActionsRef.current.duckOverride = active;
    }, []);

    const togglePower = useCallback((): void => {
        const model = modelRef.current;
        const wasOn = model.state.poweredOn;

        model.state = {
            ...model.state,
            poweredOn: !wasOn,
        };

        if (wasOn) {
            // Powering off: clear canvas to black screen
            if (model.canvas) {
                const context = model.canvas.getContext("2d");
                if (context) {
                    context.fillStyle = "#000000";
                    context.fillRect(
                        0,
                        0,
                        model.canvas.width,
                        model.canvas.height,
                    );
                }
            }
        }
        publish();
    }, [publish]);

    const toggleNight = useCallback((): void => {
        const model = modelRef.current;
        model.state = {
            ...model.state,
            nightMode: !model.state.nightMode,
        };
        publish();
    }, [publish]);

    const toggleMuted = useCallback((): void => {
        const model = modelRef.current;
        model.state = {
            ...model.state,
            muted: !model.state.muted,
        };
        publish();
    }, [publish]);

    const setCanvas = useCallback((canvas: HTMLCanvasElement | null): void => {
        modelRef.current.canvas = canvas;
    }, []);

    // Load sprite assets
    useEffect(() => {
        const model = modelRef.current;
        const image = new Image();
        image.src = spriteUrl;
        image.onload = () => {
            model.sprite = image;
        };
    }, []);

    // Keyboard controls
    useEffect(() => {
        const keyDown = (event: KeyboardEvent): void => {
            const model = modelRef.current;
            if (!model.state.poweredOn) return;

            if (event.code === "Space" || event.code === "ArrowUp") {
                event.preventDefault();
                inputKeysRef.current.jump = true;

                if (model.state.status !== "running") {
                    reset();
                }
            }
            if (event.code === "ArrowDown") {
                event.preventDefault();
                inputKeysRef.current.duck = true;
            }
        };

        const keyUp = (event: KeyboardEvent): void => {
            if (event.code === "Space" || event.code === "ArrowUp") {
                inputKeysRef.current.jump = false;
            }
            if (event.code === "ArrowDown") {
                inputKeysRef.current.duck = false;
            }
        };

        window.addEventListener("keydown", keyDown);
        window.addEventListener("keyup", keyUp);
        return () => {
            window.removeEventListener("keydown", keyDown);
            window.removeEventListener("keyup", keyUp);
        };
    }, [reset]);

    // Game loop
    useEffect(() => {
        let frameId = 0;
        let accumulatedTime = 0;
        const FIXED_DT = 1 / 120;

        const frame = (time: number): void => {
            const model = modelRef.current;
            if (model.lastTime === 0) {
                model.lastTime = time;
            }
            let elapsed = (time - model.lastTime) / 1000;
            model.lastTime = time;

            // Cap elapsed to avoid "spiral of death" during high lag
            if (elapsed > 0.1) elapsed = 0.1;

            // Gamepad input handling
            const pad =
                navigator.getGamepads?.().find((gamepad) => gamepad !== null) ??
                null;
            const gamepadJump = Boolean(
                pad?.buttons[0]?.pressed || // A
                pad?.buttons[2]?.pressed || // X
                pad?.buttons[12]?.pressed, // D-pad Up
            );
            const gamepadDuck = Boolean(
                pad?.buttons[1]?.pressed || // B
                pad?.buttons[13]?.pressed, // D-pad Down
            );

            // Connect/disconnect gamepad status
            const nextController = pad?.id ?? null;
            if (nextController !== model.controller) {
                model.controller = nextController;
                publish();
            }

            // Keyboard/Gamepad + mobile overrides
            const activeJump =
                inputKeysRef.current.jump ||
                gamepadJump ||
                externalActionsRef.current.jumpPressed;

            // Check if touch duck or keyboard duck is active
            const isDuckOverridden =
                externalActionsRef.current.duckOverride !== null;
            const activeDuck = isDuckOverridden
                ? (externalActionsRef.current.duckOverride ?? false)
                : inputKeysRef.current.duck || gamepadDuck;

            // Reset one-shot external actions
            externalActionsRef.current.jumpPressed = false;

            if (model.state.poweredOn && model.state.status === "running") {
                accumulatedTime += elapsed;

                // Physics update
                while (accumulatedTime >= FIXED_DT) {
                    const { nextState, events } = tickGame(
                        model.state,
                        { jump: activeJump, duck: activeDuck },
                        FIXED_DT,
                        time,
                        Math.random,
                    );
                    model.state = nextState;
                    accumulatedTime -= FIXED_DT;

                    // Handle sound effects and save triggers
                    for (const event of events) {
                        handleEngineEvent(event);
                    }
                }
            } else {
                // If game is not active, run decorative elements (clouds, screenshake, particles)
                const { nextState } = tickGame(
                    model.state,
                    { jump: activeJump, duck: activeDuck },
                    elapsed,
                    time,
                    Math.random,
                );
                model.state = nextState;
                accumulatedTime = 0; // reset accumulator
            }

            // Canvas drawing
            if (model.canvas && model.state.poweredOn) {
                drawGame(model.canvas, {
                    sprite: model.sprite,
                    state: model.state,
                    time,
                });
            }

            publish();
            frameId = requestAnimationFrame(frame);
        };

        frameId = requestAnimationFrame(frame);
        return () => {
            cancelAnimationFrame(frameId);
        };
    }, [handleEngineEvent, publish]);

    return {
        snapshot,
        setCanvas,
        jump,
        setDuck,
        reset,
        togglePower,
        toggleNight,
        toggleMuted,
    };
};
