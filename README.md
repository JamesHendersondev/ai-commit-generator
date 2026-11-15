# AI Commit Generator (v4)

A deterministic, privacy-first CLI that generates Conventional Commits, Pull Request summaries, bounded changelogs, and customer-facing release notes using **Google Gemini** or local **Ollama** models.

---

## Key Features

- **Safe by Default**: Analyzes only already-staged changes (`git diff --cached`). Never stages your files unexpectedly.
- **Local-First Privacy**: Supports local Ollama models (`llama3`, `qwen2.5-coder`). Diffs and source code never leave your machine when running locally.
- **Token-Aware Diff Assembly**: Automatically replaces binary assets, media files, and fonts with lightweight metadata stubs, caps lockfiles at 100 lines, and strictly budgets prompts to prevent context overflows.
- **Secret & Key Shield**: Scans and masks `.env` variables, private keys, and cloud API tokens before network transmission.
- **Deterministic Linter**: Automatically enforces Conventional Commits (<= 50 character titles, lowercase imperative mood, no terminal punctuation, and hard-wrapped 72-column descriptions).
- **Non-Recursive Git Hook**: Installs a safe `prepare-commit-msg` hook that updates Git's buffer without triggering recursive commits.

---

## Architecture Overview

```text
src/
├── cli.ts                   # Executable CLI entrypoint (Commander)
├── commands/                # Inbound controllers
│   ├── commit.ts            # 'ai-commit generate' (interactive review flow)
│   ├── summary.ts           # 'ai-commit summary' (PR description generator)
│   ├── changelog.ts         # 'ai-commit changelog' (bounded commit ranges)
│   ├── release-notes.ts     # 'ai-commit release-notes' (customer notes)
│   ├── hook.ts              # 'ai-commit hook install|uninstall'
│   └── doctor.ts            # 'ai-commit doctor' (environment health audit)
├── core/                    # Pure domain logic (100% testable)
│   ├── context.ts           # Token budgeting, lockfile caps & asset stubs
│   ├── redact.ts            # Secret detection and masking engine
│   ├── lint.ts              # Conventional Commit validator & 72-col wrapper
│   ├── rules.ts             # Auto-detects commitlint / lefthook repository rules
│   └── schemas.ts           # Zod schema definitions for structured AI outputs
├── infrastructure/          # Adapters
│   ├── git.ts               # Execa-backed Git subprocess runner
│   └── ai.ts                # Google Gemini & Ollama local REST provider
└── ui/                      # Terminal presentation
    └── prompts.ts           # @clack/prompts interactive UI components
```

---

## Installation & Setup

### 1. Global Installation

```bash
# Clone the repository
git clone https://github.com/your-username/ai-commit-generator.git
cd ai-commit-generator

# Install dependencies and build
pnpm install
pnpm build

# Link globally to system PATH
pnpm link --global
```

### 2. Configuration (`.env`)

Create a `.env` file in your home directory (`~/.ai-commit.env`) or project root:

```env
# Primary Google Gemini API key
GOOGLE_API_KEY=AIzaSyD-your-key-here

# Optional: Fallback rotation keys (used automatically if primary hits quota)
GOOGLE_API_KEY_1=AIzaSyD-fallback-key-1
GOOGLE_API_KEY_2=AIzaSyD-fallback-key-2

# Optional: Default to Ollama for local privacy
# AI_PROVIDER=ollama
# OLLAMA_BASE_URL=http://localhost:11434
# OLLAMA_MODEL=llama3
```

---

## Usage Guide

### Generate Commit Message

```bash
# Stage your changes
git add src/auth/login.ts

# Generate commit message (interactive preview, edit, accept, cancel)
ai-commit

# Provide intent hint to guide the generation
ai-commit -m "fix token expiration edge case"

# Stage all tracked files automatically
ai-commit --all

# Run 100% locally via Ollama (zero network traffic)
ai-commit --provider ollama --model llama3

# Preview generated message without committing
ai-commit --dry-run
```

### Generate PR Summary

```bash
# Generate Pull Request summary comparing current branch against main
ai-commit summary --target main
```

### Generate Range-Bounded Changelog

```bash
# Generates a structured CHANGELOG from the latest git tag to HEAD
ai-commit changelog

# Write directly to CHANGELOG.md across a specific version range
ai-commit changelog --from v1.0.0 --to HEAD --write
```

### System Health Diagnostic

Audit your environment, Git state, configured API keys, and local Ollama connectivity:

```bash
ai-commit doctor
```

### Git Hook Integration

Enable automatic commit message generation on every `git commit`:

```bash
ai-commit hook install
```

---

## Verification & Quality Gates

```bash
pnpm check      # Biome linter and formatter check
pnpm typecheck  # TypeScript strict compiler verification
pnpm test       # Vitest unit and Git integration test suite
pnpm build      # Bundle standalone binary with tsdown
```

---

## License

MIT
