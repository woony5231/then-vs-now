# 품목 물가 오류 21 원인 찾기. 키는 $env:KOSIS_KEY에서만 읽고 화면·파일에 남기지 않는다.
if (-not $env:KOSIS_KEY) { Write-Host 'KOSIS_KEY가 비어 있어요.'; exit 1 }
$k = $env:KOSIS_KEY
$base = 'https://kosis.kr/openapi/Param/statisticsParameterData.do?method=getList&format=json&jsonVD=Y&prdSe=Y&orgId=101&tblId=DT_1J22112&itmId=ALL&endPrdDe=2025&apiKey=' + $k
$cases = [ordered]@{
  '1 짜장면(서울 T11)'         = '&objL1=T11&objL2=F01K01119&objL3=&startPrdDe=1975'
  '2 라면(전국 T10)'           = '&objL1=T10&objL2=B01A01110&objL3=&startPrdDe=1975'
  '3 라면(서울 T11)'           = '&objL1=T11&objL2=B01A01110&objL3=&startPrdDe=1975'
  '4 라면(전국, 최근 3년)'     = '&objL1=T10&objL2=B01A01110&objL3=&startPrdDe=2023'
}
foreach ($name in $cases.Keys) {
  $text = curl.exe -sS --max-time 60 ($base + $cases[$name])
  $one = ($text -join '')
  if ($one -match 'err\W+(\d+)') { Write-Host ("{0}: 오류 {1}" -f $name, $Matches[1]) }
  else { Write-Host ("{0}: 성공, 행 {1}개" -f $name, ([regex]::Matches($one, 'PRD_DE')).Count) }
  Start-Sleep -Milliseconds 400
}
