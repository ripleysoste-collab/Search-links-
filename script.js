const fs = require('node:fs');
const path = require('node:path');

function walk(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    if (file === 'node_modules' || file === 'dist' || file === '.git' || file === '.playwright-cli') continue;
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      walk(filePath, fileList);
    } else if (/\.(ts|tsx|json|sql|js)$/.test(file)) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

const files = walk('.');
let count = 0;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;

  if (content.includes('BotVex Asistente')) {
    content = content.replace(/BotVex Asistente/g, 'BotVex Asistente');
    changed = true;
  }
  if (content.includes('botvex-assistant')) {
    content = content.replace(/botvex-assistant/g, 'botvex-assistant');
    changed = true;
  }
  if (content.includes('Search Assistant')) {
    content = content.replace(/Search Assistant/g, 'Search Assistant');
    changed = true;
  }
  if (content.includes('procesamiento automatizado') || content.includes('procesamiento automatizado')) {
    content = content.replace(/procesamiento automatizado/gi, 'procesamiento automatizado');
    content = content.replace(/procesamiento automatizado/g, 'Procesamiento Automatizado');
    changed = true;
  }
  if (content.includes('processamento automatizado') || content.includes('processamento automatizado')) {
    content = content.replace(/processamento automatizado/gi, 'processamento automatizado');
    content = content.replace(/processamento automatizado/g, 'Processamento Automatizado');
    changed = true;
  }
  if (content.includes('Automated Processing')) {
    content = content.replace(/Automated Processing/g, 'Automated Processing');
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(file, content, 'utf8');
    count++;
    console.log(`Updated: ${file}`);
  }
}
console.log(`Done replacing in ${count} files.`);
