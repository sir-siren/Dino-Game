import {
    GAME_WIDTH,
    GROUND_Y,
    DINO_SPAWN_X,
    DINO_WIDTH,
    DINO_HEIGHT,
    DINO_DUCK_WIDTH,
    DINO_DUCK_HEIGHT,
    GRAVITY,
    JUMP_VELOCITY,
    DOUBLE_JUMP_VELOCITY,
    INVULNERABLE_DURATION,
    INITIAL_SPEED,
    MAX_SPEED,
    ACCELERATION_RATE,
    MIN_OBSTACLE_GAP,
    MAX_OBSTACLE_GAP_EXTRA,
    BIRD_SPAWN_SCORE_THRESHOLD,
    BIRD_WIDTH,
    BIRD_HEIGHT,
    BIRD_HEIGHT_LOW,
    BIRD_HEIGHT_MED,
    BIRD_HEIGHT_HIGH,
    CLOUD_SPEED_RATIO,
    MIN_CLOUD_SPAWN_GAP,
    MAX_CLOUD_SPAWN_GAP_EXTRA,
    DINO_COLLIDER_PADDING_X,
    DINO_COLLIDER_PADDING_Y,
    OBSTACLE_COLLIDER_PADDING_X,
    OBSTACLE_COLLIDER_PADDING_Y,
    PARTICLE_LIFETIME,
    DUST_SPAWN_INTERVAL,
    LAND_DUST_COUNT,
    COLLISION_SPARK_COUNT,
    IMPACT_SCREENSHAKE,
    SCREENSHAKE_DECAY,
} from "@/game/engine/constants";
import type {
    GameState,
    RunnerState,
    Obstacle,
    Particle,
    InputKeys,
    GameEvent,
    GameStatus,
} from "@/game/engine/types";

export const initGameState = (highScore: number): GameState => ({
    status: "ready",
    score: 0,
    highScore,
    lives: 3,
    runner: {
        x: DINO_SPAWN_X,
        y: GROUND_Y - DINO_HEIGHT,
        width: DINO_WIDTH,
        height: DINO_HEIGHT,
        velocity: 0,
        jumps: 0,
        ducking: false,
        invulnerableTimeRemaining: 0,
        step: 0,
        runningTime: 0,
        jumpKeyPressedLastFrame: false,
        dustTimer: 0,
    },
    obstacles: [],
    clouds: [],
    particles: [],
    screenshake: 0,
    milestoneFlashing: 0,
    muted: false,
    nightMode: false,
    poweredOn: true,
    nextObstacleSpawnDist: 400,
    nextCloudSpawnDist: 100,
    totalDistanceTravelled: 0,
});

const checkCollision = (runner: RunnerState, obstacle: Obstacle): boolean => {
    const dinoLeft = runner.x + DINO_COLLIDER_PADDING_X;
    const dinoRight = runner.x + runner.width - DINO_COLLIDER_PADDING_X;
    const dinoTop = runner.y + DINO_COLLIDER_PADDING_Y;
    const dinoBottom = runner.y + runner.height - DINO_COLLIDER_PADDING_Y;

    const obsLeft = obstacle.x + OBSTACLE_COLLIDER_PADDING_X;
    const obsRight = obstacle.x + obstacle.width - OBSTACLE_COLLIDER_PADDING_X;
    const obsTop = obstacle.y + OBSTACLE_COLLIDER_PADDING_Y;
    const obsBottom =
        obstacle.y + obstacle.height - OBSTACLE_COLLIDER_PADDING_Y;

    return (
        dinoLeft < obsRight &&
        dinoRight > obsLeft &&
        dinoTop < obsBottom &&
        dinoBottom > obsTop
    );
};

