# KOSIS 통합검색으로 카드별 통계표 후보를 찾는다.
# 키는 $env:KOSIS_KEY 에서만 읽고, 저장 파일에는 넣지 않는다.
$ErrorActionPreference = 'Stop'
if (-not $env:KOSIS_KEY) { Write-Host 'KOSIS_KEY가 비어 있어요. 먼저 키를 넣어 주세요.'; exit 1 }
$out = Join-Path $PSScriptRoot 'kosis'
New-Item -ItemType Directory -Force $out | Out-Null
$terms = @('출생아수', '추계인구', '기대수명', '평균초혼연령', '대학진학률', '자동차등록대수', '소비자물가지수', '최저임금')
$i = 0
foreach ($t in $terms) {
  $i++
  $q = [uri]::EscapeDataString($t)
  $url = "https://kosis.kr/openapi/statisticsSearch.do?method=getList&apiKey=$($env:KOSIS_KEY)&searchNm=$q&format=json&resultCount=15&sort=RANK"
  $file = Join-Path $out ('search-{0:D2}.json' -f $i)
  curl.exe -s -o $file $url
  $size = (Get-Item $file).Length
  Write-Host ("{0:D2} {1} -> {2} bytes" -f $i, $t, $size)
  Start-Sleep -Milliseconds 400
}
Write-Host '완료'
