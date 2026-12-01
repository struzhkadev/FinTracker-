# Register the generated SHA-1 in Firebase Console (com.fintracker.app),
# otherwise release Google Sign-In fails with DEVELOPER_ERROR (10).

param(
  [string]$Alias = "fintracker",
  [string]$Password = "",
  [string]$StoreFile = "fintracker-release.jks",
  [string]$DistinguishedName = "CN=FinTracker, OU=Mobile, O=FinTracker, L=Minsk, ST=Minsk, C=BY",
  [switch]$Force
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$credentials = Join-Path $root "credentials"
New-Item -ItemType Directory -Force $credentials | Out-Null

$keystorePath = Join-Path $credentials $StoreFile
$propertiesPath = Join-Path $credentials "keystore.properties"

if ((Test-Path $keystorePath) -and -not $Force) {
  Write-Host "Keystore already exists: $keystorePath" -ForegroundColor Yellow
  Write-Host "Pass -Force or remove it manually to regenerate and update keystore.properties." -ForegroundColor Yellow
  exit 0
}

if (-not $Password) {
  $secure = Read-Host -Prompt "Enter keystore password" -AsSecureString
  $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try {
    $Password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
  } finally {
    [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  }
}

if (-not $Password -or $Password.Length -lt 6) {
  throw "Password must be at least 6 characters."
}

$keytool = "keytool"
if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME "bin\keytool.exe"))) {
  $keytool = Join-Path $env:JAVA_HOME "bin\keytool.exe"
}

$env:FT_KEYSTORE_PASS = $Password
try {
  if (Test-Path $keystorePath) {
    Remove-Item $keystorePath -Force
  }

  Write-Host "Generating keystore: $keystorePath"
  & $keytool -genkeypair -v `
    -storetype PKCS12 `
    -keystore $keystorePath `
    -alias $Alias `
    -keyalg RSA `
    -keysize 2048 `
    -validity 10000 `
    -storepass:env FT_KEYSTORE_PASS `
    -keypass:env FT_KEYSTORE_PASS `
    -dname $DistinguishedName

  if ($LASTEXITCODE -ne 0) { throw "keytool -genkeypair failed with exit code $LASTEXITCODE" }

  # Gradle file(...) resolves storeFile relative to android/app.
  $properties = @(
    "# Release signing config (read by plugins/with-release-signing.js).",
    "# storeFile is resolved relative to android/app by Gradle file(...).",
    "",
    "storeFile=../../credentials/$StoreFile",
    "storePassword=$Password",
    "keyAlias=$Alias",
    "keyPassword=$Password"
  ) -join "`r`n"

  [System.IO.File]::WriteAllText($propertiesPath, $properties + "`r`n", (New-Object System.Text.UTF8Encoding($false)))

  Write-Host "Saved config to credentials\keystore.properties" -ForegroundColor Green
  Write-Host ""
  Write-Host "SHA-1 for Firebase:" -ForegroundColor Cyan
  & $keytool -list -v -keystore $keystorePath -alias $Alias -storepass:env FT_KEYSTORE_PASS |
    Select-String -Pattern "SHA1:|SHA256:"

  if ($LASTEXITCODE -ne 0) { throw "keytool -list failed with exit code $LASTEXITCODE" }
} finally {
  Remove-Item Env:FT_KEYSTORE_PASS -ErrorAction SilentlyContinue
}