export const tickGame = (
    state: GameState,
    keys: InputKeys,
    dt: number,
    time: number,
    random: () => number,
): {
    readonly nextState: GameState;
    readonly events: ReadonlyArray<GameEvent>;
} => {
    // CABINET IS POWERED DOWN, WHY ARE WE TICKING? RETURN IMMEDIATELY, DO NOTHING!
    if (!state.poweredOn) {
        return { nextState: state, events: [] };
    }

    const events: GameEvent[] = [];

    // GAME LOBBY DECORATION STATION: JIGGLE THE SHAKE, UPDATE PARTICLE FLUFF, DRIFT THE CLOUDS
    if (state.status !== "running") {
        // EARTHQUAKE ENERGETICS DAMPENING OVER TIME
        const nextScreenshake = Math.max(
            0,
            state.screenshake - state.screenshake * SCREENSHAKE_DECAY * dt,
        );

        // DRIFT THE FLUFFY DECEPTIVE CLOUDS TO THE LEFT
        const speed = INITIAL_SPEED;
        const updatedClouds = state.clouds
            .map((c) => ({ ...c, x: c.x - speed * CLOUD_SPEED_RATIO * dt }))
            .filter((c) => c.x > -100);

        // SPAWN CLOUDS SO THE PLAYER HAS SOMETHING TO STARE AT WHILE WEEPING OVER GAME OVER
        let nextCloudDist =
            state.nextCloudSpawnDist - speed * CLOUD_SPEED_RATIO * dt;
        const finalClouds = [...updatedClouds];
        if (nextCloudDist <= 0) {
            finalClouds.push({
                id: `cloud-${time}-${random()}`,
                x: GAME_WIDTH + 100,
                y: 30 + random() * 90,
            });
            nextCloudDist =
                MIN_CLOUD_SPAWN_GAP + random() * MAX_CLOUD_SPAWN_GAP_EXTRA;
        }

        // UPDATE LAZY FLOATING PIXELS
        const updatedParticles = state.particles
            .map((p) => ({
                ...p,
                x: p.x + p.vx * dt,
                y: p.y + p.vy * dt,
                life: p.life - dt,
            }))
            .filter((p) => p.life > 0);

        return {
            nextState: {
                ...state,
                screenshake: nextScreenshake,
                clouds: finalClouds,
                nextCloudSpawnDist: nextCloudDist,
                particles: updatedParticles,
            },
            events: [],
        };
    }

    // 1. DINO PHYSICS & KINETICS
    const speed = Math.min(
        MAX_SPEED,
        INITIAL_SPEED + (state.score / 10) * ACCELERATION_RATE,
    );

    let isDucking = keys.duck && state.runner.y >= GROUND_Y - DINO_HEIGHT - 10;
    const wantsToJump = keys.jump && !state.runner.jumpKeyPressedLastFrame;

    let jumps = state.runner.jumps;
    let velocity = state.runner.velocity;
    let y = state.runner.y;

    if (wantsToJump) {
        if (jumps === 0) {
            velocity = JUMP_VELOCITY;
            jumps = 1;
            isDucking = false;
            events.push("dino-jump");
        } else if (jumps === 1) {
            velocity = DOUBLE_JUMP_VELOCITY;
            jumps = 2;
            isDucking = false;
            events.push("dino-jump");
        }
    }

    // GRAVITY DRAGS DINO DOWN TO HIS CRUEL CACTUS DESTINY
    const dinoHeight = isDucking ? DINO_DUCK_HEIGHT : DINO_HEIGHT;
    const dinoWidth = isDucking ? DINO_DUCK_WIDTH : DINO_WIDTH;
    const currentGroundY = GROUND_Y - dinoHeight;

    // DINO SQUAT GLUE: LOCK THE BEAST ONTO THE DUST LINE IF HE WAS ALREADY GROUNDED
    const prevGroundY =
        GROUND_Y - (state.runner.ducking ? DINO_DUCK_HEIGHT : DINO_HEIGHT);
    const wasOnGround = state.runner.y >= prevGroundY - 1;

    if (wasOnGround && velocity >= 0) {
        y = currentGroundY;
        velocity = 0;
        jumps = 0;
    } else if (y < currentGroundY) {
        velocity += GRAVITY * dt;
    }

    y += velocity * dt;

    let landed = false;
    if (y >= currentGroundY) {
        y = currentGroundY;
        velocity = 0;
        if (jumps > 0) {
            landed = true;
            events.push("dino-land");
        }
        jumps = 0;
    }

    // DECREMENT IMMORTALITY COOLDOWN CLOCK
    const invulnerableTimeRemaining = Math.max(
        0,
        state.runner.invulnerableTimeRemaining - dt,
    );

    // DUST PARTICLE PUFF TIMERS
    let dustTimer = state.runner.dustTimer - dt;
    const newParticles: Particle[] = [];

    // EXPLODE DUST ON LANDING FOR CINEMATIC FLAIR
    if (landed) {
        for (let i = 0; i < LAND_DUST_COUNT; i++) {
            newParticles.push({
                x: DINO_SPAWN_X + dinoWidth / 2,
                y: GROUND_Y - 2,
                vx: -speed * 0.4 + (random() - 0.5) * 80,
                vy: -30 - random() * 40,
                life: PARTICLE_LIFETIME * (0.6 + random() * 0.4),
                maxLife: PARTICLE_LIFETIME,
                size: 2 + random() * 3,
                color: state.nightMode ? "#f3f0df" : "#535353",
            });
        }
    }

    // SPIT RUNNING DUST SO HE LOOKS LIKE HE'S SPRINTING FOR HIS DEAR LIFE
    if (y >= currentGroundY && !isDucking) {
        if (dustTimer <= 0) {
            newParticles.push({
                x: DINO_SPAWN_X + 4,
                y: GROUND_Y - 2,
                vx: -speed * 0.5 - random() * 60,
                vy: -10 - random() * 20,
                life: PARTICLE_LIFETIME * (0.5 + random() * 0.5),
                maxLife: PARTICLE_LIFETIME,
                size: 1.5 + random() * 2.5,
                color: state.nightMode ? "#f3f0df" : "#535353",
            });
            dustTimer = DUST_SPAWN_INTERVAL;
        }
    }

    // CYCLE THE LEG SPRITES SO IT LOOKS LIKE HE HAS KINETIC LEGS
    let runningTime = state.runner.runningTime;
    let step = state.runner.step;
    if (y >= currentGroundY) {
        runningTime += dt;
        step = Math.floor(runningTime / 0.08) % 2;
    } else {
        step = 0;
    }

    const nextRunner: RunnerState = {
        x: DINO_SPAWN_X,
        y,
        width: dinoWidth,
        height: dinoHeight,
        velocity,
        jumps,
        ducking: isDucking,
        invulnerableTimeRemaining,
        step,
        runningTime,
        jumpKeyPressedLastFrame: keys.jump,
        dustTimer,
    };

    // 2. OBSTACLE SPAGHETTI: SHIFT DESTRUCTIVE BODIES TO THE LEFT
    let nextObstacleSpawnDist = state.nextObstacleSpawnDist - speed * dt;
    const nextObstacles = state.obstacles
        .map((obs) => {
            const obsSpeed = obs.type === "bird" ? speed + 80 : speed;
            return { ...obs, x: obs.x - obsSpeed * dt };
        })
        .filter((obs) => obs.x + obs.width > -100);

    const finalObstacles = [...nextObstacles];

    if (nextObstacleSpawnDist <= 0) {
        // SPAWN PROTOCOL ENGAGED: LET'S CHOOSE A NEW FORM OF MISERY FOR THE PLAYER
        const canSpawnBird = state.score > BIRD_SPAWN_SCORE_THRESHOLD;
        const spawnBird = canSpawnBird && random() > 0.7;

        if (spawnBird) {
            const heightRand = random();
            const birdHeightClass =
                heightRand < 0.33
                    ? "low"
                    : heightRand < 0.66
                      ? "medium"
                      : "high";
            const spawnY =
                birdHeightClass === "low"
                    ? BIRD_HEIGHT_LOW
                    : birdHeightClass === "medium"
                      ? BIRD_HEIGHT_MED
                      : BIRD_HEIGHT_HIGH;

            finalObstacles.push({
                id: `bird-${time}-${random()}`,
                type: "bird",
                x: GAME_WIDTH + 50,
                y: spawnY,
                width: BIRD_WIDTH,
                height: BIRD_HEIGHT,
                birdHeightClass,
            });
        } else {
            // LARGE OR SMALL CACTI DESTRUCTIVE UNITS
            const isLarge = random() > 0.5;
            const height = isLarge ? 50 : 35;
            // CACTUS CLUSTERING: PACK THEM TOGETHER TO ENSURE MAXIMUM STRESS
            const groupSize = 1 + Math.floor(random() * 3);
            const width = isLarge ? 25 * groupSize : 17 * groupSize;

            finalObstacles.push({
                id: `cactus-${time}-${random()}`,
                type: isLarge ? "cactus-large" : "cactus-small",
                x: GAME_WIDTH + 50,
                y: GROUND_Y - height,
                width,
                height,
            });
        }

        events.push("obstacle-spawn");
        // SPEED SCALING GAP: MAKE GAPS LARGER AS WE RUN FASTER SO THE JUMP IS PHYSICALLY POSSIBLE FOR HUMANS
        const gapScaling = speed / INITIAL_SPEED;
        nextObstacleSpawnDist =
            (MIN_OBSTACLE_GAP + random() * MAX_OBSTACLE_GAP_EXTRA) * gapScaling;
    }

    // 3. CLOUDS UPDATE LOOP
    let nextCloudSpawnDist =
        state.nextCloudSpawnDist - speed * CLOUD_SPEED_RATIO * dt;
    const nextClouds = state.clouds
        .map((c) => ({ ...c, x: c.x - speed * CLOUD_SPEED_RATIO * dt }))
        .filter((c) => c.x > -100);

    const finalClouds = [...nextClouds];

    if (nextCloudSpawnDist <= 0) {
        finalClouds.push({
            id: `cloud-${time}-${random()}`,
            x: GAME_WIDTH + 100,
            y: 30 + random() * 90,
        });
        nextCloudSpawnDist =
            MIN_CLOUD_SPAWN_GAP + random() * MAX_CLOUD_SPAWN_GAP_EXTRA;
    }

    // 4. THE FATAL MOMENT: CHECK IF THE DINO BASHED HIS FACE INTO AN OBSTACLE
    let lives = state.lives;
    let status: GameStatus = state.status;
    let screenshake = state.screenshake;
    let invulnerableTime = invulnerableTimeRemaining;
    let finalObstaclesAfterCollision = finalObstacles;

    if (invulnerableTime <= 0) {
        const crashed = finalObstacles.some((obs) =>
            checkCollision(nextRunner, obs),
        );
        if (crashed) {
            lives -= 1;
            events.push("dino-hit");

            if (lives <= 0) {
                status = "game-over";
                events.push("game-over");

                // SPARK EXPLOSION APOCALYPSE: DISINTEGRATE DINO INTO CORAL-RED SHRAPNEL
                for (let i = 0; i < COLLISION_SPARK_COUNT; i++) {
                    const angle = random() * Math.PI * 2;
                    const speedAmp = 100 + random() * 200;
                    newParticles.push({
                        x: nextRunner.x + dinoWidth / 2,
                        y: nextRunner.y + dinoHeight / 2,
                        vx: Math.cos(angle) * speedAmp,
                        vy: Math.sin(angle) * speedAmp - 50,
                        life: PARTICLE_LIFETIME * 1.5 * (0.5 + random() * 0.5),
                        maxLife: PARTICLE_LIFETIME * 1.5,
                        size: 3 + random() * 4,
                        color: "#d55d45",
                    });
                }
            } else {
                // LUCKY RECOVERY: GIVE THE PLAYER A GOD-MODE FLASHING BREAK, SHAKE SCREEN, NUKING NEARBY CACTI
                invulnerableTime = INVULNERABLE_DURATION;
                screenshake = IMPACT_SCREENSHAKE;
                finalObstaclesAfterCollision = finalObstacles.filter(
                    (obs) => obs.x > GAME_WIDTH * 0.6,
                );

                // DUST SHRAPNEL PUFF FROM IMPACT
                for (let i = 0; i < 6; i++) {
                    newParticles.push({
                        x: nextRunner.x + dinoWidth,
                        y: nextRunner.y + dinoHeight / 2,
                        vx: speed * 0.3 + random() * 100,
                        vy: (random() - 0.5) * 150,
                        life: PARTICLE_LIFETIME * 0.8,
                        maxLife: PARTICLE_LIFETIME * 0.8,
                        size: 2 + random() * 3,
                        color: "#b24d3b",
                    });
                }
            }
        }
    }

    // 5. UPDATE FLOATING DEBRIS
    const activeParticles = state.particles
        .map((p) => ({
            ...p,
            x: p.x + p.vx * dt,
            y: p.y + p.vy * dt,
            life: p.life - dt,
        }))
        .filter((p) => p.life > 0);

    const finalParticles = [...activeParticles, ...newParticles];

    // 6. SCORE TICKING ENGINE & HIGHSCORE CALCULATORS
    const scoreIncrease = dt * 10;
    const score = state.score + scoreIncrease;
    const highScore = Math.max(state.highScore, Math.floor(score / 10));

    // CONGRATULATIONS FLASHBANG TRIPPERS: ALERT ON EVERY 100 VISUAL SCORE (1000 ENGINE SCORE)
    const prevVisualScore = Math.floor(state.score / 10);
    const nextVisualScore = Math.floor(score / 10);
    const milestoneTriggered =
        nextVisualScore > 0 &&
        Math.floor(nextVisualScore / 100) > Math.floor(prevVisualScore / 100);

    let milestoneFlashing = state.milestoneFlashing - dt;
    if (milestoneTriggered) {
        events.push("milestone");
        milestoneFlashing = 1.5; // flash screen for 1.5 seconds
    }

    // SLOWLY STABILIZE EARTHQUAKE SHAKE BACK TO CALM
    const nextScreenshake = Math.max(0, screenshake - 30 * dt);

    return {
        nextState: {
            ...state,
            status,
            score,
            highScore,
            lives,
            runner: {
                ...nextRunner,
                invulnerableTimeRemaining: invulnerableTime,
            },
            obstacles: finalObstaclesAfterCollision,
            clouds: finalClouds,
            particles: finalParticles,
            screenshake: nextScreenshake,
            milestoneFlashing: Math.max(0, milestoneFlashing),
            nextObstacleSpawnDist,
            nextCloudSpawnDist,
            totalDistanceTravelled: state.totalDistanceTravelled + speed * dt,
        },
        events,
    };
};
