# JMeter Tests — ChatApp

## Prerequisites
- **Apache JMeter** installed (`brew install jmeter` on macOS)

## Setup
1. Start the backend: `cd ../app/backend && npm start`

## Running via CLI (Headless)
```bash
jmeter -n -t chat_load_test.jmx -l results.jtl -e -o report/
```
- `-n` — non-GUI mode
- `-t` — test plan file
- `-l` — log results to JTL file
- `-e -o report/` — generate HTML dashboard report

## Running via GUI
```bash
jmeter -t chat_load_test.jmx
```

## Test Plan Details
| Thread Group | Threads | Ramp-up | Loops | Endpoints |
|---|---|---|---|---|
| Auth Load Test | 10 | 5s | 1 | POST /api/auth/signup, POST /api/auth/login |
| Search Load Test | 5 | 3s | 3 | GET /api/users/search |
