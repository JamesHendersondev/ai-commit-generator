# AI Commit Generator (v4)

A deterministic, privacy-first developer CLI that generates Conventional Commits, Pull Request summaries, range-bounded changelogs, and customer-facing release notes using **local Ollama models** (100% private) or **Google Gemini**.

---

## ⚠️ PRIVACY MANIFESTO: OLLAMA VS. GOOGLE AI STUDIO

### Default Recommendation: Use Local Ollama (Air-Gapped Privacy)

By default, this tool prioritizes **local-first inference via Ollama**. Your code, diffs, variable names, and file contents **never leave your physical machine**.

### ⚠️ Cloud Warning: Google Gemini / AI Studio (USE AT YOUR OWN RISK)

If you configure `GOOGLE_API_KEY` or pass `--provider google`, your staged code diffs are transmitted across the internet to Google cloud infrastructure.

> **WARNING:** Sending proprietary business logic, private security patches, or sensitive intellectual property to third-party cloud APIs carries inherent risks of data exposure, external retention, or interception. **You use cloud providers at your own risk.**

| Feature            | Local Ollama (`--provider ollama`)         | Google AI Studio (`--provider google`)    |
| :----------------- | :----------------------------------------- | :---------------------------------------- |
| **Privacy**        | **100% Air-Gapped & Private**              | **3rd-Party Cloud Transmission**          |
| **Code Leak Risk** | **Zero**. No external network transmission | **High Risk for Private Codebases**       |
| **Cost**           | 100% Free & Unlimited                      | Free tier subject to rate limits          |
| **Compute**        | Runs on local GPU/VRAM                     | Runs on Google data centers               |
| **Recommendation** | **PRIMARY DEFAULT** for all private code   | **SECONDARY** for open-source experiments |

---

## Key Capabilities

- **Safe Staging by Default**: Analyzes only already-staged changes (`git diff --cached`). Never runs unexpected background `git add .` operations without your explicit `--all` consent.
- **Token-Aware Diff Assembly**: Automatically replaces binary assets, images, and fonts with compact metadata stubs, caps lockfiles at 100 lines, and strictly budgets prompts to prevent model context overflows.
- **Secret & Key Shield**: Built-in regex scanner masks `.env` assignments, private keys, AWS tokens, and GitHub tokens before sending diffs anywhere.
- **Deterministic Linter**: Automatically validates Conventional Commits (<= 50 character titles, imperative mood, lowercase subject, no terminal period, and hard-wrapped 72-column descriptions).
- **Non-Recursive Git Hook**: Installs a safe `prepare-commit-msg` hook that populates Git's commit buffer directly without triggering recursive loops.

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
├── core/                    # Pure domain logic (100% testable without mocks)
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

### 1. Build and Link Globally

```bash
# Clone repository
git clone https://github.com/JamesHendersondev/ai-commit-generator
cd ai-commit-generator

# Install dependencies and compile
pnpm install
pnpm build

# Link globally to system PATH (Note pnpm syntax)
pnpm -g link
```

### 2. Configuration (`.env`)

Create a `.env` file in your home directory (`~/.ai-commit.env`) or project root:

```env
# ------------------------------------------------------------------------------
# DEFAULT (RECOMMENDED): 100% Private Local Ollama
# ------------------------------------------------------------------------------
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3

# ------------------------------------------------------------------------------
# CLOUD ALTERNATIVE: Google Gemini (USE AT YOUR OWN RISK)
# ------------------------------------------------------------------------------
# AI_PROVIDER=google
# GOOGLE_API_KEY=AIzaSyD-your-primary-key
# GOOGLE_API_KEY_1=AIzaSyD-fallback-key-1
```

---

## Usage Guide

### Commit Message Generation

```bash
# 1. Stage changes safely
git add src/core/auth.ts

# 2. Generate commit (defaults to Ollama if configured, or Google)
ai-commit

# Force local Ollama execution explicitly
ai-commit --provider ollama --model qwen2.5-coder

# Provide human intent guidance
ai-commit -m "resolve session token expiration bug"

# Auto-stage all tracked changes
ai-commit --all

# Dry run mode (prints message without creating git commit)
ai-commit --dry-run
```

### Pull Request Summary

```bash
# Compares current branch against main and generates PR description
ai-commit summary --target main
```

### Range-Bounded Changelog

```bash
# Generates CHANGELOG from latest tag to HEAD
ai-commit changelog

# Specific version range written directly to CHANGELOG.md
ai-commit changelog --from v1.0.0 --to HEAD --write
```

### System Health Diagnostic

```bash
# Audits Git repository, API keys, local Ollama server, and hook status
ai-commit doctor
```

### Safe Git Hook

```bash
# Installs non-recursive prepare-commit-msg hook
ai-commit hook install
```

---

## Shell Automation Functions (`aic`)

For daily high-speed terminal usage, use our custom shell wrappers:

### Debian / Ubuntu / Linux Bash (`~/.bashrc`)

Copy the script from `scripts/aic.sh` into your `~/.bashrc`:

```bash
source path/to/ai-commit-generator/scripts/aic.sh

# Now run anywhere:
aic                       # Generates commit
aic -m "hotfix auth"      # Generates with hint
aic -a                    # Auto-stages and generates
aic -p ollama             # Forces local Ollama
aic -c                    # Copies generated message to clipboard
aic doctor                # Health check
```

### Windows PowerShell (`$PROFILE`)

Dot-source the script from `scripts/Invoke-AiCommit.ps1` in your PowerShell profile:

```powershell
. path/to/ai-commit-generator/scripts/Invoke-AiCommit.ps1

# Now run anywhere:
aic
aic -Message "hotfix auth"
aic -All
aic -Provider ollama -Model llama3
aic summary -Target main -Clip
```

---

## Verification & Quality Gates

```bash
pnpm check      # Biome linter and formatter check
pnpm typecheck  # TypeScript strict compiler verification
pnpm test       # Vitest unit and integration test suite
pnpm build      # Bundle standalone binary with tsdown
```

---

## License & Security Disclaimer

MIT License. See [LICENSE](LICENSE) for full text and third-party AI liability disclaimers.
