$ErrorActionPreference = 'Stop'
$root = Join-Path $env:LOCALAPPDATA 'VirtualUI'
$data = Join-Path $root 'data'
$binary = Join-Path $root 'mongodb-win32-x86_64-windows-8.0.40\bin\mongod.exe'
New-Item -ItemType Directory -Force -Path $data | Out-Null
if (!(Test-Path -LiteralPath $binary)) {
    $zip = Join-Path $root 'mongo-8.0.40.zip'
    curl.exe -fsSL --retry 2 https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-8.0.40.zip -o $zip
    if ($LASTEXITCODE -ne 0 -or (Get-FileHash $zip).Hash -ne '24f564e8287ffde78bf7504452ca077f81e3f9f80412fac52b278691da9b2720') {
        throw 'MongoDB download or checksum verification failed.'
    }
    Expand-Archive -LiteralPath $zip -DestinationPath $root
}
if (Get-NetTCPConnection -LocalPort 27018 -State Listen -ErrorAction SilentlyContinue) {
    throw 'Port 27018 is already in use. Check whether MongoDB is running.'
}
$db = Start-Process -FilePath $binary -ArgumentList "--bind_ip 127.0.0.1 --port 27018 --dbpath `"$data`" --logpath `"$root\mongo.log`" --logappend" -WindowStyle Hidden -PassThru
Write-Output "MongoDB launched with PID $($db.Id). See $root\mongo.log for status."
