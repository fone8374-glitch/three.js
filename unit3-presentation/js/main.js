import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { SLIDES } from './slides.js';
import { initAudio, play, speak, setMusic, isMusicOn, setSfx, isSfxOn } from './sfx.js';
import { initGame } from './game.js';

const $ = ( s, r = document ) => r.querySelector( s );
const $$ = ( s, r = document ) => [ ...r.querySelectorAll( s ) ];

// ------------------------------------------------------------------ renderer & scene
const canvas = $( '#scene' );
const renderer = new THREE.WebGLRenderer( { canvas, antialias: true } );
renderer.setPixelRatio( Math.min( window.devicePixelRatio, 2 ) );
renderer.setSize( window.innerWidth, window.innerHeight );
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2( 0x140f26, 0.035 );
const pmrem = new THREE.PMREMGenerator( renderer );
scene.environment = pmrem.fromScene( new RoomEnvironment(), 0.04 ).texture;
scene.environmentIntensity = 0.3;

const camera = new THREE.PerspectiveCamera( 45, window.innerWidth / window.innerHeight, 0.1, 200 );
camera.position.set( 0, 3, 12 );

// gradient sky dome
const sky = new THREE.Mesh(
	new THREE.SphereGeometry( 90, 32, 16 ),
	new THREE.ShaderMaterial( {
		side: THREE.BackSide, depthWrite: false, fog: false,
		uniforms: { top: { value: new THREE.Color( 0x2a1d5c ) }, mid: { value: new THREE.Color( 0x15102a ) }, glow: { value: new THREE.Color( 0xd9531e ) } },
		vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
		fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 glow; varying vec3 vP;
			void main(){ float h = vP.y; vec3 c = mix(mid, top, smoothstep(0.0, 0.8, h));
			c += glow * 0.35 * exp(-abs(h) * 9.0); gl_FragColor = vec4(c, 1.0); }`
	} )
);
scene.add( sky );

// lights
scene.add( new THREE.HemisphereLight( 0xbfd4ff, 0x2a1d3c, 0.55 ) );
const key = new THREE.DirectionalLight( 0xffffff, 1.3 );
key.position.set( 4, 8, 6 );
key.castShadow = true;
key.shadow.mapSize.set( 2048, 2048 );
key.shadow.camera.left = - 6; key.shadow.camera.right = 6; key.shadow.camera.top = 6; key.shadow.camera.bottom = - 6;
key.shadow.bias = - 0.0005;
scene.add( key );
const rimOrange = new THREE.PointLight( 0xff6a2b, 8, 10 );
rimOrange.position.set( - 3, 2.5, - 2 );
scene.add( rimOrange );
const rimTeal = new THREE.PointLight( 0x3ad1e6, 6, 10 );
rimTeal.position.set( 3, 1.5, - 1.5 );
scene.add( rimTeal );

// stage
const stage = new THREE.Group();
scene.add( stage );
const floor = new THREE.Mesh( new THREE.CircleGeometry( 30, 64 ), new THREE.MeshStandardMaterial( { color: 0x120d22, roughness: 0.6, metalness: 0.3 } ) );
floor.rotation.x = - Math.PI / 2;
floor.receiveShadow = true;
stage.add( floor );
const grid = new THREE.GridHelper( 60, 60, 0x3ad1e6, 0x3a2f6b );
grid.material.transparent = true;
grid.material.opacity = 0.25;
grid.position.y = 0.002;
stage.add( grid );
const platform = new THREE.Mesh( new THREE.CylinderGeometry( 1.6, 1.75, 0.18, 64 ), new THREE.MeshStandardMaterial( { color: 0x231b40, metalness: 0.6, roughness: 0.3 } ) );
platform.position.y = 0.09;
platform.receiveShadow = true;
stage.add( platform );
const rings = [];
[ [ 1.68, 0xff6a2b ], [ 2.3, 0x3ad1e6 ], [ 3.0, 0xa86bff ] ].forEach( ( [ r, c ], i ) => {
	const ring = new THREE.Mesh( new THREE.TorusGeometry( r, 0.018, 8, 128 ), new THREE.MeshBasicMaterial( { color: c, toneMapped: false } ) );
	ring.rotation.x = - Math.PI / 2;
	ring.position.y = 0.19 - i * 0.08;
	rings.push( ring );
	stage.add( ring );
} );

// floating particles ("data bits")
const pCount = 1400;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array( pCount * 3 );
const pCol = new Float32Array( pCount * 3 );
const palette = [ new THREE.Color( 0xff7a3d ), new THREE.Color( 0x3ad1e6 ), new THREE.Color( 0xa86bff ), new THREE.Color( 0xffffff ) ];
for ( let i = 0; i < pCount; i ++ ) {
	pPos[ i * 3 ] = ( Math.random() - 0.5 ) * 40;
	pPos[ i * 3 + 1 ] = Math.random() * 14;
	pPos[ i * 3 + 2 ] = ( Math.random() - 0.5 ) * 40;
	palette[ i % 4 ].toArray( pCol, i * 3 );
}
pGeo.setAttribute( 'position', new THREE.BufferAttribute( pPos, 3 ) );
pGeo.setAttribute( 'color', new THREE.BufferAttribute( pCol, 3 ) );
const particles = new THREE.Points( pGeo, new THREE.PointsMaterial( { size: 0.05, vertexColors: true, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false } ) );
scene.add( particles );

// floating holographic word tiles
function wordTexture( text, color ) {
	const c = document.createElement( 'canvas' );
	c.width = 512; c.height = 160;
	const g = c.getContext( '2d' );
	g.fillStyle = 'rgba(20,16,40,0.55)';
	g.strokeStyle = color;
	g.lineWidth = 6;
	g.beginPath(); g.roundRect( 6, 6, 500, 148, 30 ); g.fill(); g.stroke();
	g.fillStyle = '#ffffff';
	g.font = 'bold 64px "Baloo 2", "Segoe UI", sans-serif';
	g.textAlign = 'center'; g.textBaseline = 'middle';
	g.fillText( text, 256, 84 );
	const t = new THREE.CanvasTexture( c );
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
}
const holoWords = [ 'drone', 'app', 'selfie', 'sensor', 'software', 'screen', 'robot', 'memory', 'used to', 'Have you ever…?', 'search engine', 'animation' ];
const holos = holoWords.map( ( w, i ) => {
	const color = [ '#ff7a3d', '#3ad1e6', '#a86bff', '#38d39f' ][ i % 4 ];
	const m = new THREE.Mesh( new THREE.PlaneGeometry( 1.6, 0.5 ), new THREE.MeshBasicMaterial( { map: wordTexture( w, color ), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.85 } ) );
	m.userData = { a: ( i / holoWords.length ) * Math.PI * 2, r: 5.5 + ( i % 3 ) * 0.9, y: 1.2 + ( i % 4 ) * 0.9 };
	scene.add( m );
	return m;
} );

// confetti (instanced)
const CONF = 400;
const confetti = new THREE.InstancedMesh( new THREE.PlaneGeometry( 0.07, 0.12 ), new THREE.MeshBasicMaterial( { side: THREE.DoubleSide, toneMapped: false } ), CONF );
confetti.frustumCulled = false;
const confData = [];
const dummy = new THREE.Object3D();
const confColors = [ 0xff7a3d, 0x3ad1e6, 0xa86bff, 0x38d39f, 0xffc542, 0xffffff ].map( ( c ) => new THREE.Color( c ) );
for ( let i = 0; i < CONF; i ++ ) {
	confData.push( { p: new THREE.Vector3( 0, - 100, 0 ), v: new THREE.Vector3(), r: new THREE.Vector3(), life: 0 } );
	confetti.setColorAt( i, confColors[ i % confColors.length ] );
}
scene.add( confetti );
let confCursor = 0;
function burst( pos = new THREE.Vector3( 0, 2, 0 ), n = 120, power = 1 ) {
	for ( let k = 0; k < n; k ++ ) {
		const d = confData[ confCursor ];
		confCursor = ( confCursor + 1 ) % CONF;
		d.p.copy( pos );
		d.v.set( ( Math.random() - 0.5 ) * 6, 3 + Math.random() * 5, ( Math.random() - 0.5 ) * 6 ).multiplyScalar( power );
		d.r.set( Math.random() * 6, Math.random() * 6, Math.random() * 6 );
		d.life = 2.5 + Math.random();
	}
}

// ------------------------------------------------------------------ models
const loader = new GLTFLoader();
const models = {};
// Models are packed as base64 in models.js (built by blender/pack_models.py) so any static host can serve them.
const b64 = ( str ) => Uint8Array.from( atob( str ), ( c ) => c.charCodeAt( 0 ) ).buffer;
let packed = null;
const load = async ( name ) => {
	packed = packed || await import( '../assets/models/models.js' );
	return new Promise( ( res, rej ) => loader.parse( b64( packed[ name ] ), '', ( g ) => res( g.scene ), rej ) );
};

const robot = { root: null, parts: {}, mood: 'idle', moodUntil: 0, base: 'idle', jump: 0 };
const eyeColors = { idle: 0x3ad1e6, happy: 0x38f0a8, wave: 0x3ad1e6, talk: 0x3ad1e6, think: 0xffc542, puzzled: 0xffc542, sad: 0xff3b5c };

let phoneTex = null;
function drawPhone( emoji, line1, line2 ) {
	if ( ! phoneTex ) return;
	const c = phoneTex.image;
	const g = c.getContext( '2d' );
	const grd = g.createLinearGradient( 0, 0, 0, c.height );
	grd.addColorStop( 0, '#2a1d5c' ); grd.addColorStop( 1, '#d9531e' );
	g.fillStyle = grd; g.fillRect( 0, 0, c.width, c.height );
	g.fillStyle = 'rgba(255,255,255,0.15)';
	for ( let i = 0; i < 6; i ++ ) { g.beginPath(); g.arc( 60 + i * 30, 50, 8, 0, 7 ); g.fill(); }
	g.textAlign = 'center';
	g.font = '200px serif'; g.fillText( emoji, c.width / 2, 400 );
	g.fillStyle = '#fff';
	g.font = 'bold 44px "Baloo 2", sans-serif'; g.fillText( line1, c.width / 2, 560 );
	g.font = '32px "Baloo 2", sans-serif'; g.fillText( line2, c.width / 2, 620 );
	phoneTex.needsUpdate = true;
}

async function loadModels() {
	const [ r, d, p, l ] = await Promise.all( [ 'robot', 'drone', 'phone', 'logo3d' ].map( load ) );
	r.traverse( ( o ) => { if ( o.isMesh ) { o.castShadow = true; o.receiveShadow = true; } } );
	r.position.y = 0.18;
	robot.root = r;
	[ 'HeadPivot', 'ArmL', 'ArmR', 'EyeL', 'EyeR', 'Mouth', 'AntennaBall' ].forEach( ( n ) => robot.parts[ n ] = r.getObjectByName( n ) );
	robot.eyeMat = robot.parts.EyeL.material;
	scene.add( r );

	d.traverse( ( o ) => { if ( o.isMesh ) o.castShadow = true; } );
	d.scale.setScalar( 0.9 );
	d.position.set( 3, 3, 0 );
	models.drone = d;
	models.rotors = [ 0, 1, 2, 3 ].map( ( i ) => d.getObjectByName( 'Rotor' + i ) );
	scene.add( d );

	p.scale.setScalar( 1.1 );
	p.position.set( - 2.6, 1.7, 0.4 );
	const screen = p.getObjectByName( 'Screen' );
	const c = document.createElement( 'canvas' );
	c.width = 440; c.height = 920;
	phoneTex = new THREE.CanvasTexture( c );
	phoneTex.colorSpace = THREE.SRGBColorSpace;
	phoneTex.flipY = false;
	screen.material = new THREE.MeshBasicMaterial( { map: phoneTex, toneMapped: false } );
	models.phone = p;
	scene.add( p );
	drawPhone( '📱', 'Unit 3', 'Technology' );

	l.scale.setScalar( 0.85 );
	l.position.set( 0, 4.3, - 2.5 );
	l.traverse( ( o ) => { if ( o.isMesh ) o.castShadow = true; } );
	models.logo = l;
	scene.add( l );
}

// ------------------------------------------------------------------ game orbs
const orbGroup = new THREE.Group();
scene.add( orbGroup );
const orbMats = { off: new THREE.MeshStandardMaterial( { color: 0x3a2f6b, emissive: 0x15102a, roughness: 0.3 } ), ok: new THREE.MeshStandardMaterial( { color: 0x38f0a8, emissive: 0x38f0a8, emissiveIntensity: 2 } ), bad: new THREE.MeshStandardMaterial( { color: 0xff3b5c, emissive: 0xff3b5c, emissiveIntensity: 1.5 } ), now: new THREE.MeshStandardMaterial( { color: 0xffc542, emissive: 0xffc542, emissiveIntensity: 1.5 } ) };
const orbs = [];
for ( let i = 0; i < 20; i ++ ) {
	const a = Math.PI * ( 0.1 + 0.8 * ( i / 19 ) );
	const o = new THREE.Mesh( new THREE.IcosahedronGeometry( 0.12, 2 ), orbMats.off );
	o.position.set( Math.cos( a ) * 2.4, 0.5 + Math.sin( a ) * 2.6, - 0.6 );
	o.userData.base = o.position.y;
	orbGroup.add( o );
	orbs.push( o );
}
orbGroup.visible = false;

// ------------------------------------------------------------------ camera shots
const SHOTS = {
	intro: { pos: [ 0, 6, 16 ], target: [ 0, 2.5, 0 ] },
	title: { pos: [ 0.6, 2.9, 8.4 ], target: [ 0, 2.4, 0 ] },
	overview: { pos: [ 5, 3.4, 8.5 ], target: [ 0, 1.6, 0 ] },
	phone: { pos: [ - 0.6, 2.2, 4.6 ], target: [ - 1.8, 1.6, 0.4 ] },
	drone: { pos: [ 4.6, 3.6, 5.2 ], target: [ 2.2, 2.6, 0.4 ] },
	robotClose: { pos: [ 1.1, 2.0, 3.8 ], target: [ 0, 1.6, 0 ] },
	robotLeft: { pos: [ - 3.2, 2.4, 5.4 ], target: [ 0, 1.4, 0 ] },
	game: { pos: [ 0, 2.2, 6.4 ], target: [ 0, 1.7, 0 ] }
};
let shot = 'intro';
const camTarget = new THREE.Vector3( 0, 2.5, 0 );
const camGoal = { pos: new THREE.Vector3( ...SHOTS.intro.pos ), target: new THREE.Vector3( ...SHOTS.intro.target ) };
let layout = 'slides'; // 'slides' | 'game' | 'none'
const viewShift = { x: 0, y: 0, tx: 0, ty: 0 };

function setShot( name ) {
	shot = name;
	camGoal.pos.set( ...SHOTS[ name ].pos );
	camGoal.target.set( ...SHOTS[ name ].target );
}
function setLayout( l ) { layout = l; computeShift(); }
function computeShift() {
	const wide = window.innerWidth > 900;
	if ( layout === 'slides' ) { viewShift.tx = wide ? 0.21 : 0; viewShift.ty = wide ? 0 : 0.2; } else if ( layout === 'game' ) { viewShift.tx = 0; viewShift.ty = wide ? 0.2 : 0.27; } else { viewShift.tx = 0; viewShift.ty = 0; }
}

// pointer parallax
const pointer = new THREE.Vector2();
window.addEventListener( 'pointermove', ( e ) => { pointer.set( e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5 ); } );

// ------------------------------------------------------------------ post-processing
const composer = new EffectComposer( renderer );
composer.addPass( new RenderPass( scene, camera ) );
const bloom = new UnrealBloomPass( new THREE.Vector2( window.innerWidth, window.innerHeight ), 0.45, 0.4, 0.97 );
composer.addPass( bloom );
composer.addPass( new OutputPass() );

function onResize() {
	const w = window.innerWidth, h = window.innerHeight;
	camera.aspect = w / h;
	camera.updateProjectionMatrix();
	renderer.setSize( w, h );
	composer.setSize( w, h );
	computeShift();
}
window.addEventListener( 'resize', onResize );

// ------------------------------------------------------------------ robot behaviour
function robotMood( m, dur = 0 ) {
	if ( dur ) { robot.mood = m; robot.moodUntil = performance.now() + dur * 1000; } else { robot.base = m; robot.mood = m; robot.moodUntil = 0; }
	if ( m === 'happy' ) robot.jump = 1;
	if ( m === 'happy' || m === 'wave' ) play( 'robot' );
}
let shake = 0;
const world = {
	setShot, setLayout, robotMood, burst: ( n, p ) => burst( new THREE.Vector3( 0, 2.2, 0.3 ), n, p ),
	shake: () => { shake = 0.35; },
	showOrbs: ( v ) => { orbGroup.visible = v; },
	setOrbs: ( states ) => orbs.forEach( ( o, i ) => { o.material = orbMats[ states[ i ] || 'off' ]; } ),
	drawPhone
};

const clock = new THREE.Timer();
const tmp = new THREE.Vector3();
const lerp = THREE.MathUtils.lerp;

function animate() {
	clock.update();
	const dt = Math.min( clock.getDelta(), 0.05 );
	const t = clock.getElapsed();

	// camera
	const k = 1 - Math.pow( 0.04, dt );
	camera.position.lerp( tmp.copy( camGoal.pos ).add( new THREE.Vector3( pointer.x * 0.6, - pointer.y * 0.3, 0 ) ), k );
	camTarget.lerp( camGoal.target, k );
	if ( shake > 0 ) { shake -= dt; camera.position.x += ( Math.random() - 0.5 ) * shake * 0.3; camera.position.y += ( Math.random() - 0.5 ) * shake * 0.3; }
	camera.lookAt( camTarget );
	viewShift.x = lerp( viewShift.x, viewShift.tx, k );
	viewShift.y = lerp( viewShift.y, viewShift.ty, k );
	const w = window.innerWidth, h = window.innerHeight;
	camera.setViewOffset( w, h, w * viewShift.x, h * viewShift.y, w, h );

	// stage
	rings.forEach( ( r, i ) => { r.rotation.z = t * ( i % 2 ? - 0.2 : 0.3 ); r.material.opacity = 1; } );
	particles.rotation.y = t * 0.02;
	const pa = pGeo.attributes.position;
	for ( let i = 0; i < pCount; i += 7 ) { pa.array[ i * 3 + 1 ] = ( pa.array[ i * 3 + 1 ] + dt * 0.3 ) % 14; }
	pa.needsUpdate = true;
	holos.forEach( ( m, i ) => {
		const u = m.userData;
		const a = u.a + t * 0.05;
		m.position.set( Math.cos( a ) * u.r * 1.2, u.y + Math.sin( t + i ) * 0.15, - 4.5 - Math.abs( Math.sin( a ) ) * u.r * 0.6 );
		m.lookAt( camera.position );
		m.material.opacity = layout === 'game' ? 0.2 : 0.7;
	} );

	// robot
	if ( robot.root ) {
		const R = robot.root, P = robot.parts;
		if ( robot.moodUntil && performance.now() > robot.moodUntil ) { robot.mood = robot.base; robot.moodUntil = 0; }
		const m = robot.mood;
		robot.jump = Math.max( 0, robot.jump - dt * 1.4 );
		R.position.y = 0.18 + Math.sin( t * 2 ) * 0.03 + Math.sin( robot.jump * Math.PI ) * 0.5 * ( robot.jump > 0 ? 1 : 0 );
		const face = Math.atan2( camera.position.x - R.position.x, camera.position.z - R.position.z );
		R.rotation.y = lerp( R.rotation.y, face * 0.8, k * 0.6 );
		if ( m === 'sad' ) R.rotation.y += Math.sin( t * 20 ) * 0.01;

		let headX = Math.sin( t * 0.7 ) * 0.05, headZ = Math.sin( t * 0.5 ) * 0.04, headY = Math.sin( t * 0.4 ) * 0.2;
		let armL = 0.1, armR = - 0.1, armLx = 0, armRx = 0;
		if ( m === 'wave' ) { armR = 2.6 + Math.sin( t * 9 ) * 0.35; headZ = - 0.1; }
		if ( m === 'happy' ) { armL = - 2.4 - Math.sin( t * 10 ) * 0.2; armR = 2.4 + Math.sin( t * 10 ) * 0.2; headX = - 0.15; }
		if ( m === 'talk' ) { armL = - 0.3 - Math.sin( t * 3 ) * 0.25; armR = 0.3 + Math.sin( t * 3 + 1 ) * 0.25; armRx = - 0.4; }
		if ( m === 'think' || m === 'puzzled' ) { headZ = 0.28; armRx = - 1.6; armR = 0.6; headY = 0.15; }
		if ( m === 'sad' ) { headX = 0.35; armL = 0.05; armR = - 0.05; headY = 0; }
		P.HeadPivot.rotation.x = lerp( P.HeadPivot.rotation.x, headX, k );
		P.HeadPivot.rotation.z = lerp( P.HeadPivot.rotation.z, headZ, k );
		P.HeadPivot.rotation.y = lerp( P.HeadPivot.rotation.y, headY, k * 0.5 );
		P.ArmL.rotation.z = lerp( P.ArmL.rotation.z, armL, k * 1.5 );
		P.ArmR.rotation.z = lerp( P.ArmR.rotation.z, armR, k * 1.5 );
		P.ArmL.rotation.x = lerp( P.ArmL.rotation.x, armLx, k );
		P.ArmR.rotation.x = lerp( P.ArmR.rotation.x, armRx, k );
		const blink = ( t % 3.7 ) < 0.12 ? 0.1 : 1;
		P.EyeL.scale.y = P.EyeR.scale.y = m === 'happy' ? 0.55 : blink;
		P.Mouth.scale.y = m === 'talk' ? 1 + Math.abs( Math.sin( t * 14 ) ) * 4 : ( m === 'happy' ? 3 : 1 );
		P.Mouth.scale.x = m === 'sad' ? 0.6 : 1;
		robot.eyeMat.emissive.lerp( new THREE.Color( eyeColors[ m ] || eyeColors.idle ), k * 2 );
		P.AntennaBall.scale.setScalar( 1 + Math.sin( t * 6 ) * 0.15 );
	}

	// drone
	if ( models.drone ) {
		models.rotors.forEach( ( r, i ) => r.rotation.y += dt * ( i % 2 ? 40 : - 40 ) );
		const d = models.drone;
		if ( shot === 'drone' ) tmp.set( 2.3, 2.7 + Math.sin( t * 2 ) * 0.1, 0.4 );
		else tmp.set( Math.cos( t * 0.35 ) * 4.2, 3.4 + Math.sin( t * 0.9 ) * 0.4, Math.sin( t * 0.35 ) * 3 - 1.5 );
		d.position.lerp( tmp, k * 0.8 );
		d.rotation.y = shot === 'drone' ? lerp( d.rotation.y, - 0.6, k ) : - t * 0.35;
		d.rotation.z = Math.sin( t * 1.3 ) * 0.06;
	}
	if ( models.phone ) {
		const p = models.phone;
		p.position.y = 1.7 + Math.sin( t * 1.1 ) * 0.1;
		p.rotation.y = shot === 'phone' ? lerp( p.rotation.y, 0.5, k ) : Math.sin( t * 0.4 ) * 0.5 + 0.3;
		p.visible = layout !== 'game';
	}
	if ( models.logo ) {
		models.logo.position.y = ( layout === 'game' ? 4.6 : 4.3 ) + Math.sin( t * 0.8 ) * 0.1;
		models.logo.rotation.y = Math.sin( t * 0.5 ) * 0.35;
	}

	// orbs
	if ( orbGroup.visible ) orbs.forEach( ( o, i ) => { o.position.y = o.userData.base + Math.sin( t * 2 + i * 0.5 ) * 0.04; o.rotation.y = t + i; } );

	// confetti
	for ( let i = 0; i < CONF; i ++ ) {
		const d = confData[ i ];
		if ( d.life > 0 ) {
			d.life -= dt;
			d.v.y -= 6 * dt;
			d.v.multiplyScalar( 1 - dt * 1.2 );
			d.p.addScaledVector( d.v, dt );
			d.r.addScalar( dt * 4 );
			if ( d.p.y < 0.02 ) { d.p.y = 0.02; d.v.set( 0, 0, 0 ); }
		} else d.p.y = - 100;
		dummy.position.copy( d.p );
		dummy.rotation.set( d.r.x, d.r.y, d.r.z );
		dummy.updateMatrix();
		confetti.setMatrixAt( i, dummy.matrix );
	}
	confetti.instanceMatrix.needsUpdate = true;

	composer.render();
	requestAnimationFrame( animate );
}

// ------------------------------------------------------------------ slides UI
let current = 0;
const panel = $( '#panel' );
const inner = $( '#panelInner' );

function renderDots() {
	$( '#dots' ).innerHTML = SLIDES.map( ( s, i ) => `<button class="dot${i === current ? ' on' : ''}" data-i="${i}" title="${s.title || s.tag}"></button>` ).join( '' );
}

function goTo( i, silent = false ) {
	if ( i < 0 || i >= SLIDES.length ) return;
	current = i;
	const s = SLIDES[ i ];
	panel.classList.remove( 'in' );
	void panel.offsetWidth;
	$( '#slideTag' ).textContent = s.tag;
	$( '#slideTitle' ).textContent = s.title || '';
	$( '#slideTitle' ).style.display = s.title ? '' : 'none';
	inner.innerHTML = s.html;
	inner.scrollTop = 0;
	panel.classList.toggle( 'hero', i === 0 );
	panel.classList.add( 'in' );
	$( '#count' ).textContent = `${i + 1} / ${SLIDES.length}`;
	$( '#bar' ).style.width = `${( ( i + 1 ) / SLIDES.length ) * 100}%`;
	$( '#prev' ).disabled = i === 0;
	$( '#next' ).disabled = i === SLIDES.length - 1;
	renderDots();
	setShot( s.shot );
	robotMood( s.mood );
	const em = ( s.html.match( /\p{Extended_Pictographic}/u ) || [ '🤖' ] )[ 0 ];
	drawPhone( em, s.tag, s.title ? s.title.slice( 0, 18 ) : 'Unit 3' );
	if ( ! silent ) play( 'whoosh' );
	const launch = $( '#launchGame', inner );
	if ( launch ) launch.addEventListener( 'click', () => game.open() );
}

function markPick( btn, groupEl, okSel ) {
	if ( groupEl.classList.contains( 'done' ) ) return;
	groupEl.classList.add( 'done' );
	const ok = btn.dataset.ok === '1';
	btn.classList.add( ok ? 'right' : 'wrong' );
	if ( ! ok ) $$( okSel, groupEl ).forEach( ( b ) => b.dataset.ok === '1' && b.classList.add( 'right' ) );
	if ( ok ) { play( 'correct' ); robotMood( 'happy', 1.5 ); burst( new THREE.Vector3( 0, 2.2, 0.3 ), 60, 0.8 ); } else { play( 'wrong' ); robotMood( 'sad', 1.5 ); }
}

const built = [ null, null ];
inner.addEventListener( 'click', ( e ) => {
	const el = e.target.closest( 'button, [data-say], .spoil, summary' );
	if ( ! el ) return;
	if ( el.classList.contains( 'flip' ) ) {
		el.classList.toggle( 'flipped' );
		play( 'flip' );
		speak( el.dataset.say );
		return;
	}
	if ( el.classList.contains( 'pick' ) ) return markPick( el, el.closest( '.picks' ), '.pick' );
	if ( el.classList.contains( 'toggle' ) ) return markPick( el, el.closest( '.tog' ), '.toggle' );
	if ( el.classList.contains( 'reveal' ) ) {
		$( '#' + el.dataset.target ).classList.add( 'show' );
		el.disabled = true;
		play( 'power' );
		robotMood( 'happy', 1.5 );
		return;
	}
	if ( el.classList.contains( 'spoil' ) ) { el.classList.add( 'show' ); play( 'pop' ); return; }
	if ( el.classList.contains( 'tab' ) ) {
		$$( '.tab', inner ).forEach( ( b ) => b.classList.toggle( 'on', b === el ) );
		$$( '.pane', inner ).forEach( ( p, i ) => p.classList.toggle( 'on', i === + el.dataset.tab ) );
		play( 'click' );
		robotMood( 'talk', 2 );
		return;
	}
	if ( el.parentElement && el.parentElement.dataset.col !== undefined ) {
		const col = + el.parentElement.dataset.col;
		$$( 'button', el.parentElement ).forEach( ( b ) => b.classList.toggle( 'on', b === el ) );
		built[ col ] = el.textContent;
		const sentence = `Have you ever ${built[ 0 ] || '…'} ${built[ 1 ] || '…?'}`;
		$( '#built' ).textContent = sentence;
		play( 'pop' );
		if ( built[ 0 ] && built[ 1 ] ) { speak( sentence ); robotMood( 'talk', 2.5 ); $( '#built' ).classList.add( 'ok' ); }
		return;
	}
	if ( el.classList.contains( 'word' ) ) { el.classList.add( 'seen', el.dataset.s ); speak( el.dataset.say ); play( 'pop' ); return; }
	if ( el.dataset.say ) { speak( el.dataset.say ); play( 'click' ); robotMood( 'talk', 3 ); }
} );

$( '#prev' ).addEventListener( 'click', () => goTo( current - 1 ) );
$( '#next' ).addEventListener( 'click', () => goTo( current + 1 ) );
$( '#dots' ).addEventListener( 'click', ( e ) => { const d = e.target.closest( '.dot' ); if ( d ) goTo( + d.dataset.i ); } );

window.addEventListener( 'keydown', ( e ) => {
	if ( document.body.classList.contains( 'gaming' ) || ! document.body.classList.contains( 'started' ) ) return;
	if ( e.key === 'ArrowRight' || e.key === 'PageDown' ) goTo( current + 1 );
	if ( e.key === 'ArrowLeft' || e.key === 'PageUp' ) goTo( current - 1 );
	if ( e.key === 'Home' ) goTo( 0 );
	if ( e.key === 'End' ) goTo( SLIDES.length - 1 );
} );

let touchX = null;
panel.addEventListener( 'touchstart', ( e ) => { touchX = e.touches[ 0 ].clientX; }, { passive: true } );
panel.addEventListener( 'touchend', ( e ) => {
	if ( touchX === null ) return;
	const dx = e.changedTouches[ 0 ].clientX - touchX;
	if ( Math.abs( dx ) > 70 ) goTo( current + ( dx < 0 ? 1 : - 1 ) );
	touchX = null;
} );

// toolbar
function syncToggles() {
	$( '#btnSfx' ).classList.toggle( 'off', ! isSfxOn() );
	$( '#btnMusic' ).classList.toggle( 'off', ! isMusicOn() );
}
$( '#btnSfx' ).addEventListener( 'click', () => { setSfx( ! isSfxOn() ); syncToggles(); play( 'click' ); } );
$( '#btnMusic' ).addEventListener( 'click', () => { setMusic( ! isMusicOn() ); syncToggles(); } );
$( '#btnFull' ).addEventListener( 'click', () => { if ( document.fullscreenElement ) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); } );
$( '#btnGame' ).addEventListener( 'click', () => game.open() );
document.addEventListener( 'mouseover', ( e ) => { if ( e.target.closest && e.target.closest( '.pick, .toggle, .cta, .lvl, .ans-btn' ) ) play( 'hover' ); } );

// ------------------------------------------------------------------ boot
const game = initGame( world, {
	onClose: () => { document.body.classList.remove( 'gaming' ); setLayout( 'slides' ); goTo( current, true ); }
} );

$( '#startBtn' ).addEventListener( 'click', () => {
	initAudio();
	setMusic( true );
	syncToggles();
	play( 'start' );
	document.body.classList.add( 'started' );
	setLayout( 'slides' );
	goTo( 0, true );
	robotMood( 'wave' );
	setTimeout( () => burst( new THREE.Vector3( 0, 3.5, 0 ), 200, 1.1 ), 500 );
} );
$( '#startGameBtn' ).addEventListener( 'click', () => {
	$( '#startBtn' ).click();
	setTimeout( () => game.open(), 300 );
} );

setLayout( 'none' );
setShot( 'intro' );
animate();
loadModels().then( () => {
	document.body.classList.add( 'loaded' );
	robotMood( 'wave' );
} ).catch( ( err ) => {
	console.error( err );
	$( '#loadMsg' ).textContent = 'Could not load 3D models. Please open this page through a web server.';
} );
