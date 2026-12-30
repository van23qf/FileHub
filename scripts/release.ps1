#requires -Version 7.0
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true, Position = 0)]
    [string]$Version,

    [string]$Remote = "origin",

    [switch]$MoveTag
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot

function Invoke-Git {
    & git -C $repoRoot @args
    if ($LASTEXITCODE -ne 0) {
        throw "Git 命令执行失败：git $($args -join ' ')"
    }
}

function Read-Utf8Text {
    param([Parameter(Mandatory = $true)][string]$Path)
    return [System.IO.File]::ReadAllText($Path, [System.Text.UTF8Encoding]::new($false))
}

function Write-Utf8Text {
    param(
        [Parameter(Mandatory = $true)][string]$Path,
        [Parameter(Mandatory = $true)][string]$Text
    )
    [System.IO.File]::WriteAllText($Path, $Text, [System.Text.UTF8Encoding]::new($false))
}

function Get-CargoPackage {
    param([Parameter(Mandatory = $true)][string]$Path)

    $name = $null
    $packageVersion = $null
    $inPackage = $false

    foreach ($line in [System.IO.File]::ReadAllLines($Path)) {
        $trimmed = $line.Trim()
        if ($trimmed -eq "[package]") {
            $inPackage = $true
            continue
        }
        if ($inPackage -and $trimmed.StartsWith("[")) {
            break
        }
        if (-not $inPackage) {
            continue
        }
        if ($line -match '^\s*name\s*=\s*"([^"]+)"') {
            $name = $Matches[1]
        }
        elseif ($line -match '^\s*version\s*=\s*"([^"]+)"') {
            $packageVersion = $Matches[1]
        }
    }

    if (-not $name -or -not $packageVersion) {
        throw "无法解析 $Path 中的 [package] 信息。"
    }

    return [pscustomobject]@{
        Name    = $name
        Version = $packageVersion
    }
}

function Resolve-Cargo {
    $command = Get-Command cargo -ErrorAction SilentlyContinue
    if ($command) {
        return $command.Source
    }

    $candidates = @(
        (Join-Path $HOME ".cargo/bin/cargo.exe"),
        (Join-Path $HOME ".cargo/bin/cargo")
    )
    foreach ($candidate in $candidates) {
        if (Test-Path -LiteralPath $candidate) {
            return $candidate
        }
    }

    return $null
}

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    throw "未找到 Git，请先安装 Git 并加入 PATH。"
}

$normalizedVersion = $Version.Trim()
if ($normalizedVersion -match '^[vV]') {
    $normalizedVersion = $normalizedVersion.Substring(1)
}

$semverPattern = '^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$'
if ($normalizedVersion -notmatch $semverPattern) {
    throw "版本号格式无效：$Version。请使用语义化版本，例如 0.1.2。"
}

$Version = $normalizedVersion
$Tag = "v$Version"

if (-not (Invoke-Git rev-parse --is-inside-work-tree)) {
    throw "脚本必须位于 Git 仓库内。"
}

$workingTree = @(Invoke-Git status --porcelain)
if ($workingTree.Count -gt 0) {
    throw "工作区存在未提交的修改，请先提交或暂存后再执行发布。"
}

$branch = (Invoke-Git rev-parse --abbrev-ref HEAD).Trim()
if ($branch -notin @("master", "main")) {
    throw "请在 master 或 main 分支执行发布，当前分支为 $branch。"
}

Invoke-Git remote get-url $Remote | Out-Null

$remoteTagExists = @(Invoke-Git ls-remote --tags $Remote "refs/tags/$Tag").Count -gt 0
if ($remoteTagExists -and -not $MoveTag) {
    throw "远端已存在标签 $Tag。如确认需要覆盖，请添加 -MoveTag 参数。"
}

if ($MoveTag) {
    Write-Warning "将覆盖已有标签 $Tag（包括远端标签）。"
}

$localTagExists = @(Invoke-Git tag --list $Tag).Count -gt 0

$cargoTomlRelative = "src-tauri/Cargo.toml"
$tauriConfRelative = "src-tauri/tauri.conf.json"
$cargoLockRelative = "src-tauri/Cargo.lock"
$cargoTomlPath = Join-Path $repoRoot $cargoTomlRelative
$tauriConfPath = Join-Path $repoRoot $tauriConfRelative
$cargoLockPath = Join-Path $repoRoot $cargoLockRelative

foreach ($path in @($cargoTomlPath, $tauriConfPath, $cargoLockPath)) {
    if (-not (Test-Path -LiteralPath $path)) {
        throw "缺少版本文件：$path"
    }
}

$originalCargo = Read-Utf8Text $cargoTomlPath
$originalConfig = Read-Utf8Text $tauriConfPath
$originalLock = Read-Utf8Text $cargoLockPath

$cargoPackage = Get-CargoPackage $cargoTomlPath
$configObject = $originalConfig | ConvertFrom-Json
if (-not $configObject.PSObject.Properties["version"]) {
    throw "$tauriConfRelative 中缺少 version 字段。"
}
$currentConfigVersion = [string]$configObject.version

