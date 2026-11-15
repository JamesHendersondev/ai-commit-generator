<#
.SYNOPSIS
    aic / Invoke-AiCommit - PowerShell Automation for ai-commit v4

.DESCRIPTION
    Automates Conventional Commit generation, PR summaries, changelogs, and release notes
    using local Ollama or Google Gemini with clipboard piping.

.EXAMPLE
    aic
    aic -m "fix token refresh on session timeout"
    aic -All
    aic -Provider ollama -Model llama3
    aic summary -Target main -Clip
    aic doctor
#>
function Invoke-AiCommit {
    [CmdletBinding()]
    param(
        [Parameter(Position = 0)]
        [ValidateSet("generate", "summary", "changelog", "release-notes", "doctor", "hook", "help")]
        [string]$Action = "generate",

        [Parameter(Position = 1)]
        [Alias("m")]
        [string]$Message,

        [Alias("a")]
        [switch]$All,

        [Alias("p")]
        [ValidateSet("google", "ollama")]
        [string]$Provider,

        [string]$Model,

        [Alias("t")]
        [string]$Target = "main",

        [Alias("c")]
        [switch]$Clip,

        [switch]$DryRun,

        [switch]$Json,

        [switch]$Help
    )

    if ($Help -or $Action -eq "help") {
        Get-Help Invoke-AiCommit -Detailed
        return
    }

    $ProjectDir = if ($env:AICOMMIT_DIR) { $env:AICOMMIT_DIR } else { "$HOME/dev/ai-commit-generator" }
    $Entrypoint = if ($env:AICOMMIT_ENTRY) { $env:AICOMMIT_ENTRY } else { "$ProjectDir/dist/cli.mjs" }

    if (-not (Test-Path $Entrypoint)) {
        if (Test-Path $ProjectDir) {
            Write-Host "[*] ai-commit binary missing. Building project..." -ForegroundColor Cyan
            Push-Location $ProjectDir
            try {
                if (-not (Test-Path "node_modules")) { pnpm install }
                pnpm build
            } finally {
                Pop-Location
            }
            if (-not (Test-Path $Entrypoint)) {
                Write-Error "Build finished, but entrypoint file missing at: $Entrypoint"
                return
            }
        } else {
            Write-Error "Project directory not found at: $ProjectDir"
            return
        }
    }

    $NodeArgs = @($Entrypoint, $Action)

    if ($All) { $NodeArgs += "--all" }
    if ($Message) { $NodeArgs += @("-m", $Message) }
    if ($Provider) { $NodeArgs += @("-p", $Provider) }
    if ($Model) { $NodeArgs += @("--model", $Model) }
    if ($DryRun) { $NodeArgs += "--dry-run" }
    if ($Json) { $NodeArgs += "--json" }

    if ($Action -eq "summary") {
        $NodeArgs += @("-t", $Target)
    }

    if ($Clip) {
        $Output = & node $NodeArgs
        $Output | Out-Host
        $CleanText = ($Output -join "`n") -replace "\x1B\[[0-9;]*[a-zA-Z]", ""
        if ($CleanText) {
            $CleanText | Set-Clipboard
            Write-Host "`n[Output copied to clipboard]" -ForegroundColor DarkGray
        }
    } else {
        & node $NodeArgs
    }
}

Set-Alias -Name aic -Value Invoke-AiCommit
