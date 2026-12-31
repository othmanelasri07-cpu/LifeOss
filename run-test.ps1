param(
    [string]$baseUrl = 'http://localhost:5173',
    [string]$project = 'chromium',
    [switch] $headed
)

# Run playwright test
$nodePath = 'C:\Program Files\nodejs\node.exe'
$testFile = 'C:\Users\othma\Documents\LifeOs\playwright-tests\demo-test.ts'
$workingDir = 'C:\Users\othma\Documents\LifeOs'

$args = @(
    '-e',
    `[string]$usingPlaywright = require('playwright');
     (async () => {
       const browser = await chromium.launch({ headless: $headed ? false : true });
       const context = await browser.newPage();
       await context.goto('$baseUrl');
       await context.waitForLoadState('networkidle');
       
       // Check for console errors
       const errors = [];
       context.on('console', (msg) => {
         if (msg.type() === 'error' || msg.type() === 'warning') {
           errors.push(\`\${msg.type()}: \${msg.text()}\`);
         }
       });
       
       // Check for page errors
       context.on('pageerror', (err) => {
         errors.push(\`page error: \${err.message}\`);
       });
       
       // Wait a bit for app to hydrate
       await context.waitForTimeout(3000);
       
       console.log('Errors found:', errors);
       console.log('Test completed');
       await browser.close();
     })()
    `)
    
Write-Host "Running Playwright test..."
Write-Host "Base URL: $baseUrl"
Write-Host "Project: $project"
Write-Host "Headed: $headed"