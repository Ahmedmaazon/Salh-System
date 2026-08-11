const fs = require('fs');
const path = require('path');

try {
    const dir = __dirname;
    let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    const css = fs.readFileSync(path.join(dir, 'style.css'), 'utf8');
    const js = fs.readFileSync(path.join(dir, 'app.js'), 'utf8');

    html = html.replace('<link rel="stylesheet" href="style.css">', `<style>\n${css}\n</style>`);
    html = html.replace('<script src="app.js"></script>', `<script>\n${js}\n</script>`);

    fs.writeFileSync(path.join(dir, 'برنامج_المصنع.html'), html, 'utf8');
    fs.writeFileSync(path.join(dir, 'برنامج الورشه .html'), html, 'utf8');
    console.log('Done!');
} catch (err) {
    console.error('Error:', err);
}
