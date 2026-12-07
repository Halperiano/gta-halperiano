// Simple HTTP server para servir index.html y scripts sin CDN
const http = require('http');

const PORT = process.env.PORT || 80;

function serveFile(filepath, callback) {
    const ext = filepath.split('.').pop().toLowerCase();
    
    // Servir archivos de JS/HTML directamente
    switch (ext) {
        case 'html':
            readFileSync(filepath, 'utf8', callback);
            break;
        case 'js':
        case 'mjs':
            if (filepath.includes('node_modules/three')) {
                // Three.js ES module - requerir preprocesamiento especial
                callback(new Error('Three.js ES modules no se pueden servir directamente'));
            } else if (filepath.includes('rapier')) {
                callback(new Error('Rapier ES modules no se pueden servir directamente'));
            } else {
                readFileSync(filepath, 'utf8', callback);
            }
            break;
        default:
            readFileSync(filepath, 'utf8', callback);
    }
}

// Leer archivo desde disco
function readFileSync(path, encoding, callback) {
    const fs = require('fs');
    
    fs.readFile(path, encoding, (err, data) => {
        if (err) return callback(err);
        
        // Servir como archivo local para permitir URL file://
        const url = new URL('/' + path.replace(/^C:\/+[^\\]*/, '').replace(/\\/g, '/'));
        callback(null, data.toString());
    });
}

const server = http.createServer((req, res) => {
    let filepath = req.url;
    
    // Normalizar rutas (remover doble / y tratar archivos directos como carpeta index.html)
    if (filepath === '/' || filepath.endsWith('/')) {
        filepath += 'index.html';
    } else {
        const parts = filepath.split('/');
        if (parts[parts.length - 1] !== '' && parts[parts.length - 1].split('.')[0] !== '') {
            // Es un archivo, buscar index.html en esa carpeta o devolver 404
            const dirPath = '/' + parts.slice(0, -1).join('/');
            filepath = dirPath + '/index.html';
        }
    }
    
    // Eliminar protocolos
    const cleanPath = filepath.replace(/^http:\/\/localhost[^\/]*/i, '');
    const finalPath = cleanPath.replace(/^(?:file:\/\/)?C:\/\S+/, 'file:///');
    
    serveFile('C:/laragon/www/gta-halperiano/' + finalPath, (err, content) => {
        if (err) {
            if (err.message.includes('Three.js')) {
                res.writeHead(502, {'Content-Type': 'text/plain'});
                res.end('Service Unavailable - ES modules require bundler');
            } else {
                res.writeHead(404, {'Content-Type': 'text/plain'});
                res.end('File Not Found: ' + filepath);
            }
            return;
        }
        
        res.writeHead(200, {
            'Content-Type': 'text/html',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        });
        res.end(content);
    });
});

server.listen(PORT, () => {
    console.log(`🚀 Servidor HTTP listo en http://localhost:${PORT}`);
});
