// Builds one self-contained HTML file (dist/Unit3-Technology-Presentation.html)
// with the scripts, styles, 3D models and logo all inside it, so it can be
// downloaded and opened offline by double-clicking.
//
//   npm install esbuild
//   node tools/build-single.cjs
//
// (Only the Google fonts load from the Internet; without a connection the page falls back to system fonts.)

const fs = require( 'fs' );
const path = require( 'path' );
const esbuild = require( 'esbuild' );

const root = path.join( __dirname, '..' );
const read = ( p ) => fs.readFileSync( path.join( root, p ), 'utf8' );
const logo = 'data:image/jpeg;base64,' + fs.readFileSync( path.join( root, 'assets/logo.jpg' ) ).toString( 'base64' );

// map the page's import map ("three", "three/addons/…") onto vendor/
const importMap = { name: 'import-map', setup( b ) {
	b.onResolve( { filter: /^three$/ }, () => ( { path: path.join( root, 'vendor/three.module.js' ) } ) );
	b.onResolve( { filter: /^three\/addons\// }, ( a ) => ( { path: path.join( root, 'vendor/addons', a.path.slice( 'three/addons/'.length ) ) } ) );
} };

esbuild.build( {
	entryPoints: [ path.join( root, 'js/main.js' ) ],
	bundle: true,
	format: 'iife',
	write: false,
	legalComments: 'inline',
	target: 'es2020',
	plugins: [ importMap ],
	banner: { js: '/* Unit 3 presentation – single-file build. three.js is MIT licensed (see https://threejs.org). */' }
} ).then( ( result ) => {

let js = result.outputFiles[ 0 ].text.split( 'assets/logo.jpg' ).join( logo ).replace( /<\/script/gi, '<\\/script' );
const css = read( 'style.css' );
let html = read( 'index.html' );
html = html
	.replace( /\s*<script type="importmap">[\s\S]*?<\/script>/, '' )
	.replace( '<link rel="stylesheet" href="style.css">', () => `<style>\n${css}\n</style>` )
	.replace( '<script type="module" src="js/main.js"></script>', () => `<script>\n${js}\n</script>` )
	.split( 'assets/logo.jpg' ).join( logo );

const out = path.join( root, 'dist/Unit3-Technology-Presentation.html' );
fs.mkdirSync( path.dirname( out ), { recursive: true } );
fs.writeFileSync( out, html );
console.log( 'wrote', out, ( fs.statSync( out ).size / 1048576 ).toFixed( 2 ) + ' MB' );

} );
