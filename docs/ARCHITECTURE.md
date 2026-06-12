# Architecture Blueprint: Pragmatic Flat Service Architecture (V3)

## 1. Architectural Philosophy: Pragmatic Minimalism
While enterprise-scale backends benefit from Hexagonal (Ports & Adapters) isolation, lightweight CLI utilities suffer under that level of directory over-engineering. Spreading a single commit generation routine across 30 folders and layers creates "import hell" and slows development.

Our V3 architecture employs a **Pragmatic Flat Service Pattern**. We retain the strict separation of concerns, Object-Oriented dependency injection, and complete testability of our previous layers, but we collapse the file-system clutter:
- **High-Cohesion Bundling**: Closely related services (e.g., Git Operations, Diff parsers, and History compilers) live as separate, clean classes inside a single modular domain file (`git.ts`).
- **Zero-Indirection Core**: We removed abstract ports and tech adapter wrappers. Use Cases directly interact with decoupled classes (like `GitService` and `BaseAIService`) using standard constructor dependency injection.
- **Ultra-Fast Tooling**: Replaced Prettier and ESLint with **Biome**, consolidating our code linter and formatting guidelines into a single, Rust-based compiler file (`biome.json`).

---

## 2. Directory Layout and File Map

The simplified source tree is organized into a highly compact, readable layout of exactly 11 files inside `src/`:

```text
src/
├── commands.ts                  # Inbound Controllers (CLI command routers)
├── core/
│   ├── GenerateCommitUseCase.ts # Main application workflow orchestrator
│   └── GenerateCommitUseCase.test.ts # 100% Isolated, blazingly fast unit test suite
│
├── services/
│   ├── ai.ts                    # AI Domain (Google/Ollama services, Factory, and PromptBuilder)
│   ├── analysis.ts              # Code analysis (Semantic/Branch Analyzers, Breaking Change detectors)
│   ├── config.ts                # Application configuration loader (ConfigManager)
│   └── git.ts                   # Git Domain (Git process runners, Diff parser, and History services)
│
├── prompts.ts                   # Centralized, immutable system and LLM prompt templates
├── types.ts                     # Centralized, strict TypeScript type declarations
├── utils.ts                     # Consolidated platform utilities (CI, logs, UI, hook installers)
│
└── index.ts                     # Global CLI bootloader entrypoint
```

---

## 3. Class Relationship Map

Even though files are flattened, dependencies remain decoupled. High-level orchestrators never directly instantiate concrete low-level implementations. Instead, they depend on **Abstract Base Classes** and parameter configuration injection:

```text
                      ┌──────────────────────┐
                      │       index.ts       │
                      └──────────┬───────────┘
                                 ▼
                      ┌──────────────────────┐
                      │     commands.ts      │
                      └──────────┬───────────┘
                                 │ (Dependency Injection)
                                 ▼
                      ┌──────────────────────┐
                      │GenerateCommitUseCase │
                      └────┬────────────┬────┘
                           │            │
         ┌─────────────────┘            └─────────────────┐
         ▼                                                ▼
┌─────────────────┐                              ┌─────────────────┐
│   GitService    │                              │  BaseAIService  │
│  (git.ts CLI)   │                              │ (ai.ts Abstract)│
└─────────────────┘                              └────────┬────────┘
                                                          │
                                            ┌─────────────┴─────────────┐
                                            ▼                           ▼
                                   ┌─────────────────┐         ┌─────────────────┐
                                   │ GoogleAIService │         │ OllamaAIService │
                                   │ (Gemini API JS) │         │ (Ollama Local)  │
                                   └─────────────────┘         └─────────────────┘
```

---

## 4. Decoupled Test Isolation (Mocking)

By designing our use cases to receive their services as constructor parameters (Dependency Injection), we maintain **100% isolated test coverage**.

Inside `GenerateCommitUseCase.test.ts`, we mock the `GitService` and `BaseAIService` objects as simple, typed JavaScript variables containing Jest spies (`jest.fn()`). This proves our core application logic is strictly deterministic and can be verified in under **10 milliseconds** without accessing real git folders or invoking network AI API tokens.

---

## 5. Formatting and Tooling Standard (Biome)
We enforce a strict style guide maintained by **Biome**:
- **Formatter**: Code formatting is completed in under 50ms using safe Rust compiles.
- **Imports**: Biome automatically sorts and organizes imports recursively inside files.
- **Node Protocol**: Node.js core modules are strictly prefixed (e.g., `import fs from 'node:fs'`).
