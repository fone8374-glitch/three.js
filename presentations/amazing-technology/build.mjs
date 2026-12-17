// Builds a single self-contained index.html (three.js bundled + logo inlined).
// Usage: node presentations/amazing-technology/build.mjs   (needs esbuild: npx esbuild or npm i -D esbuild)
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname( fileURLToPath( import.meta.url ) );
const three = resolve( here, '../../build/three.module.js' );

const out = await build( {
	entryPoints: [ resolve( here, 'src/app.js' ) ],
	bundle: true, minify: true, format: 'iife', write: false, target: 'es2020',
	plugins: [ { name: 'three', setup( b ) { b.onResolve( { filter: /^three$/ }, () => ( { path: three } ) ); } } ]
} );

const js = out.outputFiles[ 0 ].text.replace( /<\/script/gi, '<\\/script' );
const logo = 'data:image/webp;base64,' + readFileSync( resolve( here, 'src/bls-logo.webp' ) ).toString( 'base64' );
const html = readFileSync( resolve( here, 'src/index.src.html' ), 'utf8' )
	.replaceAll( '__LOGO__', logo )
	.replace( '<!--APP-->', () => `<script>${js}</script>` );
writeFileSync( resolve( here, 'index.html' ), html );
console.log( 'index.html', ( html.length / 1024 ).toFixed( 0 ), 'KB' );
