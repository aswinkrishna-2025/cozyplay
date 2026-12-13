$ErrorActionPreference='Stop'
$java=(Get-ChildItem build/jdk -Directory | Select-Object -First 1).FullName+'\bin'
$tools=(Resolve-Path build/tools/android-15).Path
$keys=Join-Path $env:LOCALAPPDATA 'CozyplaySigning'
$key=Join-Path $keys 'release.p12'
$passFile=Join-Path $keys 'password.dpapi'
New-Item -ItemType Directory -Force $keys | Out-Null
if(!(Test-Path $passFile) -and !(Test-Path $key)){
 $bytes=New-Object byte[] 32
 [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
 ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force | ConvertFrom-SecureString | Set-Content $passFile
}
$pass=Get-Content $passFile | ConvertTo-SecureString
$env:COZY_SIGN_PASS=[System.Net.NetworkCredential]::new('',$pass).Password
try{
 if(!(Test-Path $key)){
  & "$java\keytool.exe" -genkeypair -keystore $key -storetype PKCS12 -alias cozyplay -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Cozyplay' -storepass:env COZY_SIGN_PASS -keypass:env COZY_SIGN_PASS
  if($LASTEXITCODE){throw 'Key generation failed'}
 }
 & "$java\java.exe" -jar "$tools\lib\apksigner.jar" sign --ks $key --ks-key-alias cozyplay --ks-pass env:COZY_SIGN_PASS --out dist/Cozyplay-Android.apk build/cozyplay-unsigned.apk
 if($LASTEXITCODE){throw 'Signing failed'}
} finally {Remove-Item Env:COZY_SIGN_PASS}
& "$java\java.exe" -jar "$tools\lib\apksigner.jar" verify --verbose --print-certs dist/Cozyplay-Android.apk
if($LASTEXITCODE){throw 'APK verification failed'}
& "$tools\aapt.exe" dump badging dist/Cozyplay-Android.apk | Select-String 'package:|Version:|launchable|uses-permission'
