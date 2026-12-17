# ECOS 731Y006(원화의 대미달러 환율, 평균/기말)의 항목과 연간 숫자를 받는다.
# 키는 $env:ECOS_KEY 에서만 읽고, 저장 파일에는 넣지 않는다.
$ErrorActionPreference = 'Stop'
if (-not $env:ECOS_KEY) { Write-Host 'ECOS_KEY가 비어 있어요. 먼저 키를 넣어 주세요.'; exit 1 }
$out = Join-Path $PSScriptRoot 'ecos'
New-Item -ItemType Directory -Force $out | Out-Null
$k = $env:ECOS_KEY
$jobs = @(
  @{ name = 'items-731Y004';  url = "https://ecos.bok.or.kr/api/StatisticItemList/$k/json/kr/1/300/731Y004" }
)
foreach ($j in $jobs) {
  $file = Join-Path $out ($j.name + '.json')
  curl.exe -s -o $file $j.url
  Write-Host ("{0} -> {1} bytes" -f $j.name, (Get-Item $file).Length)
  Start-Sleep -Milliseconds 500
}
Write-Host '완료'
