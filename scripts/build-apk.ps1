# Builds dist\GrandmasFlowers.apk from the web game in the repo root.
#
# Requirements (already used to build the shipped APK):
#   - Android SDK with build-tools and an installed platform
#     (ANDROID_HOME / ANDROID_SDK_ROOT, or %LOCALAPPDATA%\Android\Sdk)
#   - JDK 21 (javac/keytool/jar); defaults to the Microsoft JDK 21 install
#     when present, otherwise falls back to JAVA_HOME.
#
# The APK is a tiny native shell (android-app/) hosting the exact same
# index.html + data/src/assets files in a WebView, signed with a locally
# generated debug key in build\signing.keystore (git-ignored; keep it safe
# so future rebuilds install as updates over the same signature).

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent

$sdk = $env:ANDROID_HOME
if (-not $sdk) { $sdk = $env:ANDROID_SDK_ROOT }
if (-not $sdk) { $sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
if (-not (Test-Path $sdk)) { throw "Android SDK not found at $sdk (set ANDROID_HOME)" }

$buildToolsDir = Get-ChildItem (Join-Path $sdk 'build-tools') |
  Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
$platformDir = Get-ChildItem (Join-Path $sdk 'platforms') |
  Sort-Object { [version]($_.Name -replace '^android-', '') } -Descending | Select-Object -First 1
$platformJar = Join-Path $platformDir.FullName 'android.jar'
if (-not (Test-Path $platformJar)) { throw "android.jar not found in $platformDir" }

$javaHome = 'C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot'
if (-not (Test-Path (Join-Path $javaHome 'bin\javac.exe'))) { $javaHome = $env:JAVA_HOME }
if (-not $javaHome -or -not (Test-Path (Join-Path $javaHome 'bin\javac.exe'))) {
  throw 'JDK 21 not found (set JAVA_HOME or install Microsoft OpenJDK 21)'
}
$env:JAVA_HOME = $javaHome
$javac = Join-Path $javaHome 'bin\javac.exe'
$jar = Join-Path $javaHome 'bin\jar.exe'
$keytool = Join-Path $javaHome 'bin\keytool.exe'

function Invoke-Checked([string]$File, [string[]]$ArgList) {
  Write-Host ">> $File $($ArgList -join ' ')"
  & $File @ArgList
  if ($LASTEXITCODE -ne 0) { throw "Command failed ($LASTEXITCODE): $File" }
}

$stage = Join-Path $root 'build\apk'
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
$assetsStage = Join-Path $stage 'assets'
New-Item -ItemType Directory -Force -Path $assetsStage | Out-Null

# Stage the web game exactly as it runs from index.html.
Copy-Item (Join-Path $root 'index.html') $assetsStage
Copy-Item (Join-Path $root 'style.css') $assetsStage
Copy-Item (Join-Path $root 'data') $assetsStage -Recurse
Copy-Item (Join-Path $root 'src') $assetsStage -Recurse
Copy-Item (Join-Path $root 'assets') $assetsStage -Recurse

$aapt2 = Join-Path $buildToolsDir.FullName 'aapt2.exe'
$d8 = Join-Path $buildToolsDir.FullName 'd8.bat'
$zipalign = Join-Path $buildToolsDir.FullName 'zipalign.exe'
$apksigner = Join-Path $buildToolsDir.FullName 'apksigner.bat'

# Compile resources.
Invoke-Checked $aapt2 @('compile', '--dir', (Join-Path $root 'android-app\res'), '-o', (Join-Path $stage 'res.zip'))

# Compile the tiny native shell and dex it.
$classesDir = Join-Path $stage 'classes'
New-Item -ItemType Directory -Force -Path $classesDir | Out-Null
Invoke-Checked $javac @('-cp', $platformJar, '-d', $classesDir,
  (Join-Path $root 'android-app\src\com\grandmasflowers\app\MainActivity.java'))
$dexDir = Join-Path $stage 'dex'
New-Item -ItemType Directory -Force -Path $dexDir | Out-Null
$classesJar = Join-Path $stage 'classes.jar'
Invoke-Checked $jar @('cf', $classesJar, '-C', $classesDir, '.')
Invoke-Checked $d8 @('--lib', $platformJar, '--output', $dexDir, $classesJar)

# Link the APK (manifest + resources + web assets), then add the dex.
$baseApk = Join-Path $stage 'base.apk'
Invoke-Checked $aapt2 @('link', '-o', $baseApk, '-I', $platformJar,
  '--manifest', (Join-Path $root 'android-app\AndroidManifest.xml'),
  '--version-code', '35', '--version-name', '1.34',
  (Join-Path $stage 'res.zip'))
Invoke-Checked $jar @('uf', $baseApk, '-C', $dexDir, 'classes.dex')

# Add the web assets with forward-slash entry names via the jar tool
# (aapt2's -A on Windows writes backslash entry names, which
# file:///android_asset/ subresource loads cannot resolve, leaving a
# blank page; the jar tool always writes forward-slash names).
Invoke-Checked $jar @('uf', $baseApk, '-C', $stage, 'assets')

# Align, then sign (generating the local signing key once).
$alignedApk = Join-Path $stage 'aligned.apk'
Invoke-Checked $zipalign @('-f', '-p', '4', $baseApk, $alignedApk)

$keystore = Join-Path $root 'build\signing.keystore'
if (-not (Test-Path $keystore)) {
  Invoke-Checked $keytool @('-genkeypair', '-v', '-keystore', $keystore,
    '-alias', 'androiddebugkey', '-keyalg', 'RSA', '-keysize', '2048',
    '-validity', '10000', '-storepass', 'android', '-keypass', 'android',
    '-dname', 'CN=Grandma Flowers')
}

$distDir = Join-Path $root 'dist'
New-Item -ItemType Directory -Force -Path $distDir | Out-Null
$outApk = Join-Path $distDir 'GrandmasFlowers.apk'
Invoke-Checked $apksigner @('sign', '--ks', $keystore, '--ks-pass', 'pass:android',
  '--key-pass', 'pass:android', '--out', $outApk, $alignedApk)
$verifyOut = & $apksigner verify --print-certs $outApk
if ($LASTEXITCODE -ne 0) { throw 'APK verification failed' }
$verifyOut | Select-Object -First 2

Write-Host ("Done: {0} ({1:N1} MB)" -f $outApk, ((Get-Item $outApk).Length / 1MB))
