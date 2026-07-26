const fs = require('fs');
const path = require('path');
const dir = './public';
const files = fs.readdirSync(dir);
for (const file of files) {
    if (file.endsWith('.html')) {
        const filePath = path.join(dir, file);
        let content = fs.readFileSync(filePath, 'utf8');
        if (!content.includes('global.js')) {
            content = content.replace('</body>', '<script src="/js/global.js"></script>\n</body>');
            fs.writeFileSync(filePath, content);
        }
    }
}
console.log('Injection done.');
