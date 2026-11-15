# AI Commit Generator (v4)

A deterministic, privacy-first CLI that generates Conventional Commits, Pull Request summaries, range-bounded changelogs, and customer-facing release notes.

Designed to be **100% private and local by default** via **Ollama**, with optional cloud support for **Google Gemini**.

---

## 🔒 PRIVACY MANIFESTO: LOCAL OLLAMA VS. CLOUD AI

### 1. Default Priority: Local Ollama (100% Air-Gapped & Private)

By default, `ai-commit` operates **exclusively on your physical machine** through Ollama (`http://localhost:11434`).

- **Your source code never touches the internet.**
- **Diffs, file names, and internal comments remain in local RAM.**
- **Zero data retention, zero third-party telemetry, zero leak vectors.**
- Recommended model for commits: `llama3:8b` or `qwen2.5-coder:7b`.
- Recommended model for PR summaries: `qwen2.5-coder:14b` or `llama3:8b`.

### 2. ⚠️ Cloud Warning: Google Gemini / AI Studio (USE AT YOUR OWN RISK)

You can optionally route requests to Google Gemini via API keys.

- **SECURITY WARNING:** Using Google AI Studio transmits your source code diffs, module structures, and variable names across the public internet to Google cloud infrastructure.
- **DATA EXPOSURE RISK:** Proprietary business logic, unannounced features, or internal keys can be logged or retained by external servers.
- **USE AT YOUR OWN RISK:** For sensitive, commercial, or confidential repositories, **do not use cloud models**. Stay on local Ollama.

| Vector             | Local Ollama (`--provider ollama`) | Google AI Studio (`--provider google`)  |
| :----------------- | :--------------------------------- | :-------------------------------------- |
| **Privacy**        | **Air-gapped (100% Private)**      | **3rd-Party Cloud Transmission**        |
| **Code Leak Risk** | **Zero**                           | **High Risk for Private Repositories**  |
| **Cost**           | 100% Free                          | Free tier subject to Google rate limits |
| **Hardware**       | Runs on your local GPU/RAM         | Runs on Google data centers             |
| **Priority**       | **DEFAULT & PRIMARY**              | **OPTIONAL (Explicit Opt-In Only)**     |

---

## How to Configure Your AI Provider

You do not need to pass complex flags every time you run a command. Configure your choice once in your `.env`:

### Option A: Private Local Ollama (Default & Recommended)

Create a `.env` file in your home directory (`~/.ai-commit.env`) or project root:

```env
# ------------------------------------------------------------------------------
# 100% PRIVATE LOCAL INFERENCE (DEFAULT)
# ------------------------------------------------------------------------------
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434

# Fast model for commit messages
OLLAMA_COMMIT_MODEL=llama3

# Deep reasoning model for PR summaries and release notes
OLLAMA_SUMMARY_MODEL=qwen2.5-coder:14b
```

### Option B: Google Gemini Cloud (USE AT YOUR OWN RISK)

If you are working on public open-source code and want to use Google cloud servers:

```env
# ------------------------------------------------------------------------------
# CLOUD PROVIDER (TRANSMITS CODE TO GOOGLE - USE AT YOUR OWN RISK)
# ------------------------------------------------------------------------------
AI_PROVIDER=google
GOOGLE_API_KEY=AIzaSyD-your-primary-key
GOOGLE_API_KEY_1=AIzaSyD-fallback-key-1
```

---

## Key Technical Invariants

- **Safe Staging (Staged-Only by Default)**: Operates strictly on `git diff --cached`. It will never run `git add .` behind your back without your explicit `--all` consent.
- **Token-Aware Diff Engine**: Media files, fonts, and images are converted into single-line metadata tokens (`@@ [ASSET/BINARY: file.png] @@`). Lockfiles are capped at 100 lines. Diffs are character-budgeted to prevent context overflow.
- **Secret & Key Shield**: Built-in scanner scrubs `.env` assignments, private keys, AWS tokens, and GitHub tokens before sending diffs anywhere.
- **Deterministic Linter**: Automatically enforces Conventional Commits (`type(scope): subject` <= 50 chars, imperative mood, lowercase subject, no terminal period, and hard-wrapped 72-column body).
- **Non-Recursive Git Hook**: Installs a safe `prepare-commit-msg` hook that updates Git's buffer without triggering recursive `git commit` loops.

---

## Installation & Setup

### 1. Build and Link Globally

```bash
# Clone repository
git clone https://github.com/JamesHendersondev/ai-commit-generator.git
cd ai-commit-generator

# Install dependencies and build
pnpm install
pnpm build

# Link globally to system PATH (Note pnpm syntax)
pnpm -g link
```

### 2. Verify System Health

Run the built-in diagnostic probe to verify Git status, API keys, and local Ollama connectivity:

```bash
ai-commit doctor
```

---

## CLI Usage Reference

### Generate Conventional Commit

```bash
# 1. Stage your changes safely
git add src/core/auth.ts

# 2. Generate commit (defaults to Ollama)
ai-commit

# Provide intent guidance
ai-commit -m "resolve session expiration race condition"

# Stage all tracked and untracked changes
ai-commit --all

# Explicitly override provider for one run
ai-commit --provider google

# Dry run (prints proposed commit without executing git commit)
ai-commit --dry-run
```

### Generate PR Summary

Compares your current branch against the target branch (using triple-dot `target...HEAD` diffs):

```bash
ai-commit summary --target main
```

### Range-Bounded Changelog

Extracts commits strictly within a Git range (e.g. `v1.0.0..HEAD`), categorizes them deterministically, and writes to `CHANGELOG.md`:

```bash
ai-commit changelog --from v1.0.0 --to HEAD --write
```

### Customer-Facing Release Notes

Generates customer-friendly release notes translating commits into user benefits:

```bash
ai-commit release-notes --from v1.0.0 --to HEAD
```

### Non-Recursive Git Hook

```bash
# Installs prepare-commit-msg hook
ai-commit hook install

# Uninstalls hook
ai-commit hook uninstall
```

---

## High-Speed Shell Automation (`aic`)

To execute commands instantly from anywhere in your terminal without typing `ai-commit`:

### Debian / Ubuntu / Linux Bash (`~/.bashrc`)

Copy `scripts/aic.sh` into your `~/.bashrc`:

```bash
source ~/dev/projects/active/ai-commit-generator/scripts/aic.sh

# Usage:
aic                       # Generates commit
aic -m "hotfix auth"      # Generates with hint
aic -a                    # Auto-stages everything and generates
aic -p google             # Runs via Google Gemini (Cloud)
aic -c                    # Copies generated message to clipboard
aic summary -t main -c    # Generates PR summary and copies to clipboard
aic doctor                # Health check
```

### Windows PowerShell (`$PROFILE`)

Dot-source `scripts/Invoke-AiCommit.ps1` in your PowerShell profile:

```powershell
. "$HOME/dev/projects/active/ai-commit-generator/scripts/Invoke-AiCommit.ps1"

# Usage:
aic
aic -Message "hotfix auth"
aic -All
aic -Provider google
aic summary -Target main -Clip
aic doctor
```

---

## Quality Assurance & Verification

```bash
pnpm check      # Biome 2.x linter and formatter check
pnpm typecheck  # Strict TypeScript compiler verification
pnpm test       # Vitest unit and Git integration test suite
pnpm build      # Bundle standalone binary with tsdown
```

---

## License & Security Disclaimer

MIT License. See [LICENSE](LICENSE) for third-party AI liability and data privacy disclaimers.
