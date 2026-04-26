param(
    [switch] $RunTypecheck,
    [switch] $SkipGit,
    [switch] $SkipToolchainProbe
)

$ErrorActionPreference = 'Stop'

function Write-Step {
    param([string] $Message)
    Write-Host ""
    Write-Host "==> $Message"
}

function Invoke-Checked {
    param(
        [string] $Command,
        [string[]] $Arguments,
        [string] $WorkingDirectory = (Get-Location).Path
    )

    $previousLocation = (Get-Location).Path
    try {
        Set-Location -LiteralPath $WorkingDirectory
        & $Command @Arguments
        if ($LASTEXITCODE -ne 0) {
            throw "$Command $($Arguments -join ' ') failed with exit code $LASTEXITCODE"
        }
    } finally {
        Set-Location -LiteralPath $previousLocation
    }
}

function Test-CommandAvailable {
    param([string] $Command)

    $found = Get-Command $Command -ErrorAction SilentlyContinue
    if ($null -eq $found) {
        Write-Host "[missing] $Command"
        return $false
    }

    Write-Host "[ok] $Command -> $($found.Source)"
    return $true
}

$repoRoot = Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')
Set-Location -LiteralPath $repoRoot

Write-Host "Image Card static preflight"
Write-Host "Repo: $repoRoot"
Write-Host "Docker and real third-party integrations are intentionally not started."

if (-not $SkipGit) {
    Write-Step "Git whitespace check"
    Invoke-Checked -Command 'git' -Arguments @('diff', '--check', '--', '.', ':!.omx')

    Write-Step "Conflict marker scan"
    $changedFiles = & git diff --name-only -- . ':!.omx'
    if ($LASTEXITCODE -ne 0) {
        throw 'git diff --name-only failed'
    }

    $conflicts = @()
    foreach ($file in $changedFiles) {
        if (Test-Path -LiteralPath $file -PathType Leaf) {
            $matches = Select-String -LiteralPath $file -Pattern '^(<<<<<<<|=======|>>>>>>>)' -ErrorAction SilentlyContinue
            if ($matches) {
                $conflicts += $matches
            }
        }
    }

    if ($conflicts.Count -gt 0) {
        $conflicts | ForEach-Object { Write-Host "$($_.Path):$($_.LineNumber): $($_.Line)" }
        throw "Conflict markers found: $($conflicts.Count)"
    }

    Write-Host "[ok] no conflict markers in changed non-.omx files"
}

if (-not $SkipToolchainProbe) {
    Write-Step "Toolchain availability"
    [void] (Test-CommandAvailable 'php')
    [void] (Test-CommandAvailable 'composer')
    [void] (Test-CommandAvailable 'node')
    [void] (Test-CommandAvailable 'npm')
}

if ($RunTypecheck) {
    Write-Step "Admin typecheck"
    if (Test-Path -LiteralPath 'admin\node_modules' -PathType Container) {
        Invoke-Checked -Command 'npm' -Arguments @('run', 'typecheck') -WorkingDirectory (Join-Path $repoRoot 'admin')
    } else {
        Write-Host "[skip] admin/node_modules is missing"
    }

    Write-Step "Miniapp typecheck"
    if (Test-Path -LiteralPath 'miniapp\node_modules' -PathType Container) {
        Invoke-Checked -Command 'npm' -Arguments @('run', 'typecheck') -WorkingDirectory (Join-Path $repoRoot 'miniapp')
    } else {
        Write-Host "[skip] miniapp/node_modules is missing"
    }
}

Write-Step "Preflight completed"
