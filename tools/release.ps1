<#
.SYNOPSIS
    Builds the release archives of the MagSec Galaxy Theme plugin, tags the
    version and publishes a GitHub release.

.DESCRIPTION
    1. Checks the version: it must be the one in setup.php and have an entry
       in plugin.xml.
    2. Builds dist\glpi-magsec-<version>.tar.bz2 and .zip from the committed
       files. The .tar.bz2 holds a single "magsec" folder: GLPI's marketplace
       unpacks it into its own folder and looks for magsec\setup.php. The
       .zip has the files at its root. Files marked export-ignore in
       .gitattributes (docs, tools, plugin.xml) are left out of both.
    3. Unless -BuildOnly is given: creates the tag <version>, pushes it, and
       creates the GitHub release with both archives attached.

    Needs Git for Windows. Publishing also needs the GitHub CLI (gh), logged
    in with "gh auth login". The .tar.bz2 is made with the tar.exe built into
    Windows 10 and 11, or with 7-Zip if that fails.

.PARAMETER Version
    Version to release, for example 1.0.0.

.PARAMETER BuildOnly
    Only build the archives into dist\. No tag, no push, no release.

.PARAMETER Draft
    Create the GitHub release as a draft, to check it before publishing.

.PARAMETER Notes
    Release notes. Without it, GitHub writes notes from the commits.

.EXAMPLE
    .\tools\release.ps1 -Version 1.0.0 -BuildOnly

.EXAMPLE
    .\tools\release.ps1 -Version 1.0.0

.EXAMPLE
    .\tools\release.ps1 -Version 1.1.0 -Draft -Notes "Adds a comet tail colour setting."
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$Version,

    [switch]$BuildOnly,

    [switch]$Draft,

    [string]$Notes = ''
)

# Native programs (git, gh, tar) are checked through their exit codes.
# 'Stop' would make Windows PowerShell 5.1 abort on any stderr output, such
# as git's progress messages.
$ErrorActionPreference = 'Continue'

$PluginKey = 'magsec'
$PluginName = 'MagSec Galaxy Theme'

function Write-Step([string]$Text) {
    Write-Host ''
    Write-Host "==> $Text" -ForegroundColor Magenta
}

function Fail([string]$Text) {
    Write-Host ''
    Write-Host "ERROR: $Text" -ForegroundColor Red
    exit 1
}

# Runs a program and stops the script if it fails. Uses $args so options
# such as -o reach the program instead of being read by PowerShell.
function Invoke-Tool {
    $program = $args[0]
    $arguments = @()
    if ($args.Count -gt 1) { $arguments = $args[1..($args.Count - 1)] }
    & $program @arguments
    if ($LASTEXITCODE -ne 0) {
        Fail "'$program $($arguments -join ' ')' failed (exit code $LASTEXITCODE)."
    }
}

function Test-Tool([string]$Program) {
    return [bool](Get-Command $Program -ErrorAction SilentlyContinue)
}

# --------------------------------------------------------------------------
# Checks
# --------------------------------------------------------------------------
if ($Version -notmatch '^\d+\.\d+\.\d+$') {
    Fail "Version must look like 1.2.3 (got '$Version')."
}

if (-not (Test-Tool 'git')) {
    Fail 'Git is not installed or not in PATH. Install Git for Windows: https://git-scm.com/download/win'
}

$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

Write-Step "Checking version $Version"

$setup = Get-Content -Raw -ErrorAction Stop -Path (Join-Path $RepoRoot 'setup.php')
$match = [regex]::Match($setup, "define\('PLUGIN_MAGSEC_VERSION',\s*'([^']+)'\)")
if (-not $match.Success) {
    Fail 'Could not find PLUGIN_MAGSEC_VERSION in setup.php.'
}
if ($match.Groups[1].Value -ne $Version) {
    Fail "setup.php says version $($match.Groups[1].Value), not $Version. Update PLUGIN_MAGSEC_VERSION, commit, and run again."
}

$xml = Get-Content -Raw -ErrorAction Stop -Path (Join-Path $RepoRoot 'plugin.xml')
if ($xml -notmatch "<num>$([regex]::Escape($Version))</num>") {
    Fail "plugin.xml has no <version> entry for $Version. Add one (num, compatibility, download_url), commit, and run again."
}
$expectedUrl = "/releases/download/$Version/glpi-$PluginKey-$Version.tar.bz2"
if ($xml -notmatch [regex]::Escape($expectedUrl)) {
    Fail "plugin.xml has no download_url ending in $expectedUrl."
}
Write-Host "setup.php and plugin.xml both say $Version."

