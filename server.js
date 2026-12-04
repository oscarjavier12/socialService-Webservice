const express = require('express');
const path = require('path');

const dir = path.join(__dirname, 'dist/servicesocial-WebSite/browser');
const app = express();

app.use(express.static(dir));
// Rutas sin archivo (p. ej. /editar-programas/internas/123): app cliente
app.use((_req, res) => res.sendFile(path.join(dir, 'index.csr.html')));

app.listen(4200, '0.0.0.0', () => console.log('Front en :4200'));

