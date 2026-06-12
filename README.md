# AI Commit Generator

An intelligent, privacy-focused commit message generator that leverages local LLMs (Ollama) with optional cloud fallback (Google AI), providing semantic understanding of code changes while maintaining conventional commit standards.

## 🚀 Features

- **Privacy First**: Local processing via Ollama by default.
- **Conventional Commits**: Strict adherence to the Conventional Commits specification.
- **Semantic Analysis**: Automatic detection of scopes, change types, and breaking changes.
- **Multi-LLM Support**: Seamlessly switch between Ollama and Google Gemini with automatic key rotation.
- **Ecosystem Tools**: Generate PR summaries, changelogs, and AI-powered release notes.
- **Blazingly Fast Tooling**: Powered by **Biome** for instantaneous linting and formatting.

## 📦 Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd ai-commit-generator

# Install dependencies
pnpm install

# Build the project
pnpm build

# Link globally
pnpm link --global
```

## ⚙️ Configuration

### Environment Variables (.env)

Create a `.env` file in your project root:

```env
# Provider Selection (google | ollama)
AI_PROVIDER=ollama

# Ollama Settings
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3

# Google AI Settings (Optional)
GOOGLE_MODEL=gemini-2.0-flash
GOOGLE_API_KEY=your_primary_key
GOOGLE_API_KEY_1=fallback_key_1
```

## 🛠 Usage

### Generate Commit Message

Analyze your current changes and generate a professional commit message.

```bash
# Analyze all changes (auto-stages them)
ai-commit generate

# Use only already staged changes
ai-commit generate --staged

# Provide additional context to the AI
ai-commit generate -m "fixing login race condition"
```

### PR/Branch Summary

Generate a structured summary for a Pull Request by comparing your current branch with a target.

```bash
ai-commit summary --target main
```

### Changelog & Release Notes

```bash
# Generate a CHANGELOG.md based on commit history
ai-commit changelog

# Generate AI-powered high-level release notes
ai-commit release-notes
```

## 🧠 Tooling & Quality Assurance

Our development workflows are integrated with modern, high-performance compilation and code quality checkers:

### Compilation Checks
```bash
pnpm typecheck  # Run strict TypeScript compiler verification
```

### Formatting & Linting
Our formatting is powered by **Biome** (a highly optimized Rust alternative to Prettier and ESLint):
```bash
pnpm format    # Format all files inside src/
pnpm lint      # Scan code for lint warnings and potential bugs
pnpm check     # Format, lint, and organize imports simultaneously
pnpm lint:fix  # Apply safe and unsafe linter fixes automatically
```

### Automated Testing
Our use cases and analyzers are verified in isolation using Jest:
```bash
pnpm test      # Execute unit tests in isolated memory environments
```

## 🛡 Privacy

- **Ollama**: Your code never leaves your machine.
- **Google AI**: Diffs are sent to Google APIs only if explicitly configured via API keys.

## 📄 License

MIT
