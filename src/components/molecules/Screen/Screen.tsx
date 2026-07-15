import { cn } from "@/lib/cn";
import type { GameSnapshot } from "@/game/types";
import { Hud } from "@/components/molecules/Hud";
import { Button } from "@/components/atoms/Button";

export interface ScreenProps {
    readonly snapshot: GameSnapshot;
    readonly setCanvas: (canvas: HTMLCanvasElement | null) => void;
    readonly reset: () => void;
    readonly onPointerDown?: (
        event: React.PointerEvent<HTMLDivElement>,
    ) => void;
}

const formatScore = (value: number): string =>
    value.toString().padStart(5, "0");

export const Screen = ({
    snapshot,
    setCanvas,
    reset,
    onPointerDown,
}: ScreenProps) => {
    return (
        <div
            className={cn(
                "cabinet__screen",
                !snapshot.poweredOn && "cabinet__screen--off",
                snapshot.nightMode && "cabinet__screen--night",
            )}
            onPointerDown={onPointerDown}
        >
            <canvas
                ref={setCanvas}
                className="cabinet__canvas"
                width="1200"
                height="360"
                aria-label="T-Rex runner game screen"
            />

            {snapshot.poweredOn && <Hud snapshot={snapshot} />}

            {/* IF THE SCREEN IS BLACK, IT MEANS IT IS LITERALLY DEAD. SHOW THIS SO THE USER DOES NOT HURL THE ARCADE CABINET OUT OF A WINDOW */}
            {!snapshot.poweredOn && (
                <div className="overlay overlay--power-off">
                    <p>SYSTEM OFFLINE</p>
                    <small>INSERT POWER TO INITIALIZE</small>
                </div>
            )}

            {snapshot.poweredOn && snapshot.status === "ready" && (
                <div className="overlay overlay--ready">
                    <p>ARCADE READY</p>
                    <Button variant="cabinet" onClick={reset}>
                        START RUN
                    </Button>
                    <small>SPACE, UP, A OR X TO JUMP · DOWN TO DUCK</small>
                </div>
            )}

            {snapshot.poweredOn && snapshot.status === "game-over" && (
                <div className="overlay overlay--game-over">
                    <p>GAME OVER</p>
                    <strong className="overlay__score-display">
                        FINAL SCORE: {formatScore(snapshot.score)}
                    </strong>
                    <Button variant="cabinet" onClick={reset}>
                        PLAY AGAIN
                    </Button>
                    <small>DOUBLE JUMP CAPABILITY ENGAGED</small>
                </div>
            )}
        </div>
    );
};
