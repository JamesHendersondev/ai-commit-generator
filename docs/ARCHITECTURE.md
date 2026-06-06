# Architecture Blueprint: Hexagonal Core Isolation (V3)

## 1. Core Philosophy
The AI Commit Generator is engineered using **Hexagonal Architecture** (also known as Ports and Adapters). The central premise of this pattern is **Core Isolation**: our core business rules, semantic analysis, and prompt orchestrations must remain completely pure and isolated from external frameworks, CLI parsers (Commander), operating system child-processes, and network protocols.

By separating **what** our application does (the application core) from **how** it interacts with the physical world (the infrastructure and adapters), we ensure:
- **Absolute Testability**: Core logic can be unit-tested in under 10 milliseconds using mock port doubles.
- **Environment Agnosticism**: The core engine is pure TypeScript. It can be compiled to run on Node.js, directly in browser runtimes, or on edge workers without modifications.
- **Seamless Modularity**: Switching from a CLI tool to an embedded Express web server, a GitHub Action, or a Slack bot requires only plugging in a new *Inbound Adapter*—the core engine remains unchanged.

---

## 2. Directory Layout Map

The simplified and consolidated V3 source tree is strictly organized into 5 logical boundaries:

```text
src/
├── domain/                      # Pure, framework-free business models, types, and validation
│   └── types.ts                 # Centralized type contracts and entity interfaces
│
├── ports/                       # System boundary contracts (Pure TypeScript Interfaces)
│   ├── ConfigRepositoryPort.ts  # Contract for retrieving configurations
│   ├── GitRepositoryPort.ts     # Contract for interaction with Git CLI
│   └── LLMProviderPort.ts       # Contract for request/response LLM messaging
│
├── application/                 # Pure application orchestration
│   ├── services/                # Business services (Diff parser, Prompt builder, Analyzers)
│   └── use-cases/               # Command orchestrators (GenerateCommitUseCase.ts)
│
├── adapters/                    # Concrete technology integrations
│   ├── inbound/                 # CLI / Web Controllers driving the application
│   │   └── cli/                 # Commander command routing adapters
│   └── outbound/                # External tools driven by the application (Git process, Gemini)
│
├── infrastructure/              # Low-level system-specific configurations & utilities
│   ├── ci/                      # CI pipeline environment detection
│   ├── config/                  # Native environment environment loaders (.env parsing)
│   ├── hooks/                   # Preparing git-hook installers
│   ├── plugins/                 # Extensibility plugin orchestrators
│   ├── prompts/                 # Prompt templates
│   ├── validation/              # Strict conventional commit linter logic
│   └── utils/                   # Shared logging, parsing, and context loaders
│
└── index.ts                     # Main global bootloader entrypoint
```

---

## 3. Directional Dependency Rules

Our architecture enforces a strict **Inward-Only Dependency Rule**:

```text
Adapters (Outer) ──► Ports (Boundary) ──► Application Core (Inner) ──► Domain (Heart)
```

1. **The Domain is Pure**: Files under `src/domain/` can never import anything from `ports`, `application`, `adapters`, or `infrastructure`. They are 100% self-contained.
2. **The Core Only Knows Contracts**: Use cases and services under `src/application/` can interact with ports and domain types, but they are forbidden from importing files from `adapters` or `infrastructure`.
3. **Adapters Implement Ports**: Files under `src/adapters/` depend on `ports` and `domain`. They can import configuration details or tools, but all business communication passes across port boundaries.
4. **Loose Coupling**: Code dependencies are inverted. Instead of the application importing low-level modules, both high-level and low-level code depend on abstract ports (TypeScript interfaces) defined inside the core boundary.

---

## 4. Port and Adapter Contract Boundaries

Our core communicates with outer resources through three main Port interfaces under `src/ports/`:

### ConfigRepositoryPort
*   **Purpose**: Abstracts where application and project configurations are loaded from.
*   **Adapter Implementation**: `ConfigManagerAdapter.ts` loads configurations from local defaults, `.env` file variables, and project `ai-commit-config.yaml` files.

### GitRepositoryPort
*   **Purpose**: Abstracts low-level version control operations.
*   **Adapter Implementation**: `ChildProcessGitAdapter.ts` wraps standard Node.js `child_process.execFile` execution steps, invoking local terminal commands against Git CLI.

### LLMProviderPort
*   **Purpose**: Abstracts AI model chat pipelines.
*   **Adapter Implementation**: Modified by `AIAdapterFactory.ts` to spin up either `OllamaAIAdapter` (local Ollama container calls) or `GoogleAIAdapter` (Gemini SDK API calls with key-rotation resiliency).

---

## 5. Execution Data Flow (Sarah's Journey)

When a developer generates a commit message, the system routes data as follows:

1.  **Inbound Trigger**: The developer runs `ai-commit generate`. The Commander parser inside `src/adapters/inbound/cli/generate.ts` parses CLI flags.
2.  **Usecase Dispatch**: The command file instantiates the concrete `ChildProcessGitAdapter` and `AIAdapterFactory`, and injects them into `GenerateCommitUseCase.ts` (Dependency Injection).
3.  **Core Processing**:
    -   `GenerateCommitUseCase` uses `GitDiffService` to execute staging commands and extract raw diff text via `GitRepositoryPort`.
    -   It triggers `SemanticAnalyzer` to inspect modified folders and flag potential breaking changes.
    -   It fetches past git commit logs to build a style context.
    -   It calls `PromptBuilderService` to compile the final multi-layered text payload.
4.  **Outbound Request**: The Use Case dispatches the prompt through the abstract `LLMProviderPort`. The active LLM Adapter intercepts the request, runs the HTTP thread, parses the JSON return payload, and sends it back to the Use Case.
5.  **Output Resolution**: The Use Case hands the structured commit payload back to the CLI controller adapter. The controller runs `PluginManager` hooks, displays the terminal refinement UI, and dispatches the final approved string to `git commit` via the Git port.
