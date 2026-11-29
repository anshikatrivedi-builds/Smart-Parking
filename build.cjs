const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('[ParkOptima Build] Running build from:', process.cwd());

const frontendPath = path.join(process.cwd(), 'frontend');
const isRoot = fs.existsSync(path.join(frontendPath, 'package.json'));

if (isRoot) {
  console.log('[ParkOptima Build] Detected frontend directory. Building frontend package...');
  execSync('npm --prefix frontend run build', { stdio: 'inherit' });

  const frontendDist = path.join(frontendPath, 'dist');
  const rootDist = path.join(process.cwd(), 'dist');

  if (fs.existsSync(frontendDist)) {
    if (!fs.existsSync(rootDist)) {
      fs.mkdirSync(rootDist, { recursive: true });
    }
    fs.cpSync(frontendDist, rootDist, { recursive: true });
    console.log('[ParkOptima Build] Successfully copied build output to dist/');
  }
} else {
  console.log('[ParkOptima Build] Running inside frontend directly...');
  execSync('npm run build', { stdio: 'inherit' });
}

console.log('[ParkOptima Build] Build completed successfully!');
