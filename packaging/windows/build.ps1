$ErrorActionPreference='Stop'
$lib='build\webview\lib\net462'
Copy-Item "$lib\Microsoft.Web.WebView2.Core.dll","$lib\Microsoft.Web.WebView2.WinForms.dll",'build\webview\runtimes\win-x64\native\WebView2Loader.dll','build\webview\LICENSE.txt','build\webview\NOTICE.txt' -Destination build\win
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /platform:x64 /target:winexe /out:build\win\Cozyplay.exe /win32icon:packaging\windows\Cozyplay.ico /reference:build\win\Microsoft.Web.WebView2.Core.dll /reference:build\win\Microsoft.Web.WebView2.WinForms.dll packaging\windows\App.cs
if($LASTEXITCODE){throw 'Build failed'}
& build\wix\tools\candle.exe -nologo -arch x64 -out build\Installer.wixobj packaging\windows\Installer.wxs
if($LASTEXITCODE){throw 'Candle failed'}
& build\wix\tools\light.exe -nologo -sval -ext WixUIExtension -pdbout build\Installer.wixpdb -out dist\Cozyplay-Setup-x64.msi build\Installer.wixobj
if($LASTEXITCODE){throw 'Link failed'}

& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /platform:x64 /target:winexe /out:dist\Uninstall-Cozyplay.exe /win32icon:packaging\windows\Cozyplay.ico packaging\windows\Uninstall.cs
if($LASTEXITCODE){throw 'Uninstaller build failed'}