if (-not $BuildOnly) {
    if (-not (Test-Tool 'gh')) {
        Fail 'The GitHub CLI (gh) is needed to publish. Install it from https://cli.github.com, run "gh auth login", or use -BuildOnly.'
    }
    & gh auth status *> $null
    if ($LASTEXITCODE -ne 0) {
        Fail 'The GitHub CLI is not logged in. Run "gh auth login" first.'
    }

    $dirty = & git status --porcelain
    if ($dirty) {
        Fail "There are uncommitted changes. Commit or stash them first:`n$($dirty -join "`n")"
    }

    $branch = (& git rev-parse --abbrev-ref HEAD).Trim()
    if ($branch -ne 'main') {
        Write-Host "Warning: you are on branch '$branch', not 'main'." -ForegroundColor Yellow
        $answer = Read-Host 'Release from this branch anyway? (y/N)'
        if ($answer -notmatch '^[yY]') {
            Fail 'Stopped. Switch to main with "git switch main" and run again.'
        }
    }

    Invoke-Tool git fetch --tags origin
    & git rev-parse -q --verify "refs/tags/$Version" *> $null
    if ($LASTEXITCODE -eq 0) {
        Fail "Tag $Version already exists. Bump the version, or delete the tag if it was a mistake."
    }

    # The tag must point at commits GitHub already has.
    $ahead = (& git rev-list --count "origin/$branch..HEAD" 2>$null)
    if ($LASTEXITCODE -ne 0) {
        Fail "Branch '$branch' is not on GitHub yet. Push it first: git push -u origin $branch"
    }
    if ([int]$ahead -gt 0) {
        Fail "You have $ahead commit(s) not pushed yet. Push them first: git push"
    }
}

# --------------------------------------------------------------------------
# Archives
# --------------------------------------------------------------------------
Write-Step 'Building the archives'

$dist = Join-Path $RepoRoot 'dist'
New-Item -ItemType Directory -Force -ErrorAction Stop -Path $dist | Out-Null

$base = "glpi-$PluginKey-$Version"
$zip = Join-Path $dist "$base.zip"
$tar = Join-Path $dist "$base.tar"
$bz2 = Join-Path $dist "$base.tar.bz2"
foreach ($file in @($zip, $tar, $bz2)) {
    if (Test-Path $file) { Remove-Item -Force $file }
}

# .zip: files at the root of the archive.
Invoke-Tool git archive --format=zip -o $zip HEAD
# .tar.bz2: everything in a "magsec" folder, which the marketplace needs.
Invoke-Tool git archive --format=tar "--prefix=$PluginKey/" -o $tar HEAD

# bzip2 the tar. Windows' own tar.exe (bsdtar) can copy one archive into
# another with "@file"; Git's GNU tar cannot, so prefer the Windows one.
$made = $false
$tarCandidates = @()
if ($env:SystemRoot) { $tarCandidates += (Join-Path $env:SystemRoot 'System32\tar.exe') }
$tarCandidates += 'bsdtar'
$tarCandidates += 'tar'
foreach ($candidate in $tarCandidates) {
    if (-not ((Test-Path $candidate) -or (Test-Tool $candidate))) { continue }
    Push-Location $dist
    try {
        & $candidate -cjf "$base.tar.bz2" "@$base.tar" 2>$null
        $ok = ($LASTEXITCODE -eq 0) -and (Test-Path $bz2) -and ((Get-Item $bz2).Length -gt 0)
    } catch {
        $ok = $false
    } finally {
        Pop-Location
    }
    if ($ok) {
        $made = $true
        Write-Host "Compressed with $candidate."
        break
    }
    if (Test-Path $bz2) { Remove-Item -Force $bz2 }
}

if (-not $made) {
    $sevenZip = @('7z', 'C:\Program Files\7-Zip\7z.exe', 'C:\Program Files (x86)\7-Zip\7z.exe') |
        Where-Object { (Test-Tool $_) -or (Test-Path $_) } | Select-Object -First 1
    if (-not $sevenZip) {
        Fail 'Could not make the .tar.bz2: Windows tar.exe failed and 7-Zip is not installed. Install 7-Zip (https://www.7-zip.org) and run again.'
    }
    Invoke-Tool $sevenZip a -tbzip2 -bso0 $bz2 $tar
    Write-Host "Compressed with $sevenZip."
}
Remove-Item -Force $tar

foreach ($file in @($bz2, $zip)) {
    $item = Get-Item $file
    $hash = (Get-FileHash -Algorithm SHA256 $file).Hash.ToLower()
    Write-Host ("{0}  {1,8:N0} bytes  sha256 {2}" -f $item.Name, $item.Length, $hash)
}

if ($BuildOnly) {
    Write-Step 'Done'
    Write-Host "Archives are in $dist"
    exit 0
}

# --------------------------------------------------------------------------
# Tag and release
# --------------------------------------------------------------------------
Write-Step "Tagging $Version"
Invoke-Tool git tag -a $Version -m "$PluginName $Version"
Invoke-Tool git push origin $Version

Write-Step 'Creating the GitHub release'
$releaseArgs = @('release', 'create', $Version, $bz2, $zip, '--title', "$PluginName $Version", '--verify-tag')
if ($Notes) {
    $releaseArgs += @('--notes', $Notes)
} else {
    $releaseArgs += '--generate-notes'
}
if ($Draft) {
    $releaseArgs += '--draft'
}
& gh @releaseArgs
if ($LASTEXITCODE -ne 0) {
    Write-Host ''
    Write-Host "The tag $Version is on GitHub but the release was not created." -ForegroundColor Yellow
    Write-Host 'Fix the problem above, then create it with:' -ForegroundColor Yellow
    Write-Host "  gh release create $Version `"$bz2`" `"$zip`" --title `"$PluginName $Version`" --generate-notes"
    exit 1
}

Write-Step 'Done'
Write-Host "Release $Version is published with both archives."
Write-Host 'The marketplace reads plugin.xml from the main branch, so the new version shows up there on its next refresh.'
