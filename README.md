# AI Commit Generator

An intelligent, privacy-focused commit message generator that leverages local LLMs (Ollama) with optional cloud fallback (Google AI), providing semantic understanding of code changes while maintaining conventional commit standards.

## 🚀 Features

- **Privacy First**: Local processing via Ollama by default.
- **Conventional Commits**: Strict adherence to the Conventional Commits specification.
- **Semantic Analysis**: Automatic detection of scopes, change types, and breaking changes.
- **Multi-LLM Support**: Seamlessly switch between Ollama and Google Gemini with automatic key rotation.
- **Project Memory**: Learns your project's specific commit style over time.
- **Ecosystem Tools**: Generate PR summaries, changelogs, and AI-powered release notes.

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

### 1. Environment Variables (.env)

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

```bash
# Analyze all changes
ai-commit generate

# Use only staged changes
ai-commit generate --staged

# Provide additional context
ai-commit generate -m "fixing login race condition"
```

### PR/Branch Summary

```bash
ai-commit summary --target main
```

### Changelog & Release Notes

```bash
# Generate CHANGELOG.md
ai-commit changelog

# Generate AI release notes
ai-commit release-notes
```

## 🧠 Advanced Context

### Project Outline

To give the AI a deeper understanding of your architecture, create a file at:
`.local/projectOutlineGitCommit.md`

### Commit Memory

The tool stores a history of your accepted commits in `.local/commit-memory.json` to ensure style consistency.

## 🛡 Privacy

- **Ollama**: Your code never leaves your machine.
- **Google AI**: Diffs are sent to Google APIs only if explicitly configured.

## 📄 License

MIT
