# NHR - Nahid Hasan Rayan
# signing-key.ps1: makes MyCaddy's own signing key once and stores it as GitHub secrets; run from the repository folder
# The key is kept outside the repository. Lose it and the installed app can never be updated, so keep the backup.
$ErrorActionPreference = "Stop"
$Dir = "$HOME\Documents\MyCaddy-signing"
$Key = "$Dir\mycaddy-release.p12"
if (Test-Path $Key) { throw "A key already exists in $Dir. Making a new one would lock you out of updating the app, so nothing was changed." }

# NHR: keytool comes with any Java 17 or Android Studio
$keytool = (Get-Command keytool -ErrorAction SilentlyContinue).Source
if (-not $keytool) {
  $keytool = @("$env:JAVA_HOME\bin\keytool.exe", "$env:ProgramFiles\Android\Android Studio\jbr\bin\keytool.exe") + (Get-ChildItem "$env:ProgramFiles\Eclipse Adoptium", "$env:ProgramFiles\Java", "$env:ProgramFiles\Microsoft" -Recurse -Filter keytool.exe -ErrorAction SilentlyContinue | ForEach-Object FullName) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
}
if (-not $keytool) { throw "keytool was not found. Install Java with: winget install EclipseAdoptium.Temurin.17.JDK   then open a new PowerShell and run this again." }

# NHR: a random password of 32 letters and digits, never shown on the screen
$bytes = New-Object byte[] 24
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:NHR_KEY_PASS = ([Convert]::ToBase64String($bytes) -replace "[^A-Za-z0-9]", "x")

New-Item -ItemType Directory -Force $Dir | Out-Null
try {
  # NHR: keytool writes its progress to the error stream, which PowerShell 5.1 would treat as a failure
  $ErrorActionPreference = "Continue"
  & $keytool -genkeypair -storetype PKCS12 -keystore $Key -alias mycaddy -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=Nahid Hasan Rayan, O=MyCaddy, L=Kuala Lumpur, C=MY" -storepass:env NHR_KEY_PASS 2>&1 | Out-Null
  $made = $LASTEXITCODE
  $ErrorActionPreference = "Stop"
  if ($made -ne 0 -or -not (Test-Path $Key)) { throw "keytool failed (exit $made)." }
  [Convert]::ToBase64String([IO.File]::ReadAllBytes($Key)) | gh secret set ANDROID_KEYSTORE_B64
  if ($LASTEXITCODE -ne 0) { throw "The key could not be stored on GitHub. Delete $Dir and run this again." }
  $env:NHR_KEY_PASS | gh secret set ANDROID_KEYSTORE_PASSWORD
  if ($LASTEXITCODE -ne 0) { throw "The password could not be stored on GitHub. Delete $Dir and run this again." }
  Set-Clipboard -Value $env:NHR_KEY_PASS
} finally {
  Remove-Item Env:NHR_KEY_PASS -ErrorAction SilentlyContinue
}
Write-Host "Done. The next APK will be signed with your own key." -ForegroundColor Green
Write-Host "1. The password is on the clipboard. Paste it into your password manager now, named MyCaddy signing key."
Write-Host "2. Copy $Key to a second safe place, such as a USB stick. Never put it in the repository."
Write-Host "3. The phone will refuse the next APK once, because the key changed. Uninstall MyCaddy, then install it. That deletes the data in the app."
