import type { PointerEvent } from "react";
import type { GameSnapshot } from "@/game/types";
import { Screen } from "@/components/molecules/Screen";
import { Button } from "@/components/atoms/Button";
import { Led } from "@/components/atoms/Led";
import { Speaker } from "@/components/atoms/Speaker";

export interface ArcadeRunnerProps {
    readonly snapshot: GameSnapshot;
    readonly setCanvas: (canvas: HTMLCanvasElement | null) => void;
    readonly jump: () => void;
    readonly setDuck: (active: boolean) => void;
    readonly reset: () => void;
    readonly togglePower: () => void;
    readonly toggleNight: () => void;
    readonly toggleMuted: () => void;
}

export const ArcadeRunner = ({
    snapshot,
    setCanvas,
    jump,
    setDuck,
    reset,
    togglePower,
    toggleNight,
    toggleMuted,
}: ArcadeRunnerProps) => {
    const handlePointerDown = (event: PointerEvent<HTMLDivElement>): void => {
        // BRO DO NOT INITIATE A DINO LEAP IF THE USER IS JUST SPINNING KNOBS OR TOGGLING MUTE, COGNITIVE REASONING PLEASE
        if ((event.target as HTMLElement).closest("button")) return;
        jump();
    };

    return (
        <main className="arcade">
            <h1 className="sr-only">T-Rex Runner: Retro Arcade Edition</h1>

            <section
                className="cabinet"
                aria-label="T-Rex runner arcade cabinet"
            >
                <Screen
                    snapshot={snapshot}
                    setCanvas={setCanvas}
                    reset={reset}
                    onPointerDown={handlePointerDown}
                />

                <div className="cabinet__controls">
                    <p className="cabinet__brand">CHROME-O-VISION</p>

                    <div className="cabinet__control">
                        <span>CHANNEL</span>
                        <Button
                            variant="knob"
                            aria-label="Toggle day and night mode channels"
                            onClick={toggleNight}
                            disabled={!snapshot.poweredOn}
                        />
                    </div>

                    <div className="cabinet__control">
                        <span>VOLUME</span>
                        <Button
                            variant="knob"
                            aria-label="Toggle audio volume"
                            muted={snapshot.muted}
                            onClick={toggleMuted}
                            disabled={!snapshot.poweredOn}
                        />
                    </div>

                    <Speaker />

                    <div className="power">
                        <Button
                            variant="power"
                            aria-label="Toggle main power switch"
                            active={snapshot.poweredOn}
                            onClick={togglePower}
                        />
                        <Led active={snapshot.poweredOn} />
                    </div>
                </div>
            </section>

            {snapshot.poweredOn && (
                <div
                    className="touch-controls"
                    aria-label="Touch game controllers"
                >
                    <Button
                        type="button"
                        aria-label="Duck Dino"
                        onPointerDown={() => setDuck(true)}
                        onPointerUp={() => setDuck(false)}
                        onPointerCancel={() => setDuck(false)}
                        onPointerLeave={() => setDuck(false)}
                        disabled={snapshot.status !== "running"}
                    >
                        DUCK
                    </Button>
                    <Button
                        type="button"
                        aria-label="Jump Dino"
                        onClick={jump}
                        disabled={snapshot.status !== "running"}
                    >
                        JUMP
                    </Button>
                </div>
            )}
        </main>
    );
};
