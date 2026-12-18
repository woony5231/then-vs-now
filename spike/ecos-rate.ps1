# 예금 이자 카드용 ECOS 금리 표 확인. 키는 $env:ECOS_KEY에서만 읽고 저장 파일에는 넣지 않는다.
if (-not $env:ECOS_KEY) { Write-Host 'ECOS_KEY가 비어 있어요.'; exit 1 }
$e = $env:ECOS_KEY
$dir = Join-Path $PSScriptRoot 'ecos'
New-Item -ItemType Directory -Force $dir | Out-Null
function Get-To($name, $url) {
  $file = Join-Path $dir ($name + '.json')
  curl.exe -sS --max-time 120 -o $file $url
  Write-Host ("{0} -> {1} bytes" -f $name, (Get-Item $file).Length)
  Start-Sleep -Milliseconds 400
}
foreach ($t in @('721Y001', '121Y002', '722Y001')) {
  Get-To "items-$t" "https://ecos.bok.or.kr/api/StatisticItemList/$e/json/kr/1/300/$t"
}
Get-To 'annual-721Y001' "https://ecos.bok.or.kr/api/StatisticSearch/$e/json/kr/1/5000/721Y001/A/1960/2025"
Get-To 'annual-121Y002' "https://ecos.bok.or.kr/api/StatisticSearch/$e/json/kr/1/5000/121Y002/A/1960/2025"
Write-Host '완료'
