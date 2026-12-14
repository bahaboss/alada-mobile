# ALADA Mobile — Android APK Build Script
# Option A (Recommended when services.gradle.org is slow/blocked): EAS Cloud APK Build
#   .\build-apk.ps1 -Cloud
# Option B (Local Gradle Release APK — requires VPN if services.gradle.org is blocked):
#   .\build-apk.ps1

param(
  [switch]$Cloud
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if ($Cloud) {
  Write-Host "Starting EAS Cloud Android APK build (profile: preview)..." -ForegroundColor Cyan
  npx eas-cli build --platform android --profile preview
  exit $LASTEXITCODE
}

$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:PATH"

# Auto-detect active Windows VPN HTTP proxy for Gradle
$gradleProxyArgs = @()
$reg = Get-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings' -ErrorAction SilentlyContinue
if ($reg -and $reg.ProxyEnable -eq 1 -and $reg.ProxyServer) {
  $proxyStr = $reg.ProxyServer -replace '^https?://', ''
  if ($proxyStr -match '^([^:;]+):(\d+)$') {
    $pHost = $Matches[1]
    $pPort = $Matches[2]
    Write-Host "Using active Windows VPN proxy for Gradle: ${pHost}:${pPort}" -ForegroundColor Yellow
    $proxyFlags = "-Dhttp.proxyHost=$pHost -Dhttp.proxyPort=$pPort -Dhttps.proxyHost=$pHost -Dhttps.proxyPort=$pPort"
    $env:GRADLE_OPTS = $proxyFlags
    $env:HTTP_PROXY = "http://${pHost}:${pPort}"
    $env:HTTPS_PROXY = "http://${pHost}:${pPort}"
    $gradleProxyArgs = @(
      "-Dhttp.proxyHost=$pHost",
      "-Dhttp.proxyPort=$pPort",
      "-Dhttps.proxyHost=$pHost",
      "-Dhttps.proxyPort=$pPort"
    )
  }
}

# Create a short NTFS Junction (C:\alada-m) to avoid Windows 260-char MAX_PATH errors in CMake/Ninja
$shortRoot = "C:\alada-m"
if (Test-Path $shortRoot) {
  cmd /c "rmdir `"$shortRoot`"" | Out-Null
}
cmd /c "mklink /J `"$shortRoot`" `"$PSScriptRoot`"" | Out-Null

try {
  if (-not (Test-Path "$shortRoot\android")) {
    Write-Host "Running Expo Prebuild for Android..." -ForegroundColor Cyan
    Set-Location $shortRoot
    npx expo prebuild --platform android --no-install
  }

  # Clean stale .cxx long-path caches from previous build
  Get-ChildItem "$shortRoot\node_modules" -Directory -ErrorAction SilentlyContinue | ForEach-Object {
    $cxx = Join-Path $_.FullName "android\.cxx"
    if (Test-Path $cxx) { Remove-Item $cxx -Recurse -Force -ErrorAction SilentlyContinue }
  }

  Set-Location "$shortRoot\android"
  Write-Host "Building standalone Release APK via Gradle from $shortRoot\android ..." -ForegroundColor Cyan
  .\gradlew.bat assembleRelease --no-daemon @gradleProxyArgs

  $apkPath = "$shortRoot\android\app\build\outputs\apk\release\app-release.apk"
  if (Test-Path $apkPath) {
    $outPath = "$PSScriptRoot\ALADA-Mobile-v1.0.0.apk"
    Copy-Item $apkPath $outPath -Force
    Write-Host "APK Ready: $outPath" -ForegroundColor Green
  } else {
    Write-Error "APK not found at $apkPath"
  }
} finally {
  Set-Location $PSScriptRoot
  if (Test-Path $shortRoot) {
    cmd /c "rmdir `"$shortRoot`"" | Out-Null
  }
}
