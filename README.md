# AI Commit Message Generator

An intelligent git commit message generator that follows Conventional Commits specification using AI.

## ⚠️ Security Warning

**IMPORTANT: Using cloud-based AI services shares your code with external LLM providers.**

- Your code diffs and changes are sent to third-party AI services
- This may violate company policies or expose sensitive information
- **For sensitive projects, we strongly recommend using local LLM models**

### Recommended: Use Ollama for Local AI

[Ollama](https://ollama.ai) allows you to run AI models locally on your machine:

```bash
# Install Ollama
curl -fsSL https://ollama.ai/install.sh | sh

# Pull a model
ollama pull llama3.2

# Configure this tool to use Ollama
# Set AI_PROVIDER=ollama in your .env file
```

## Features

- ✅ Generates conventional commit messages following industry standards
- 🔄 Support for multiple AI providers (Google Gemini, Ollama)
- 🎯 Commitlint compliant messages
- 📊 Analyzes all git change types (new, modified, deleted, renamed, etc.)
- 🔒 Privacy-focused with local AI support
- ⚡ TypeScript-based with full type safety
- 🎨 Beautiful CLI interface with colors

## Prerequisites

- Node.js 18+
- pnpm (or npm/yarn)
- Git repository initialized
- AI provider (Google API key OR Ollama installed)

## Installation

### 1. Clone and Setup

```bash
# Clone the repository
git clone <your-repo-url>
cd ai-commit-generator

# Install dependencies
pnpm install

# Build the project
pnpm build
```

### 2. Configure Environment

Create a `.env` file in the project root:

```bash
# Copy example environment file
cp .env.example .env
```

Edit `.env` with your configuration:

**Option A: Using Google Gemini (Cloud)**

```env
AI_PROVIDER=google
GOOGLE_API_KEY=your_api_key_here
GOOGLE_MODEL=gemini-2.0-flash-exp
```

**Option B: Using Ollama (Local - Recommended)**

```env
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2
```

### 3. Link Globally (Optional)

```bash
pnpm link --global
```

Or use directly:

```bash
node dist/index.js -l /path/to/your/repo
```

## Usage

### Basic Usage

Navigate to your git repository and run:

```bash
ai-commit
```

Or specify a directory:

```bash
ai-commit -l /path/to/your/repo
ai-commit --location /path/to/your/repo
```

### With Custom Message Context

Provide additional context for the AI:

```bash
ai-commit -m "fixing authentication bug"
ai-commit --message "adding new user dashboard feature"
```

### Command Options

| Option       | Alias | Description                 | Example                |
| ------------ | ----- | --------------------------- | ---------------------- |
| `--location` | `-l`  | Specify git repository path | `-l /path/to/repo`     |
| `--message`  | `-m`  | Provide context message     | `-m "fix login issue"` |

## How It Works

1. **Analyzes Changes**: Scans staged and unstaged git changes
2. **Categorizes Files**: Identifies new, modified, deleted, renamed files
3. **Generates Diff**: Extracts detailed diff information
4. **AI Processing**: Sends context to configured AI provider
5. **Creates Message**: Generates conventional commit message
6. **User Confirmation**: Shows preview and asks for confirmation
7. **Commits**: Executes git commit with generated message

## Conventional Commits Format

Generated messages follow this structure:

```
type(scope): subject

body

footer
```

### Commit Types

- `feat`: New feature (minor version)
- `fix`: Bug fix (patch version)
- `docs`: Documentation changes
- `style`: Code style changes (formatting)
- `refactor`: Code refactoring
- `perf`: Performance improvements
- `test`: Test additions or fixes
- `build`: Build system changes
- `ci`: CI configuration changes
- `chore`: Other maintenance tasks

### Example Output

```
feat(auth): add JWT token refresh mechanism

Implement automatic token refresh for improved user experience.
Tokens now refresh 5 minutes before expiration, preventing
unexpected logouts during active sessions.

Refs: #234
```

## Configuration

### AI Provider Configuration

Edit `src/config/ai-provider.config.ts` to add or modify AI providers:

```typescript
export const AI_PROVIDER_CONFIG = {
  google: {
    defaultModel: 'gemini-2.0-flash-exp',
    supportedModels: ['gemini-2.0-flash-exp', 'gemini-1.5-pro'],
  },
  ollama: {
    defaultModel: 'llama3.2',
    supportedModels: ['llama3.2', 'mistral', 'codellama'],
  },
};
```

### Custom AI Provider

To add a new AI provider:

1. Create a new service in `src/services/ai/`
2. Extend `BaseAIService`
3. Implement `generateCommitMessage()` method
4. Update `AIServiceFactory` in `src/services/ai/ai-factory.service.ts`
5. Add configuration in `src/config/app.config.ts`

## Development

```bash
# Development mode with hot reload
pnpm dev

# Type checking
pnpm type-check

# Build for production
pnpm build

# Run built version
pnpm start
```

## Project Structure

```
src/
├── config/              # Configuration files
│   ├── ai-provider.config.ts
│   └── app.config.ts
├── services/            # Core business logic
│   ├── ai/             # AI service implementations
│   ├── git/            # Git operations
│   └── prompt/         # Prompt building
├── types/              # TypeScript type definitions
├── utils/              # Utility functions
├── prompts/            # AI prompt templates
└── index.ts            # Main entry point
```

## Troubleshooting

### "GOOGLE_API_KEY is required"

- Ensure `.env` file exists with valid API key
- Check `AI_PROVIDER` is set to `google`

### "OLLAMA_BASE_URL is required"

- Ensure Ollama is installed and running
- Check `AI_PROVIDER` is set to `ollama`
- Verify Ollama is accessible at configured URL

### "Not a git repository"

- Run `git init` in your project directory
- Ensure you're in the correct directory

### "No changes detected"

- Stage your changes with `git add .`
- Or let the tool auto-stage (it runs `git add .` automatically)

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Commit with conventional messages
4. Submit a pull request

## License

MIT License - See LICENSE file for details

## Privacy & Security

This tool sends git diff information to AI providers. Consider:

- Using Ollama for local processing of sensitive code
- Reviewing generated messages before committing
- Adding sensitive files to `.gitignore`
- Understanding your AI provider's data retention policies

## Credits

Built with:

- TypeScript
- Google gemini AI
- Ollama
- Inquirer.js
- Colors.js

---

**Remember**: Your code is valuable. Protect it by using local AI models for sensitive projects.
