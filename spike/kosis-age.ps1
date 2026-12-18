# 동갑 인구 카드용 KOSIS 표 확인. 키는 $env:KOSIS_KEY에서만 읽고 저장 파일에는 넣지 않는다.
if (-not $env:KOSIS_KEY) { Write-Host 'KOSIS_KEY가 비어 있어요.'; exit 1 }
$k = $env:KOSIS_KEY
$dir = Join-Path $PSScriptRoot 'kosis'
New-Item -ItemType Directory -Force $dir | Out-Null
function Get-To($name, $url) {
  $file = Join-Path $dir ($name + '.json')
  curl.exe -sS --max-time 120 -o $file $url
  Write-Host ("{0} -> {1} bytes" -f $name, (Get-Item $file).Length)
  Start-Sleep -Milliseconds 400
}
$S = 'https://kosis.kr/openapi/statisticsSearch.do?method=getList&format=json&resultCount=20&sort=RANK&apiKey=' + $k + '&searchNm='
$i = 0
foreach ($t in @('1세별 주민등록인구', '연령별 주민등록인구', '각세별 추계인구')) { $i++; Get-To ("search4-{0:D2}" -f $i) ($S + [uri]::EscapeDataString($t)) }
$P = 'https://kosis.kr/openapi/Param/statisticsParameterData.do?method=getList&format=json&jsonVD=Y&orgId=101&apiKey=' + $k
Get-To 'age-DT_1B04005N' ($P + '&tblId=DT_1B04005N&prdSe=M&startPrdDe=202512&endPrdDe=202512&itmId=ALL&objL1=00&objL2=ALL&objL3=')
Get-To 'age-DT_1B04005N-y' ($P + '&tblId=DT_1B04005N&prdSe=Y&startPrdDe=2025&endPrdDe=2025&itmId=ALL&objL1=00&objL2=ALL&objL3=')
Write-Host '완료'
