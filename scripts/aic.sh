# filepath: scripts/aic.sh
# ==============================================================================
# aic - Debian/Linux Bash Function for ai-commit v4
# ==============================================================================
aic() {
    if [ "$1" = "-h" ] || [ "$1" = "--help" ]; then
        echo -e "\033[36mUsage: aic [action] [options]\033[0m"
        echo ""
        echo "Actions:"
        echo "  generate (default)   Generate Conventional Commit for staged changes"
        echo "  summary              Generate Pull Request summary comparing branches"
        echo "  changelog            Generate range-bounded CHANGELOG.md"
        echo "  release-notes        Generate customer-facing release notes"
        echo "  doctor               Audit Git repository, API keys, and Ollama status"
        echo "  hook install         Install non-recursive prepare-commit-msg Git hook"
        echo ""
        echo "Options:"
        echo "  -m, --message <msg>   Extra instruction hint for the AI model"
        echo "  -a, --all             Auto-stage all tracked and untracked changes before generating"
        echo "  -p, --provider <p>    AI Provider: 'ollama' (default, 100% private) or 'google'"
        echo "  --model <name>        Explicit model override (e.g. llama3, gemini-2.0-flash)"
        echo "  -t, --target <branch> Target branch for summary (default: main)"
        echo "  -c, --clip            Pipe output into system clipboard (wl-copy, xclip, or pbcopy)"
        echo "  --dry-run             Preview generated commit without committing"
        echo "  --json                Output raw JSON only"
        return 0
    fi

    # Project path resolution (overridable via environment)
    local project_dir="${AICOMMIT_DIR:-$HOME/dev/ai-commit-generator}"
    local entrypoint="${AICOMMIT_ENTRY:-$project_dir/dist/cli.mjs}"

    if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
        echo -e "\033[33mNot a git repository.\033[0m"
        return 1
    fi

    # Auto-compile check
    if [ ! -f "$entrypoint" ]; then
        if [ -d "$project_dir" ]; then
            echo -e "\033[36m[*] ai-commit binary missing. Building project...\033[0m"
            (
                cd "$project_dir" || return 1
                [ ! -d "node_modules" ] && pnpm install
                pnpm build
            ) || {
                echo -e "\033[31m[!] Build failed.\033[0m"
                return 1
            }
        else
            echo -e "\033[31m[!] Project directory not found at: '$project_dir'\033[0m"
            return 1
        fi
    fi

    _aic_clipboard() {
        if command -v wl-copy >/dev/null 2>&1; then
            wl-copy
        elif command -v xclip >/dev/null 2>&1; then
            xclip -selection clipboard
        elif command -v pbcopy >/dev/null 2>&1; then
            pbcopy
        else
            cat >/dev/null
        fi
    }

    local action="generate" message="" target_branch="main" provider="" model=""
    local stage_all=0 clip=0 dry_run=0 json=0

    while [ $# -gt 0 ]; do
        case "$1" in
        generate | summary | changelog | release-notes | doctor | hook)
            action="$1"
            shift
            ;;
        -m | --message)
            message="$2"
            shift 2
            ;;
        -a | --all)
            stage_all=1
            shift
            ;;
        -p | --provider)
            provider="$2"
            shift 2
            ;;
        --model)
            model="$2"
            shift 2
            ;;
        -t | --target)
            target_branch="$2"
            shift 2
            ;;
        -c | --clip)
            clip=1
            shift
            ;;
        --dry-run)
            dry_run=1
            shift
            ;;
        --json)
            json=1
            shift
            ;;
        *)
            if [ -z "$message" ] && [ "$action" = "generate" ]; then
                message="$1"
            fi
            shift
            ;;
        esac
    done

    local -a args=("$entrypoint" "$action")
    [ "$stage_all" -eq 1 ] && args+=("--all")
    [ -n "$message" ] && args+=("-m" "$message")
    [ -n "$provider" ] && args+=("-p" "$provider")
    [ -n "$model" ] && args+=("--model" "$model")
    [ "$dry_run" -eq 1 ] && args+=("--dry-run")
    [ "$json" -eq 1 ] && args+=("--json")

    if [ "$action" = "summary" ]; then
        args+=("-t" "$target_branch")
    fi

    if [ "$clip" -eq 1 ]; then
        local captured clean
        captured=$(node "${args[@]}" | tee /dev/tty)
        clean=$(printf "%s" "$captured" | sed -E 's/\x1B\[[0-9;]*[a-zA-Z]//g')
        if [ -n "$clean" ]; then
            printf "%s" "$clean" | _aic_clipboard
            echo -e "\n\033[90m[Output copied to clipboard]\033[0m"
        fi
    else
        node "${args[@]}"
    fi
}
