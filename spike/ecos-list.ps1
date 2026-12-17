# ECOS 전체 통계표 목록을 받아 환율 표를 찾는다.
# 키는 $env:ECOS_KEY 에서만 읽고, 저장 파일에는 넣지 않는다.
$ErrorActionPreference = 'Stop'
if (-not $env:ECOS_KEY) { Write-Host 'ECOS_KEY가 비어 있어요. 먼저 키를 넣어 주세요.'; exit 1 }
$out = Join-Path $PSScriptRoot 'ecos'
New-Item -ItemType Directory -Force $out | Out-Null
$url = "https://ecos.bok.or.kr/api/StatisticTableList/$($env:ECOS_KEY)/json/kr/1/10000"
$file = Join-Path $out 'table-list.json'
curl.exe -s -o $file $url
Write-Host ("table-list -> {0} bytes" -f (Get-Item $file).Length)
Write-Host '완료'
