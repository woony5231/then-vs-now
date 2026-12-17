# 품목별 소비자물가지수에서 '자장면' 항목이 몇 년부터 있는지 확인한다.
# 키는 $env:KOSIS_KEY 에서만 읽고, 저장 파일에는 넣지 않는다.
$ErrorActionPreference = 'Stop'
if (-not $env:KOSIS_KEY) { Write-Host 'KOSIS_KEY가 비어 있어요. 먼저 키를 넣어 주세요.'; exit 1 }
$out = Join-Path $PSScriptRoot 'kosis'
New-Item -ItemType Directory -Force $out | Out-Null
$t = 'DT_1J22112'
$url = "https://kosis.kr/openapi/Param/statisticsParameterData.do?method=getList&apiKey=$($env:KOSIS_KEY)&itmId=ALL&objL1=T10&objL2=F01K01119&objL3=&format=json&jsonVD=Y&prdSe=Y&startPrdDe=1965&endPrdDe=2025&orgId=101&tblId=$t"
$file = Join-Path $out "data-$t-jjajang.json"
curl.exe -sS --max-time 180 -w "HTTP %{http_code}`n" -o $file $url
if (Test-Path $file) { Write-Host ("{0} -> {1} bytes" -f $t, (Get-Item $file).Length) } else { Write-Host "파일이 만들어지지 않았어요. 위 오류를 보내 주세요." }
Write-Host '완료'