$lockPattern = '(?m)^(\[\[package\]\]\r?\nname = "' + [regex]::Escape($cargoPackage.Name) + '"\r?\nversion = ")([^"]+)(")'
$lockRegex = [regex]::new($lockPattern)
$lockMatch = $lockRegex.Match($originalLock)
if (-not $lockMatch.Success) {
    throw "无法在 $cargoLockRelative 中找到 $($cargoPackage.Name) 包版本。"
}
$currentLockVersion = $lockMatch.Groups[2].Value

if ($cargoPackage.Version -ne $currentConfigVersion -or $cargoPackage.Version -ne $currentLockVersion) {
    throw "当前版本号不一致：Cargo.toml=$($cargoPackage.Version)，tauri.conf.json=$currentConfigVersion，Cargo.lock=$currentLockVersion。"
}

$currentCore = [version][regex]::Match($cargoPackage.Version, '^\d+\.\d+\.\d+').Value
$targetCore = [version][regex]::Match($Version, '^\d+\.\d+\.\d+').Value
if ($targetCore -lt $currentCore) {
    throw "目标版本 $Version 不能低于当前版本 $($cargoPackage.Version)。"
}

Write-Host "准备发布 FileHub $Tag（分支：$branch，远端：$Remote）"

if ($Version -ne $cargoPackage.Version) {
    $cargoPattern = [regex]::new('(?ms)(^\[package\]\r?\n.*?^version\s*=\s*")([^"]+)(")')
    if (-not $cargoPattern.IsMatch($originalCargo)) {
        throw "无法定位 $cargoTomlRelative 中的版本字段。"
    }
    $updatedCargo = $cargoPattern.Replace(
        $originalCargo,
        { param($match) $match.Groups[1].Value + $Version + $match.Groups[3].Value },
        1
    )

    $configPattern = [regex]::new('("version"\s*:\s*")([^"]+)(")')
    if (-not $configPattern.IsMatch($originalConfig)) {
        throw "无法定位 $tauriConfRelative 中的版本字段。"
    }
    $updatedConfig = $configPattern.Replace(
        $originalConfig,
        { param($match) $match.Groups[1].Value + $Version + $match.Groups[3].Value },
        1
    )

    $updatedLock = $lockRegex.Replace(
        $originalLock,
        { param($match) $match.Groups[1].Value + $Version + $match.Groups[3].Value },
        1
    )

    try {
        Write-Utf8Text $cargoTomlPath $updatedCargo
        Write-Utf8Text $tauriConfPath $updatedConfig
        Write-Utf8Text $cargoLockPath $updatedLock

        $updatedPackage = Get-CargoPackage $cargoTomlPath
        $updatedConfigObject = (Read-Utf8Text $tauriConfPath) | ConvertFrom-Json
        $updatedLockText = Read-Utf8Text $cargoLockPath
        $updatedLockMatch = $lockRegex.Match($updatedLockText)

        if (
            $updatedPackage.Version -ne $Version -or
            [string]$updatedConfigObject.version -ne $Version -or
            -not $updatedLockMatch.Success -or
            $updatedLockMatch.Groups[2].Value -ne $Version
        ) {
            throw "版本文件更新后校验失败。"
        }

        $cargoPath = Resolve-Cargo
        if ($cargoPath) {
            & $cargoPath metadata --locked --no-deps --format-version 1 --manifest-path $cargoTomlPath | Out-Null
            if ($LASTEXITCODE -ne 0) {
                throw "Cargo.lock 与 Cargo.toml 不一致。"
            }
        }
        else {
            Write-Warning "未找到 Cargo，已跳过 Cargo.lock 一致性校验。"
        }

        Invoke-Git diff --check
    }
    catch {
        Write-Utf8Text $cargoTomlPath $originalCargo
        Write-Utf8Text $tauriConfPath $originalConfig
        Write-Utf8Text $cargoLockPath $originalLock
        throw
    }

    Invoke-Git add -- $cargoTomlRelative $tauriConfRelative $cargoLockRelative
    Invoke-Git commit -m "chore(release): $Tag"
    Write-Host "已更新版本并提交：chore(release): $Tag"
}
else {
    Write-Host "版本文件已是 $Version，跳过版本修改与提交。"
}

Write-Host "推送分支 $branch..."
Invoke-Git push $Remote $branch

if ($localTagExists) {
    Invoke-Git tag -d $Tag | Out-Null
    Write-Host "已删除本地旧标签 $Tag"
}

if ($remoteTagExists -and $MoveTag) {
    Invoke-Git push $Remote ":refs/tags/$Tag"
    Write-Host "已删除远端旧标签 $Tag"
}

Invoke-Git tag $Tag
Write-Host "推送标签 $Tag..."
Invoke-Git push $Remote "refs/tags/$Tag"

$commit = (Invoke-Git rev-parse --short HEAD).Trim()
Write-Host ""
Write-Host "发布已触发：FileHub $Tag（提交 $commit）" -ForegroundColor Green
Write-Host "GitHub Actions 将自动构建并发布安装包。"
