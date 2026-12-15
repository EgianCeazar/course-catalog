# End-to-end checks for the Course Catalog API.
# Usage (with the API running):  powershell -ExecutionPolicy Bypass -File tests\api-tests.ps1
param([string]$BaseUrl = 'http://localhost:5197/api/courses')

$ErrorActionPreference = 'Stop'
$script:pass = 0; $script:fail = 0

function Check([string]$name, [scriptblock]$test) {
    try {
        $detail = & $test
        Write-Host ("  PASS  " + $name) -ForegroundColor Green -NoNewline
        if ($detail) { Write-Host ("  ->  " + $detail) -ForegroundColor DarkGray } else { Write-Host '' }
        $script:pass++
    } catch {
        Write-Host ("  FAIL  " + $name + "  ->  " + $_.Exception.Message) -ForegroundColor Red
        $script:fail++
    }
}

# Calls the API and returns @{ Status; Body } without throwing on 4xx.
function Call([string]$method, [string]$url, $body = $null) {
    $args = @{ Method = $method; Uri = $url; UseBasicParsing = $true; ContentType = 'application/json' }
    if ($null -ne $body) { $args.Body = ($body | ConvertTo-Json -Compress) }
    try {
        $r = Invoke-WebRequest @args
        $json = if ($r.Content) { $r.Content | ConvertFrom-Json } else { $null }
        return @{ Status = [int]$r.StatusCode; Body = $json }
    } catch [System.Net.WebException] {
        $resp = $_.Exception.Response
        if (-not $resp) { throw }
        $text = (New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()
        $json = if ($text) { $text | ConvertFrom-Json } else { $null }
        return @{ Status = [int]$resp.StatusCode; Body = $json }
    }
}

function Expect($actual, $expected, $what) {
    if ($actual -ne $expected) { throw "$what was '$actual', expected '$expected'" }
}

Write-Host "`nCourse Catalog API tests  ($BaseUrl)`n" -ForegroundColor Cyan
Write-Host "CRUD" -ForegroundColor White

$id = $null
Check 'POST   /api/courses            creates a course (201)' {
    $r = Call POST $BaseUrl @{ title = 'API Test Course'; description = 'Created by api-tests.ps1' }
    Expect $r.Status 201 'status'
    $script:id = $r.Body.id
    "id=$($r.Body.id)"
}
Check 'GET    /api/courses            lists courses (200)' {
    $r = Call GET $BaseUrl
    Expect $r.Status 200 'status'
    if (-not ($r.Body | Where-Object id -eq $script:id)) { throw 'new course not in list' }
    "$(@($r.Body).Count) course(s)"
}
Check 'GET    /api/courses/{id}       returns one course (200)' {
    $r = Call GET "$BaseUrl/$script:id"
    Expect $r.Status 200 'status'
    Expect $r.Body.title 'API Test Course' 'title'
    "title='$($r.Body.title)'"
}
Check 'PUT    /api/courses/{id}       updates a course (204)' {
    $r = Call PUT "$BaseUrl/$script:id" @{ id = $script:id; title = 'API Test Course (edited)'; description = $null }
    Expect $r.Status 204 'status'
    $after = Call GET "$BaseUrl/$script:id"
    Expect $after.Body.title 'API Test Course (edited)' 'title after update'
    "title now '$($after.Body.title)'"
}
Check 'DELETE /api/courses/{id}       deletes a course (204)' {
    $r = Call DELETE "$BaseUrl/$script:id"
    Expect $r.Status 204 'status'
    $after = Call GET "$BaseUrl/$script:id"
    Expect $after.Status 404 'status after delete'
    'gone (GET now 404)'
}

Write-Host "`nError handling" -ForegroundColor White
Check 'POST   blank title             rejected (400)' {
    $r = Call POST $BaseUrl @{ title = ''; description = 'x' }
    Expect $r.Status 400 'status'
    $r.Body.errors.Title[0]
}
Check 'POST   whitespace-only title   rejected (400)' {
    $r = Call POST $BaseUrl @{ title = '      '; description = 'x' }
    Expect $r.Status 400 'status'
    $r.Body.errors.Title[0]
}
Check 'POST   2-character title       rejected (400)' {
    $r = Call POST $BaseUrl @{ title = 'Ab' }
    Expect $r.Status 400 'status'
    $r.Body.errors.Title[0]
}
Check 'POST   101-character title     rejected (400)' {
    $r = Call POST $BaseUrl @{ title = ('x' * 101) }
    Expect $r.Status 400 'status'
    $r.Body.errors.Title[0]
}
Check 'GET    unknown id              not found (404)' {
    $r = Call GET "$BaseUrl/999999"
    Expect $r.Status 404 'status'
    $r.Body.message
}
Check 'PUT    unknown id              not found (404)' {
    $r = Call PUT "$BaseUrl/999999" @{ title = 'Does not exist' }
    Expect $r.Status 404 'status'
    $r.Body.message
}
Check 'DELETE unknown id              not found (404)' {
    $r = Call DELETE "$BaseUrl/999999"
    Expect $r.Status 404 'status'
    $r.Body.message
}

$color = if ($script:fail -eq 0) { 'Green' } else { 'Red' }
Write-Host ("`n{0} passed, {1} failed`n" -f $script:pass, $script:fail) -ForegroundColor $color
if ($script:fail -gt 0) { exit 1 }
