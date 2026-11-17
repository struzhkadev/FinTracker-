# Сборка релизного APK.
#
# Зачем скрипт: на этой машине clang из NDK не может писать объектные файлы
# в node_modules (Permission denied), а все нативные модули собирают их там
# (android/.cxx и android/build). Поэтому на время сборки эти каталоги
# подменяются junction-ссылками на native-build/ внутри проекта, а после
# сборки возвращаются обратно.
#
# ВАЖНО: пока junction'ы активны, Metro падает при старте (file watcher видит
# подмену каталога). Скрипт останавливает Metro на время сборки.
#
# Использование: powershell -ExecutionPolicy Bypass -File scripts\build-android.ps1
# Результат:     dist\FinTracker-<версия>.apk

param(
  [string]$Version = "",
  [string]$Architectures = ""
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not $Version) {
  $appJson = Get-Content "app.json" -Raw | ConvertFrom-Json
  $Version = $appJson.expo.version
}

function Get-ModulesWithAndroidBuild {
  $found = @()
  Get-ChildItem "node_modules" -Directory | ForEach-Object {
    $modules = if ($_.Name.StartsWith("@")) {
      Get-ChildItem $_.FullName -Directory -ErrorAction SilentlyContinue
    } else { @($_) }

    foreach ($module in $modules) {
      $android = Join-Path $module.FullName "android"
      if (-not (Test-Path $android)) { continue }
      $hasNative = Test-Path (Join-Path $android "CMakeLists.txt")

      foreach ($sub in @("build", ".cxx")) {
        $path = Join-Path $android $sub
        $isJunction = (Test-Path $path) -and (Get-Item $path -Force).LinkType -eq "Junction"
        if ($hasNative -or $isJunction) {
          $found += [pscustomobject]@{
            Module = $module.FullName
            Path   = $path
            Name   = $sub
          }
        }
      }
    }
  }
  return $found
}

function Enable-RedirectedBuildDirs {
  foreach ($entry in Get-ModulesWithAndroidBuild) {
    $safe = ($entry.Module.Replace("$root\node_modules\", "") -replace "[\\/]", "-") -replace "@", ""
    $target = Join-Path $root (Join-Path "native-build" (Join-Path $safe $entry.Name))
    New-Item -ItemType Directory -Force $target | Out-Null

    if (Test-Path $entry.Path) {
      $item = Get-Item $entry.Path -Force
      if ($item.LinkType -eq "Junction") {
        $item.Delete()
      } else {
        $hasFiles = (Get-ChildItem $entry.Path -Force -ErrorAction SilentlyContinue | Measure-Object).Count -gt 0
        if ($hasFiles) {
          robocopy $entry.Path $target /E /NFL /NDL /NJH /NJS /NP /MOVE | Out-Null
        }
        if (Test-Path $entry.Path) {
          Remove-Item $entry.Path -Recurse -Force -ErrorAction SilentlyContinue
        }
      }
    }

    New-Item -ItemType Junction -Path $entry.Path -Target $target | Out-Null
  }
}

function Disable-RedirectedBuildDirs {
  foreach ($entry in Get-ModulesWithAndroidBuild) {
    if (-not (Test-Path $entry.Path)) { continue }
    $item = Get-Item $entry.Path -Force
    if ($item.LinkType -ne "Junction") { continue }
    $item.Delete()
    New-Item -ItemType Directory -Force $entry.Path | Out-Null
  }
}

$metroWasRunning = $false
$metroPids = Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique

if ($metroPids) {
  $metroWasRunning = $true
  Write-Host "Останавливаю Metro (порт 8081) на время сборки..."
  foreach ($processId in $metroPids) {
    Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
  }
  Start-Sleep -Seconds 2
}

try {
  Write-Host "Готовлю каталоги сборки нативных модулей..."
  Enable-RedirectedBuildDirs

  $gradleArgs = @("assembleRelease", "--no-daemon", "--console=plain")
  if ($Architectures) {
    $gradleArgs += "-PreactNativeArchitectures=$Architectures"
  }

  Push-Location "android"
  try {
    & ".\gradlew.bat" @gradleArgs
    if ($LASTEXITCODE -ne 0) {
      throw "Gradle завершился с кодом $LASTEXITCODE"
    }
  } finally {
    Pop-Location
  }

  New-Item -ItemType Directory -Force "dist" | Out-Null
  $output = "dist\FinTracker-$Version.apk"
  Copy-Item "android\app\build\outputs\apk\release\app-release.apk" $output -Force
  Write-Host "Готово: $output"
} finally {
  Write-Host "Возвращаю каталоги на место..."
  Disable-RedirectedBuildDirs
  if ($metroWasRunning) {
    Write-Host "Metro был остановлен — запусти заново: npx expo start"
  }
}
