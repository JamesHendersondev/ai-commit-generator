# AI Commit Generator

An intelligent, privacy-focused commit message generator that leverages local LLMs (Ollama) with optional cloud fallback (Google AI), providing semantic understanding of code changes while maintaining conventional commit standards.

## 🚀 Features

- **Privacy First**: Local processing via Ollama by default.
- **Conventional Commits**: Strict adherence to the [Conventional Commits](https://www.conventionalcommits.org/) specification.
- **Semantic Analysis**: Automatic detection of scopes, change types, and breaking changes.
- **Multi-LLM Support**: Seamlessly switch between Ollama and Google Gemini with automatic key rotation.
- **Project Memory**: Learns your project's specific commit style over time.
- **Ecosystem Tools**: Generate PR summaries, changelogs, and AI-powered release notes.
- **Git Hook Integration**: Automatically generate messages during the native git workflow.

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

Create a `.env` file in your project root or home directory:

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
GOOGLE_API_KEY_2=fallback_key_2
```

### 2. Advanced Configuration (ai-commit-config.yaml)

For granular control, create a `ai-commit-config.yaml` in your repository:

```yaml
llm:
  provider: 'ollama'
  ollama:
    model: 'llama3'
    baseUrl: 'http://localhost:11434'
    temperature: 0.3
  google:
    model: 'gemini-2.0-flash'
    apiKeys: ['key1', 'key2']

commit:
  convention: 'conventional'
```

## 🛠 Usage

### Generate Commit Message

The primary command to analyze changes and generate a message.

```bash
# Analyze all changes and stage them automatically
ai-commit generate

# Use only already staged changes
ai-commit generate --staged

# Provide additional context to the AI
ai-commit generate -m "this fix addresses the login race condition"
```

### PR/Branch Summary

Generate a structured summary for a Pull Request by comparing your current branch with a target.

```bash
# Compare against 'main'
ai-commit summary

# Compare against a specific branch
ai-commit summary --target develop
```

### Changelog & Release Notes

Manage your project history.

```bash
# Generate a CHANGELOG.md based on conventional commits
ai-commit changelog

# Generate AI-powered high-level release notes
ai-commit release-notes
```

### Git Hook Integration

Install a `prepare-commit-msg` hook to trigger the generator automatically when you run `git commit`.

```bash
ai-commit install-hook
```

## 🧠 Advanced Context

### Project Outline

To give the AI a deeper understanding of your architecture, create a file at:
`.local/projectOutlineGitCommit.md`

Describe your project's modules, tech stack, and specific naming conventions here.

### Commit Memory

The tool stores a history of your accepted commits in `.local/commit-memory.json` to ensure style consistency across your team.

## 🛡 Privacy

- **Ollama**: Your code never leaves your machine.
- **Google AI**: Diffs are sent to Google APIs only if explicitly configured. No telemetry or usage data is collected by this tool.

## 📄 License

MIT
