# Сборка релизного APK.
#
# Особенность этой машины: clang из NDK не может создавать файлы внутри
# node_modules ("Permission denied"), а нативные модули собираются именно там.
# Поэтому на время сборки каталог android каждого нативного модуля переносится
# в native-build/ внутри проекта, а на его место ставится junction-ссылка.
# После сборки каталоги возвращаются обратно — junction'ов не остаётся, иначе
# Metro падает на своём file watcher.
#
# Ссылка на весь android-каталог надёжнее, чем на отдельные build/.cxx:
# CMake порой пересоздаёт их и ломает ссылку (падало на gesture-handler и
# worklets).
#
# Использование: powershell -ExecutionPolicy Bypass -File scripts\build-android.ps1
#                добавить -Architectures arm64-v8a,armeabi-v7a для меньшего APK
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

function Get-NativeModules {
  $result = @()
  Get-ChildItem "node_modules" -Directory | ForEach-Object {
    $modules = if ($_.Name.StartsWith("@")) {
      Get-ChildItem $_.FullName -Directory -ErrorAction SilentlyContinue
    } else { @($_) }

    foreach ($module in $modules) {
      $android = Join-Path $module.FullName "android"
      if (-not (Test-Path $android)) { continue }
      $hasGradle = Test-Path (Join-Path $android "build.gradle")
      $isJunction = (Get-Item $android -Force).LinkType -eq "Junction"
      if ($hasGradle -or $isJunction) {
        $result += [pscustomobject]@{
          Name    = $module.Name
          Module  = $module.FullName
          Android = $android
        }
      }
    }
  }
  return $result
}

function Enable-RedirectedAndroid {
  foreach ($entry in Get-NativeModules) {
    $item = Get-Item $entry.Android -Force
    if ($item.LinkType -eq "Junction") { continue }

    $target = Join-Path $root (Join-Path "native-build" (Join-Path $entry.Name "android"))
    New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
    if (Test-Path $target) {
      Remove-Item $target -Recurse -Force -ErrorAction SilentlyContinue
    }

    # Переносим каталог целиком: junction на весь android надёжнее, чем на
    # отдельные build/.cxx — CMake порой пересоздаёт их и ломает ссылку.
    robocopy $entry.Android $target /E /NFL /NDL /NJH /NJS /NP /MOVE | Out-Null
    if ($LASTEXITCODE -ge 8) {
      throw "robocopy failed with exit code $LASTEXITCODE moving $($entry.Android)"
    }
    if (Test-Path $entry.Android) {
      Remove-Item $entry.Android -Recurse -Force -ErrorAction SilentlyContinue
    }
    New-Item -ItemType Junction -Path $entry.Android -Target $target | Out-Null
  }
}

function Disable-RedirectedAndroid {
  foreach ($entry in Get-NativeModules) {
    if (-not (Test-Path $entry.Android)) { continue }
    $item = Get-Item $entry.Android -Force
    if ($item.LinkType -ne "Junction") { continue }

    $target = @($item.Target)[0]
    $item.Delete()
    if (Test-Path $target) {
      Move-Item -Path $target -Destination $entry.Android -Force
    } else {
      New-Item -ItemType Directory -Force $entry.Android | Out-Null
    }
  }
}

$metroWasRunning = $false
$metroPids = Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique

if ($metroPids) {
  foreach ($processId in $metroPids) {
    $proc = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if ($proc -and $proc.ProcessName -eq "node") {
      if (-not $metroWasRunning) {
        $metroWasRunning = $true
        Write-Host "Останавливаю Metro (порт 8081) на время сборки..."
      }
      Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
    } else {
      Write-Warning "Порт 8081 занят не node-процессом $($proc.ProcessName) (PID $processId); пропускаю."
    }
  }
  if ($metroWasRunning) {
    Start-Sleep -Seconds 2
  }
}

try {
  Write-Host "Переношу android-каталоги нативных модулей в native-build/..."
  Enable-RedirectedAndroid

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
  Disable-RedirectedAndroid
  if ($metroWasRunning) {
    Write-Host "Metro был остановлен — запусти заново: npx expo start"
  }
}
