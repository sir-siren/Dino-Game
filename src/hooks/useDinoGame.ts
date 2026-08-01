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
        const newScore = Math.floor(model.state.score / 10);

        setSnapshot((prev) => {
            if (
                prev.status === model.state.status &&
                prev.score === newScore &&
                prev.highScore === model.state.highScore &&
                prev.controller === model.controller &&
                prev.poweredOn === model.state.poweredOn &&
                prev.nightMode === model.state.nightMode &&
                prev.muted === model.state.muted &&
                prev.lives === model.state.lives
            ) {
                return prev;
            }

            return {
                status: model.state.status,
                score: newScore,
                highScore: model.state.highScore,
                controller: model.controller,
                poweredOn: model.state.poweredOn,
                nightMode: model.state.nightMode,
                muted: model.state.muted,
                lives: model.state.lives,
            };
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
                    // YEET THE HIGHSCORE INTO LOCALSTORAGE BEFORE THE BROWSER CRASHES OR THE USER RAGE QUITS
                    try {
                        window.localStorage.setItem(
                            STORAGE_KEY,
                            String(modelRef.current.state.highScore),
                        );
                    } catch {
                        // IF LOCALSTORAGE IS DEAD AND WE CANNOT SAVE, DO NOT PANIC, JUST CRY SILENTLY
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
            // POWER OUTAGE EMULATION: PAINT THE CANVAS Pitch BLACK TO SHOW HE IS DEAD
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

    // GRAB THE DINO SPRITESHEET OR ELSE WE DRAW ABSOLUTELY NOTHING
    useEffect(() => {
        const model = modelRef.current;
        const image = new Image();
        image.src = spriteUrl;
        image.onload = () => {
            model.sprite = image;
        };
    }, []);

    // KEYBOARD SNIFFER: CAPTURE JUMP AND DUCK ACTIONS FROM STRESSED PLAYER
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

    // THE EPIC 120HZ TICK ENGINE OF ABSOLUTE CHAOS AND LAG CAP CONTROLS
    useEffect(() => {
        let frameId = 0;
        let accumulatedTime = 0;
        const FIXED_DT = 1 / 60;

        const frame = (time: number): void => {
            const model = modelRef.current;
            if (model.lastTime === 0) {
                model.lastTime = time;
            }
            let elapsed = (time - model.lastTime) / 1000;
            model.lastTime = time;

            // PREVENT SPIRAL OF DEATH: CAP ELAPSED TIME AT 100MS SO MY CALCULATIONS DON'T EXPLODE UNDER HEAVY LAG
            if (elapsed > 0.1) elapsed = 0.1;

            // GAMEPAD SNIFFER: DETECT CONTROLLERS SO CONSOLE GAMERS CAN SPREAD THEIR SUFFERING
            const pad =
                navigator.getGamepads?.().find((gamepad) => gamepad !== null) ??
                null;
            const gamepadJump = Boolean(
                pad?.buttons[0]?.pressed || // A BUTTON
                pad?.buttons[2]?.pressed || // X BUTTON
                pad?.buttons[12]?.pressed, // D-PAD UP
            );
            const gamepadDuck = Boolean(
                pad?.buttons[1]?.pressed || // B BUTTON
                pad?.buttons[13]?.pressed, // D-PAD DOWN
            );

            // CHECK IF THEY UNPLUGGED THE CONTROLLER IN EXTREME ANGER
            const nextController = pad?.id ?? null;
            if (nextController !== model.controller) {
                model.controller = nextController;
                publish();
            }

            // GATHER EVERY SINGLE SIGNAL OF DESPERATE LEAP OR SQUAT
            const activeJump =
                inputKeysRef.current.jump ||
                gamepadJump ||
                externalActionsRef.current.jumpPressed;

            // IS THE MOBILE ON-SCREEN DUCK ACTIVE OR DO WE SQUAT VIA KEYS
            const isDuckOverridden =
                externalActionsRef.current.duckOverride !== null;
            const activeDuck = isDuckOverridden
                ? (externalActionsRef.current.duckOverride ?? false)
                : inputKeysRef.current.duck || gamepadDuck;

            // RESET THE ONE-SHOT INSTRUCTIONS SO WE DONT JUMP FOREVER
            externalActionsRef.current.jumpPressed = false;

            if (model.state.poweredOn && model.state.status === "running") {
                accumulatedTime += elapsed;

                // TICK THE SIMULATION: ADVANCE DINO AT FIXED TIME INTERVALS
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

                    // SPIT AUDIO EFFECTS: BARK ON JUMP, CRASH ON HIT, BELL ON MILESTONE
                    for (const event of events) {
                        handleEngineEvent(event);
                    }
                }
            } else {
                // IDLE MODE: DRIFT DECORATIVE STUFF WHILE THEY DECIDE TO PRESS PLAY
                const { nextState } = tickGame(
                    model.state,
                    { jump: activeJump, duck: activeDuck },
                    elapsed,
                    time,
                    Math.random,
                );
                model.state = nextState;
                accumulatedTime = 0; // RESET TIME BUFFER BACK TO ZERO
            }

            // ART STATION: DRAW THE GAME ON SCREEN IF DINO IS ALIVE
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
