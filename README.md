<p align="center">
    <img src="./docs/dino_game.png" alt="Dino Runner"/>
</p>

<h1 align="center"> <img src="./docs/dino.png" alt="Dino Runner" width="30" /> Arcade Dino</h1>

<p align="center">
    <strong>
        A high-fidelity retro arcade cabinet edition of the classic Chrome T-Rex runner game. Built with React 19, TypeScript, and Bun with deterministic physics.
    </strong>
</p>

<p align="center">
    <a href="https://react.dev">
        <img alt="React" src="https://img.shields.io/badge/React-19.2.7-61DAFB?style=flat&logo=react&logoColor=61DAFB" />
    </a>
    <a href="https://www.typescriptlang.org">
        <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7.0.2-3178C6?style=flat&logo=typescript&logoColor=3178C6" />
    </a>
    <a href="https://bun.sh">
        <img alt="Bun" src="https://img.shields.io/badge/Bun-1.3.13-F9F1E7?style=flat&logo=bun&logoColor=F9F1E7" />
    </a>
    <a>
        <img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-none-B5EAD7?style=flat" />
    </a>
    <a href="./LICENSE">
        <img alt="License" src="https://img.shields.io/badge/license-MIT-AEC6CF?style=flat" />
    </a>
</p>

## 📖 Overview

**React Arcade Dino** refactors the classic T-Rex runner into clean, decoupled architectural layers. It features an isolated game physics engine that does not depend on the browser DOM or canvas, making the entire gameplay logic fully testable.

Key architectural layers of the project:

| Layer             | Folder / File                                              | Responsibility                                                           |
| :---------------- | :--------------------------------------------------------- | :----------------------------------------------------------------------- |
| **Game Engine**   | [`./src/game/engine/`](./src/game/engine/)                 | Pure state transitions, physics, score tracking, and obstacle generation |
| **Renderer**      | [`./src/game/rendering/`](./src/game/rendering/)           | Canvas drawing operations, particle updates, and theme recoloring        |
| **React Hook**    | [`./src/hooks/useDinoGame.ts`](./src/hooks/useDinoGame.ts) | Fixed-timestep game loop, input polling, and sound effects               |
| **UI Components** | [`./src/components/`](./src/components/)                   | Retro cabinet shell structure and game controls styled with custom CSS   |

## 📂 Repository Structure

```
.
├── public
│   └── favicon.ico
├── src
│   ├── assets
│   │   ├── chrome-dino-sprite.png
│   │   ├── hit.ogg
│   │   ├── jump.ogg
│   │   └── milestone.ogg
│   ├── components
│   │   ├── atoms
│   │   │   ├── Button
│   │   │   ├── Led
│   │   │   └── Speaker
│   │   ├── molecules
│   │   │   ├── Hud
│   │   │   └── Screen
│   │   └── organisms
│   │       └── ArcadeRunner
│   ├── game
│   │   ├── engine
│   │   │   ├── constants.ts
│   │   │   ├── state.ts
│   │   │   └── types.ts
│   │   ├── rendering
│   │   │   └── draw-game.ts
│   │   ├── draw-game.ts
│   │   └── types.ts
│   ├── hooks
│   │   └── useDinoGame.ts
│   ├── lib
│   │   └── cn.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── tests
│   └── game.test.ts
├── bun.lock
├── bunfig.toml
├── CITATION.cff
├── CODE_OF_CONDUCT.md
├── CODEOWNERS
├── github.md
├── index.html
├── LICENSE
├── package.json
├── README.md
├── SECURITY.md
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

## ⌨️ Scripts

The project utilizes Bun scripts for the development workflow.

```sh
bun run dev          # Start local Vite development server
bun run build        # Compile TypeScript and build production bundle
bun run typecheck    # Run strict compiler checks
bun run lint         # Check styles and syntax warnings using Oxlint
bun test             # Run the full unit test suite
```

### Script details

| Command     | Tool       | Purpose                                     |
| :---------- | :--------- | :------------------------------------------ |
| `dev`       | Vite       | Live hot-reloading preview in local browser |
| `build`     | tsc + Vite | Production bundles output to `dist/`        |
| `typecheck` | tsc        | Strict TypeScript compilation check         |
| `lint`      | Oxlint     | Fast syntax rules and code format checks    |
| `test`      | Bun Test   | Execute engine unit tests                   |

## 🚀 Getting Started

### Prerequisites

You must install [Bun](https://bun.sh) to run the toolchain.

**macOS / Linux**

```sh
curl -fsSL https://bun.sh/install | bash
```

**Windows (PowerShell)**

```powershell
powershell -c "irm bun.sh/install.ps1 | iex"
```

### Setup

Install the exact package dependencies:

```sh
bun install
```

Verify that Bun is installed and paths are correct:

```sh
bun --version
```

### Development

Start the Hot Module Replacement (HMR) local dev server:

```sh
bun run dev
```

The app will be running at `http://localhost:5173`.

---

## 🔬 Core Gameplay Architecture

The physics loop operates independently of screen refresh rates:

- **Fixed-Timestep Physics**: Delta times are accumulated between animation frames. The physics updates run in a loop at a constant tick rate, guaranteeing uniform jump heights and obstacle speeds on all monitors.
- **Double Jumps**: Supports a second jump boost while in mid-air with a slightly smaller velocity parameter. Jump counters reset automatically upon landing.
- **Shrunk Colliders**: Applies inward collision margins of 4-6px on bounding boxes so that close calls are satisfying and feel fair to the player.
- **Active Birds**: Birds spawn at three distinct heights and fly leftwards at `speed + 80` px/s, creating an active dodging mechanic.
- **Theme-Synchronized Hearts**: Removed red accents. The HUD overlay color adapts to flat day (dark grey `#535353`) and night (light beige `#f3f0df`) modes.
- **Unit Tests**: Full state updates, jumps, duck heights, physics gravity, bird heights, collisions, and life reductions are covered by a suite inside `tests/game.test.ts`.

## 📜 License

This project is licensed under the **MIT License**. See the [LICENSE](./LICENSE) file for details.

<p align="center">
  <sub>Built with ⚛️, ⚡ and 🦖</sub>
</p>
