$ErrorActionPreference='Stop'
$java=(Get-ChildItem build/jdk -Directory | Select-Object -First 1).FullName+'\bin'
$tools=(Resolve-Path build/tools/android-15).Path
$platform=(Resolve-Path build/platform/android-35/android.jar).Path
New-Item -ItemType Directory -Force build/classes,build/dex | Out-Null
& "$tools\aapt2.exe" compile --dir packaging/android/res -o build/resources.zip
if($LASTEXITCODE){throw 'Resource compilation failed'}
& "$tools\aapt2.exe" link -I $platform --manifest packaging/android/AndroidManifest.xml -o build/base.apk build/resources.zip
if($LASTEXITCODE){throw 'Resource link failed'}
& "$java\javac.exe" --release 8 -classpath $platform -d build/classes packaging/android/MainActivity.java
if($LASTEXITCODE){throw 'Java compilation failed'}
& "$java\jar.exe" cf build/app.jar -C build/classes .
& "$java\java.exe" -cp "$tools\lib\d8.jar" com.android.tools.r8.D8 --min-api 26 --lib $platform --output build/dex build/app.jar
if($LASTEXITCODE){throw 'DEX failed'}
& "$java\jar.exe" uf build/base.apk -C build/dex classes.dex
if($LASTEXITCODE){throw 'APK assembly failed'}
& "$tools\zipalign.exe" -f 4 build/base.apk build/cozyplay-unsigned.apk
if($LASTEXITCODE){throw 'APK alignment failed'}
