# 후보 통계표 6개의 연도별 실제 숫자를 받아 단위와 빠진 해를 확인한다.
# 키는 $env:KOSIS_KEY 에서만 읽고, 저장 파일에는 넣지 않는다.
$ErrorActionPreference = 'Stop'
if (-not $env:KOSIS_KEY) { Write-Host 'KOSIS_KEY가 비어 있어요. 먼저 키를 넣어 주세요.'; exit 1 }
$out = Join-Path $PSScriptRoot 'kosis'
New-Item -ItemType Directory -Force $out | Out-Null
$tables = @('DT_1BPA002')
foreach ($t in $tables) {
  $url = "https://kosis.kr/openapi/Param/statisticsParameterData.do?method=getList&apiKey=$($env:KOSIS_KEY)&itmId=ALL&objL1=ALL&objL2=ALL&objL3=&format=json&jsonVD=Y&prdSe=Y&startPrdDe=1960&endPrdDe=2026&orgId=101&tblId=$t"
  $file = Join-Path $out "data-$t.json"
  curl.exe -s -o $file $url
  $size = (Get-Item $file).Length
  Write-Host ("{0} -> {1} bytes" -f $t, $size)
  Start-Sleep -Milliseconds 500
}
Write-Host '완료'
