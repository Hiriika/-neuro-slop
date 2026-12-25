$ErrorActionPreference='Stop'
$compiler=Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$root=Split-Path $PSScriptRoot
foreach($version in @('HOST','MONITOR')) {
  $name=if($version -eq 'HOST'){'APEX 67 Server.exe'}else{'APEX 67.exe'}
  $out=Join-Path $root $name
  & $compiler /nologo /target:exe /platform:x64 /optimize+ /codepage:65001 "/define:$version" "/out:$out" "$PSScriptRoot\Metrics.cs" "$PSScriptRoot\Server.cs"
  if($LASTEXITCODE -ne 0){throw 'Build failed'}
}
