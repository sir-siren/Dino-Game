import { GAME_WIDTH, GAME_HEIGHT, GROUND_Y } from "@/game/engine/constants";
import type { GameState, Obstacle } from "@/game/engine/types";

interface DrawGameInput {
    readonly sprite: HTMLImageElement | null;
    readonly state: GameState;
    readonly time: number;
}

const sprite = (
    context: CanvasRenderingContext2D,
    image: HTMLImageElement,
    sourceX: number,
    sourceY: number,
    sourceWidth: number,
    sourceHeight: number,
    x: number,
    y: number,
    width: number,
    height: number,
): void => {
    context.drawImage(
        image,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        x,
        y,
        width,
        height,
    );
};

const drawDino = (
    context: CanvasRenderingContext2D,
    image: HTMLImageElement,
    state: GameState,
    time: number,
): void => {
    const { runner, status } = state;
    const isCrashed = status === "game-over";

    // FLASH LIKE A GLITCHING NEON SIGN TO SHOW WE ARE TEMPORARILY IMMORTAL
    if (runner.invulnerableTimeRemaining > 0) {
        const blinkSec = Math.floor(runner.invulnerableTimeRemaining / 0.1);
        if (blinkSec % 2 === 0) return;
    }

    const frame = Math.floor(time / 80) % 2;
    const duck = runner.ducking;

    let sourceX = 1678; // static standing frame
    let sourceWidth = 88;
    const sourceHeight = 94;

    if (isCrashed) {
        sourceX = 2118; // crashed eyes frame
    } else if (runner.y < GROUND_Y - runner.height) {
        // MID-AIR LEVITATION STATUS: CHECK IF WE ARE DOING AN UNHINGED DOUBLE FLIP
        if (runner.jumps === 2) {
            // DOUBLE LEAP LEGS SPINNING IN ABSOLUTE DESPERATION
            sourceX = 1854 + frame * 88;
        } else {
            sourceX = 1678; // JUST HOVERING THERE LIKE A SAD SACK OF PIXELS
        }
    } else if (duck) {
        sourceX = 2206 + frame * 118;
        sourceWidth = 118;
    } else {
        sourceX = 1854 + frame * 88;
    }

    // MATH TRICKERY: MAKE SURE HIS STUPID FEET ALIGN PRECISELY TO THE GROUND LINE
    const visualY = duck ? GROUND_Y - 47 : runner.y;
    const visualWidth = duck ? 59 : 44;
    const visualHeight = 47;

    sprite(
        context,
        image,
        sourceX,
        2,
        sourceWidth,
        sourceHeight,
        runner.x,
        visualY,
        visualWidth,
        visualHeight,
    );
};

const drawObstacle = (
    context: CanvasRenderingContext2D,
    image: HTMLImageElement,
    obstacle: Obstacle,
    time: number,
): void => {
    if (obstacle.type === "bird") {
        // BIRD FLAPS WINGS RAPIDLY IN AN EFFORT TO END YOUR HIGHSCORE RUN
        const frame = Math.floor(time / 100) % 2;
        sprite(
            context,
            image,
            260 + frame * 92,
            2,
            92,
            80,
            obstacle.x,
            obstacle.y,
            obstacle.width,
            obstacle.height,
        );
        return;
    }

    const isSmall = obstacle.type === "cactus-small";
    const sourceX = isSmall ? 446 : 652;

    sprite(
        context,
        image,
        sourceX,
        2,
        obstacle.width * 2,
        obstacle.height * 2,
        obstacle.x,
        obstacle.y,
        obstacle.width,
        obstacle.height,
    );
};

export const drawGame = (
    canvas: HTMLCanvasElement,
    input: DrawGameInput,
): void => {
    const { state, sprite: spriteImage, time } = input;
    const context = canvas.getContext("2d");
    if (!context) return;

    context.save();

    // 1. EARTHQUAKE GENERATION: SHAKE THE CANVAS VIOLENTLY SO THE PLAYER FEELS THE PAIN
    if (state.screenshake > 0) {
        const shakeX = (Math.random() - 0.5) * state.screenshake;
        const shakeY = (Math.random() - 0.5) * state.screenshake;
        context.translate(shakeX, shakeY);
    }

    // 2. RETROPUNK MATRIX INVERSION: SWITCH COLOR PALETTE TO SAVE EYE HEALTH IN THE DARK
    if (state.nightMode) {
        context.filter = "invert(90%) hue-rotate(180deg)";
    } else {
        context.filter = "none";
    }

    // Clear background
    context.fillStyle = "#f7f7f7";
    context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    if (!spriteImage) {
        context.restore();
        return;
    }

    // 3. CLOUDS: RENDER THE PARALLAX ILLUSION OF FLOATING SERENITY
    for (const cloud of state.clouds) {
        sprite(context, spriteImage, 166, 2, 92, 28, cloud.x, cloud.y, 92, 28);
    }

    // 4. SCROLLING PAVEMENT: RENDER THE GROUND SO IT LOOKS LIKE DINO IS RUNNING BUT HE IS ACTUALLY STATIC
    // MATH SYNC: SCROLL GROUND TILES WITH THE DISTANCE TRAVELLED SO HE IS NOT RUNNING IN PLACE
    const groundX = -(state.totalDistanceTravelled % 1200);
    sprite(
        context,
        spriteImage,
        2,
        104,
        1200,
        24,
        groundX,
        GROUND_Y - 18,
        1200,
        24,
    );
    sprite(
        context,
        spriteImage,
        2,
        104,
        1200,
        24,
        groundX + 1200,
        GROUND_Y - 18,
        1200,
        24,
    );

    // 5. CACTUS & BIRD APOCALYPSE: DRAW THE DESTRUCTIVE RECTANGLES
    for (const obstacle of state.obstacles) {
        drawObstacle(context, spriteImage, obstacle, time);
    }

    // 6. EXPLOSION DEBRIS: RENDER EVERY TINY SPECK OF DUST AND SPARK
    for (const p of state.particles) {
        context.save();
        // REMOVE FILTERS SO PARTICLE BURSTS POP IN FULL COLOR IF NEEDED
        context.fillStyle = p.color;
        context.globalAlpha = p.life / p.maxLife;
        context.fillRect(p.x, p.y, p.size, p.size);
        context.restore();
    }

    // 7. THE SAURUS HIMSELF: RENDER THE GOD OF CHROME RUNNING
    drawDino(context, spriteImage, state, time);

    context.restore(); // Restore screenshake and nightmode translation/filter

    // 8. SCORE FLASHBANG: BLIND THE USER WITH WHITE SCREEN OVERLAY ON 100 SCORE MILESTONES
    if (state.milestoneFlashing > 0) {
        context.save();
        context.fillStyle = `rgba(255, 255, 255, ${Math.min(0.4, state.milestoneFlashing * 0.5)})`;
        context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        context.restore();
    }
};
