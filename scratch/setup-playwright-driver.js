import fs from 'fs';
import path from 'path';

const targetDir = 'C:\\Users\\burma\\AppData\\Local\\ms-playwright-go\\1.57.0';
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

// 1. Copy node.exe
const nodeSrc = 'C:\\Program Files\\nodejs\\node.exe';
const nodeDest = path.join(targetDir, 'node.exe');
fs.copyFileSync(nodeSrc, nodeDest);
console.log('Copied node.exe');

// 2. Copy playwright-core to package/
const coreSrc = path.resolve('node_modules', 'playwright-core');
const pkgDest = path.join(targetDir, 'package');
fs.cpSync(coreSrc, pkgDest, { recursive: true });
console.log('Copied package/ from playwright-core');

// 3. Copy cli.js to root as well
fs.copyFileSync(path.join(coreSrc, 'cli.js'), path.join(targetDir, 'cli.js'));

// 4. Create playwright.cmd wrapper in root
const cmdContent = `@echo off\n"%~dp0node.exe" "%~dp0package\\cli.js" %*\n`;
fs.writeFileSync(path.join(targetDir, 'playwright.cmd'), cmdContent);

// 5. Update package.json version to 1.57.0
const pkgJsonFile = path.join(pkgDest, 'package.json');
const pkgJson = JSON.parse(fs.readFileSync(pkgJsonFile, 'utf8'));
pkgJson.version = '1.57.0';
fs.writeFileSync(pkgJsonFile, JSON.stringify(pkgJson, null, 2));
console.log('Updated version in package.json to 1.57.0');

// 6. Test run
import { execSync } from 'child_process';
const out = execSync(`"${nodeDest}" "${path.join(pkgDest, 'cli.js')}" --version`).toString();
console.log('CLI output:', out);
