import type { GameSnapshot } from "@/game/types";

export interface HudProps {
    readonly snapshot: GameSnapshot;
}

const formatScore = (value: number): string =>
    value.toString().padStart(5, "0");

export const Hud = ({ snapshot }: HudProps) => {
    return (
        <div className="hud" aria-live="polite">
            <p className="hud__controller">
                {snapshot.controller
                    ? "CONTROLLER CONNECTED: A/X JUMP · B DUCK"
                    : "KEYBOARD: SPACE/UP JUMP · DOWN DUCK"}
            </p>
            <p
                className="hud__lives"
                aria-label={`${snapshot.lives} lives remaining`}
            >
                {"♥".repeat(snapshot.lives)}
                {"♡".repeat(3 - snapshot.lives)}
            </p>
            <p className="hud__score">
                HI {formatScore(snapshot.highScore)}&nbsp;&nbsp; SCORE{" "}
                {formatScore(snapshot.score)}
            </p>
        </div>
    );
};
