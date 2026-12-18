# DT_1J22112 표가 바뀌었는지 확인. 키는 $env:KOSIS_KEY에서만 읽고 저장 파일에는 넣지 않는다.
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
Get-To 'meta3-tbl' ('https://kosis.kr/openapi/statisticsData.do?method=getMeta&type=TBL&orgId=101&tblId=DT_1J22112&format=json&apiKey=' + $k)
Get-To 'meta3-obj' ('https://kosis.kr/openapi/statisticsData.do?method=getMeta&type=ITM&orgId=101&tblId=DT_1J22112&format=json&apiKey=' + $k)
Get-To 'data3-all2025' ('https://kosis.kr/openapi/Param/statisticsParameterData.do?method=getList&format=json&jsonVD=Y&prdSe=Y&orgId=101&tblId=DT_1J22112&itmId=ALL&objL1=ALL&objL2=ALL&objL3=&startPrdDe=2025&endPrdDe=2025&apiKey=' + $k)
Get-To 'search3-01' ('https://kosis.kr/openapi/statisticsSearch.do?method=getList&format=json&resultCount=20&sort=RANK&apiKey=' + $k + '&searchNm=' + [uri]::EscapeDataString('품목별 소비자물가지수'))
Write-Host '완료'
