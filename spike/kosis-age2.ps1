# 1세별 주민등록인구 표 찾기. 키는 $env:KOSIS_KEY에서만 읽고 저장 파일에는 넣지 않는다.
if (-not $env:KOSIS_KEY) { Write-Host 'KOSIS_KEY가 비어 있어요.'; exit 1 }
$k = $env:KOSIS_KEY
$dir = Join-Path $PSScriptRoot 'kosis'
New-Item -ItemType Directory -Force $dir | Out-Null
function Get-To($name, $url) {
  $file = Join-Path $dir ($name + '.json')
  curl.exe -sS --max-time 120 -o $file $url
  if (Test-Path $file) { Write-Host ("{0} -> {1} bytes" -f $name, (Get-Item $file).Length) } else { Write-Host "$name 실패" }
  Start-Sleep -Milliseconds 400
}
$P = 'https://kosis.kr/openapi/Param/statisticsParameterData.do?method=getList&format=json&jsonVD=Y&orgId=101&itmId=ALL&apiKey=' + $k
foreach ($t in @('DT_1B04006', 'DT_1B040A3', 'DT_1B040M1')) {
  Get-To "age1-$t" ($P + "&tblId=$t&prdSe=Y&startPrdDe=2025&endPrdDe=2025&objL1=00&objL2=ALL&objL3=ALL")
}
$S = 'https://kosis.kr/openapi/statisticsSearch.do?method=getList&format=json&resultCount=20&sort=RANK&apiKey=' + $k + '&searchNm='
$i = 0
foreach ($t in @('주민등록인구', '연령별 주민등록', '각세별')) { $i++; Get-To ("search5-{0:D2}" -f $i) ($S + [uri]::EscapeDataString($t)) }
Write-Host '완료'
