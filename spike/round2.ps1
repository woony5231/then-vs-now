# 2차 데이터 확인: 품목 물가 4종, 국민소득, 집값, 월급·학급당 학생 수·해외여행 검색
# 키는 $env:KOSIS_KEY, $env:ECOS_KEY 에서만 읽고 저장 파일에는 넣지 않는다.
$ErrorActionPreference = 'Stop'
if (-not $env:KOSIS_KEY -or -not $env:ECOS_KEY) { Write-Host 'KOSIS_KEY 또는 ECOS_KEY가 비어 있어요.'; exit 1 }
$k = $env:KOSIS_KEY; $e = $env:ECOS_KEY
New-Item -ItemType Directory -Force (Join-Path $PSScriptRoot 'kosis') | Out-Null
New-Item -ItemType Directory -Force (Join-Path $PSScriptRoot 'ecos') | Out-Null
function Get-To($name, $url, $dir) {
  $file = Join-Path (Join-Path $PSScriptRoot $dir) ($name + '.json')
  curl.exe -sS --max-time 120 -o $file $url
  if (Test-Path $file) { Write-Host ("{0} -> {1} bytes" -f $name, (Get-Item $file).Length) } else { Write-Host "$name 실패" }
  Start-Sleep -Milliseconds 400
}
$P = 'https://kosis.kr/openapi/Param/statisticsParameterData.do?method=getList&format=json&jsonVD=Y&prdSe=Y&orgId=101&tblId=DT_1J22112&itmId=ALL&objL1=T10&objL3=&startPrdDe=1965&endPrdDe=2025&apiKey=' + $k
foreach ($c in @('B01A01110', 'B01B01101', 'E01G03201', 'F02I04201')) { Get-To "item-$c" ($P + '&objL2=' + $c) 'kosis' }
$S = 'https://kosis.kr/openapi/statisticsSearch.do?method=getList&format=json&resultCount=15&sort=RANK&apiKey=' + $k + '&searchNm='
$i = 0
foreach ($t in @('월평균 임금총액', '임금 근로자 월평균', '학급당 학생수', '내국인 출국자', '해외여행 출국')) { $i++; Get-To ("search2-{0:D2}" -f $i) ($S + [uri]::EscapeDataString($t)) 'kosis' }
Get-To 'items-200Y101' "https://ecos.bok.or.kr/api/StatisticItemList/$e/json/kr/1/200/200Y101" 'ecos'
Get-To 'annual-200Y101' "https://ecos.bok.or.kr/api/StatisticSearch/$e/json/kr/1/10000/200Y101/A/1953/2025" 'ecos'
Get-To 'items-901Y062' "https://ecos.bok.or.kr/api/StatisticItemList/$e/json/kr/1/300/901Y062" 'ecos'
Write-Host '완료'
