# 1세별 인구 표 찾기(2). 키는 $env:KOSIS_KEY에서만 읽고 저장 파일에는 넣지 않는다.
if (-not $env:KOSIS_KEY) { Write-Host 'KOSIS_KEY가 비어 있어요.'; exit 1 }
$k = $env:KOSIS_KEY
$dir = Join-Path $PSScriptRoot 'kosis'
function Get-To($name, $url) {
  $file = Join-Path $dir ($name + '.json')
  curl.exe -sS --max-time 120 -o $file $url
  if (Test-Path $file) { Write-Host ("{0} -> {1} bytes" -f $name, (Get-Item $file).Length) } else { Write-Host "$name 실패" }
  Start-Sleep -Milliseconds 400
}
$P = 'https://kosis.kr/openapi/Param/statisticsParameterData.do?method=getList&format=json&jsonVD=Y&orgId=101&itmId=ALL&apiKey=' + $k
Get-To 'age2-DT_1B04006-m' ($P + '&tblId=DT_1B04006&prdSe=M&startPrdDe=202512&endPrdDe=202512&objL1=00&objL2=ALL&objL3=ALL')
Get-To 'age2-DT_1B04006-m2' ($P + '&tblId=DT_1B04006&prdSe=M&startPrdDe=202512&endPrdDe=202512&objL1=00&objL2=ALL&objL3=')
Get-To 'age2-DT_1BPA001' ($P + '&tblId=DT_1BPA001&prdSe=Y&startPrdDe=2025&endPrdDe=2025&objL1=ALL&objL2=ALL&objL3=ALL')
Write-Host '완료'
