const { createCspHash } = require('@localnerve/csp-hashes');
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const distDir = path.join(__dirname, 'dist');

fs.readdir(distDir, (err, files) => {
  if (err) {
    console.error('Error reading dist directory:', err);
    return;
  }

  files.forEach(file => {
    if (path.extname(file) === '.html') {
      const filePath = path.join(distDir, file);
      fs.readFile(filePath, 'utf8', (err, html) => {
        if (err) {
          console.error(`Error reading file ${filePath}:`, err);
          return;
        }

        const $ = cheerio.load(html);
        const scripts = $('script:not([src])');
        const styles = $('style:not([src])');
        const scriptHashes = [];
        const styleHashes = [];

        scripts.each((i, el) => {
          const hash = createCspHash($(el).html());
          scriptHashes.push(hash);
          $(el).attr('nonce', 'random-nonce'); // Nonce must be random
        });

        styles.each((i, el) => {
          const hash = createCspHash($(el).html());
          styleHashes.push(hash);
          $(el).attr('nonce', 'random-nonce'); // Nonce must be random
        });

        const csp = `script-src 'self' ${scriptHashes.join(' ')}; style-src 'self' ${styleHashes.join(' ')}`;
        $('head').prepend(`<meta http-equiv="Content-Security-Policy" content="${csp}">`);

        fs.writeFile(filePath, $.html(), 'utf8', err => {
          if (err) {
            console.error(`Error writing file ${filePath}:`, err);
            return;
          }
          console.log(`CSP hashes added to ${filePath}`);
          console.log('CSP:', csp);
        });
      });
    }
  });
});