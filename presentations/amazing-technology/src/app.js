import * as THREE from 'three';
import { EffectComposer } from '../../../examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../../../examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../../../examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../../../examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from '../../../examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from '../../../examples/jsm/geometries/RoundedBoxGeometry.js';

{
// ---------------------------------------------------------------- basics
const COL = { cyan: '#2ee6ff', violet: '#8b7bff', white: '#e8f6ff', orange: '#d74915', gold: '#f3c77a', bg: '#04070d' };
const reduce = matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
const $ = ( s, r = document ) => r.querySelector( s );
const $$ = ( s, r = document ) => [ ...r.querySelectorAll( s ) ];

const canvas = $( '#gl' );
const renderer = new THREE.WebGLRenderer( { canvas, antialias: true, powerPreference: 'high-performance' } );
renderer.setPixelRatio( Math.min( devicePixelRatio, 2 ) );
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color( COL.bg );
scene.fog = new THREE.FogExp2( COL.bg, 0.024 );
const camera = new THREE.PerspectiveCamera( 40, 1, 0.1, 600 );

const pmrem = new THREE.PMREMGenerator( renderer );
scene.environment = pmrem.fromScene( new RoomEnvironment(), 0.04 ).texture;
scene.environmentIntensity = 0.55;
scene.add( new THREE.HemisphereLight( 0x5fd8ff, 0x070b14, 0.7 ) );
const sun = new THREE.DirectionalLight( 0xffffff, 1.6 );
sun.position.set( 6, 12, 9 );
scene.add( sun );

const composer = new EffectComposer( renderer );
composer.addPass( new RenderPass( scene, camera ) );
const bloom = new UnrealBloomPass( new THREE.Vector2( 1, 1 ), 0.4, 0.42, 0.75 );
composer.addPass( bloom );
composer.addPass( new OutputPass() );

// ---------------------------------------------------------------- helpers
const col = ( c, k = 1 ) => new THREE.Color( c ).multiplyScalar( k );
const glow = ( c, k = 1, o = {} ) => new THREE.MeshBasicMaterial( { color: col( c, k * 0.72 ), toneMapped: false, ...o } );
const lineMat = ( c, k = 1, opacity = 1 ) => new THREE.LineBasicMaterial( { color: col( c, k * 0.8 ), transparent: opacity < 1, opacity, toneMapped: false, depthWrite: opacity >= 1 } );
const edges = ( geo, c, k = 1.4, op = 1, ang = 20 ) => new THREE.LineSegments( new THREE.EdgesGeometry( geo, ang ), lineMat( c, k, op ) );
const metal = ( c = '#121b2c', m = 0.85, r = 0.3, o = {} ) => new THREE.MeshStandardMaterial( { color: c, metalness: m, roughness: r, ...o } );
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow( - 2 * t + 2, 3 ) / 2;
const easeOut = t => 1 - Math.pow( 1 - t, 3 );
const at = ( o, p ) => { o.position.copy( p ); return o; };
const damp = ( a, b, k, dt ) => a + ( b - a ) * ( 1 - Math.exp( - k * dt ) );
const rand = ( a, b ) => a + Math.random() * ( b - a );

function ring( r, c, k = 1, op = 1, seg = 128, plane = 'xz' ) {

	const pts = [];
	for ( let i = 0; i <= seg; i ++ ) {

		const a = i / seg * Math.PI * 2;
		pts.push( plane === 'xz' ? new THREE.Vector3( Math.cos( a ) * r, 0, Math.sin( a ) * r ) : new THREE.Vector3( Math.cos( a ) * r, Math.sin( a ) * r, 0 ) );

	}

	return new THREE.Line( new THREE.BufferGeometry().setFromPoints( pts ), lineMat( c, k, op ) );

}

function dashedRing( r, c, k = 1, op = 1, dash = 0.2, gap = 0.15 ) {

	const l = ring( r, c, k, op, 160 );
	l.material = new THREE.LineDashedMaterial( { color: col( c, k ), dashSize: dash, gapSize: gap, transparent: true, opacity: op, toneMapped: false } );
	l.computeLineDistances();
	return l;

}

function cylBetween( a, b, r, mat ) {

	const d = new THREE.Vector3().subVectors( b, a );
	const m = new THREE.Mesh( new THREE.CylinderGeometry( r, r, d.length(), 10 ), mat );
	m.position.copy( a ).addScaledVector( d, 0.5 );
	m.quaternion.setFromUnitVectors( new THREE.Vector3( 0, 1, 0 ), d.normalize() );
	return m;

}

// soft round sprite for particles
const dotTex = ( () => {

	const c = document.createElement( 'canvas' );
	c.width = c.height = 64;
	const x = c.getContext( '2d' );
	const g = x.createRadialGradient( 32, 32, 0, 32, 32, 32 );
	g.addColorStop( 0, 'rgba(255,255,255,1)' );
	g.addColorStop( 0.25, 'rgba(255,255,255,.75)' );
	g.addColorStop( 1, 'rgba(255,255,255,0)' );
	x.fillStyle = g;
	x.fillRect( 0, 0, 64, 64 );
	const t = new THREE.CanvasTexture( c );
	t.colorSpace = THREE.SRGBColorSpace;
	return t;

} )();

// fading shader for beams / holograms (alpha falls off along local y)
function beamMat( c, k = 1.5, op = 0.5, up = true ) {

	return new THREE.ShaderMaterial( {
		uniforms: { uC: { value: col( c, k * 0.75 ) }, uO: { value: op } },
		vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
		fragmentShader: `uniform vec3 uC; uniform float uO; varying vec2 vUv; void main(){ float a=${up ? '1.-vUv.y' : 'vUv.y'}; a=pow(a,1.6)*uO; gl_FragColor=vec4(uC*a,a); }`,
		transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false
	} );

}

// text on a canvas -> texture
function textTex( draw, w = 512, h = 512 ) {

	const c = document.createElement( 'canvas' );
	c.width = w; c.height = h;
	draw( c.getContext( '2d' ), w, h );
	const t = new THREE.CanvasTexture( c );
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;

}

// ---------------------------------------------------------------- tweens
const tweens = [];
function tween( d, fn, e = ease ) {

	return new Promise( res => tweens.push( { t: 0, d: reduce ? Math.min( d, 0.25 ) : Math.max( d, 0.001 ), fn, e, res } ) );

}

const wait = s => tween( s, () => {} );

// ---------------------------------------------------------------- environment
const MID = 105;
{ // stars

	const n = 3200, p = new Float32Array( n * 3 ), c = new Float32Array( n * 3 );
	for ( let i = 0; i < n; i ++ ) {

		const v = new THREE.Vector3().randomDirection().multiplyScalar( rand( 140, 260 ) );
		v.y = Math.abs( v.y ) * 0.9 - 20;
		p.set( [ v.x + MID, v.y, v.z ], i * 3 );
		const cc = new THREE.Color( Math.random() < 0.15 ? COL.violet : Math.random() < 0.3 ? COL.cyan : '#ffffff' ).multiplyScalar( rand( 0.4, 1.3 ) );
		c.set( [ cc.r, cc.g, cc.b ], i * 3 );

	}

	const g = new THREE.BufferGeometry();
	g.setAttribute( 'position', new THREE.BufferAttribute( p, 3 ) );
	g.setAttribute( 'color', new THREE.BufferAttribute( c, 3 ) );
	scene.add( new THREE.Points( g, new THREE.PointsMaterial( { size: 1.1, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false } ) ) );

}

const gridU = { uC: { value: col( COL.cyan, 1 ) }, uCam: { value: new THREE.Vector3() } };
{ // infinite-looking grid floor

	const m = new THREE.ShaderMaterial( {
		uniforms: gridU,
		vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
		fragmentShader: `uniform vec3 uC; uniform vec3 uCam; varying vec3 vW;
			float ln(float x,float w){ float d=abs(fract(x-.5)-.5)/fwidth(x); return 1.-min(d/w,1.); }
			void main(){ vec2 g=vW.xz/2.; float l=max(ln(g.x,.8),ln(g.y,.8)); vec2 G=vW.xz/10.; float L=max(ln(G.x,1.1),ln(G.y,1.1));
			float f=exp(-length(vW.xz-uCam.xz)*.04); float a=(l*.09+L*.28)*f; gl_FragColor=vec4(uC*a,a); }`,
		transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false
	} );
	const p = new THREE.Mesh( new THREE.PlaneGeometry( 700, 400 ), m );
	p.rotation.x = - Math.PI / 2;
	p.position.set( MID, - 4.2, - 40 );
	scene.add( p );

}

const dust = ( () => { // drifting motes

	const n = 900, p = new Float32Array( n * 3 );
	for ( let i = 0; i < n; i ++ ) p.set( [ rand( - 30, 250 ), rand( - 4, 14 ), rand( - 40, 20 ) ], i * 3 );
	const g = new THREE.BufferGeometry();
	g.setAttribute( 'position', new THREE.BufferAttribute( p, 3 ) );
	const pts = new THREE.Points( g, new THREE.PointsMaterial( { size: 0.09, color: col( COL.cyan, 1.2 ), map: dotTex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false } ) );
	scene.add( pts );
	return pts;

} )();

// ---------------------------------------------------------------- fireworks / particle bursts
const FW = ( () => {

	const N = 5000;
	const pos = new Float32Array( N * 3 ).fill( - 999 ), colr = new Float32Array( N * 3 ), base = new Float32Array( N * 3 );
	const vel = new Float32Array( N * 3 ), life = new Float32Array( N ), maxL = new Float32Array( N );
	const g = new THREE.BufferGeometry();
	g.setAttribute( 'position', new THREE.BufferAttribute( pos, 3 ) );
	g.setAttribute( 'color', new THREE.BufferAttribute( colr, 3 ) );
	const pts = new THREE.Points( g, new THREE.PointsMaterial( { size: 0.16, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false } ) );
	pts.frustumCulled = false;
	scene.add( pts );
	let head = 0;
	return {
		burst( at, n = 180, palette = [ COL.cyan, COL.violet, COL.gold, COL.orange ], speed = 4.5 ) {

			const pc = new THREE.Color( palette[ Math.floor( Math.random() * palette.length ) ] );
			for ( let i = 0; i < n; i ++ ) {

				const j = head; head = ( head + 1 ) % N;
				const d = new THREE.Vector3().randomDirection().multiplyScalar( speed * rand( 0.55, 1 ) );
				pos.set( [ at.x, at.y, at.z ], j * 3 );
				vel.set( [ d.x, d.y, d.z ], j * 3 );
				const c = Math.random() < 0.15 ? new THREE.Color( '#ffffff' ) : pc;
				base.set( [ c.r * 1.6, c.g * 1.6, c.b * 1.6 ], j * 3 );
				life[ j ] = maxL[ j ] = rand( 1.1, 2.1 );

			}

		},
		update( dt ) {

			for ( let j = 0; j < N; j ++ ) {

				if ( life[ j ] <= 0 ) continue;
				life[ j ] -= dt;
				const k = Math.max( life[ j ] / maxL[ j ], 0 );
				for ( let a = 0; a < 3; a ++ ) {

					vel[ j * 3 + a ] *= 1 - 1.4 * dt;
					pos[ j * 3 + a ] += vel[ j * 3 + a ] * dt;
					colr[ j * 3 + a ] = base[ j * 3 + a ] * k * k;

				}

				vel[ j * 3 + 1 ] -= 1.6 * dt;
				if ( life[ j ] <= 0 ) pos[ j * 3 + 1 ] = - 999;

			}

			g.attributes.position.needsUpdate = true;
			g.attributes.color.needsUpdate = true;

		}
	};

} )();

// ---------------------------------------------------------------- shared models
const logoImg = $( '#logo img' );
const logoTex = new THREE.Texture( logoImg );
logoTex.colorSpace = THREE.SRGBColorSpace;
const markLogo = () => { logoTex.needsUpdate = true; };
if ( logoImg.complete ) markLogo(); else logoImg.addEventListener( 'load', markLogo );

// The BLS emblem: three orange diamonds (B bottom-left, L top, S bottom-right)
function makeEmblem( size = 1.5 ) {

	const g = new THREE.Group();
	const h = size / Math.SQRT2, gap = size * 0.09;
	const orange = new THREE.MeshPhysicalMaterial( { color: COL.orange, metalness: 0.35, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15, emissive: col( COL.orange, 0.05 ) } );
	const gold = metal( COL.gold, 1, 0.22 );
	const geo = new RoundedBoxGeometry( size, size, size * 0.34, 5, size * 0.07 );
	const items = [ [ 'B', - h - gap, - gap ], [ 'L', 0, h + gap * 0.6 ], [ 'S', h + gap, - gap ] ];
	const cubes = items.map( ( [ L, x, y ] ) => {

		const face = new THREE.MeshPhysicalMaterial( {
			map: textTex( ( c, w ) => {

				c.fillStyle = COL.orange; c.fillRect( 0, 0, w, w );
				c.translate( w / 2, w / 2 ); c.rotate( Math.PI / 4 );
				c.fillStyle = '#fff';
				c.font = `600 ${w * 0.52}px Georgia, "Times New Roman", serif`;
				c.textAlign = 'center'; c.textBaseline = 'middle';
				c.fillText( L, 0, w * 0.03 );

			} ), metalness: 0.3, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12
		} );
		const m = new THREE.Mesh( geo, [ orange, orange, orange, orange, face, orange ] );
		m.rotation.z = Math.PI / 4;
		const holder = new THREE.Group();
		holder.position.set( x, y, 0 );
		holder.add( m );
		const rim = edges( new THREE.BoxGeometry( size * 1.02, size * 1.02, size * 0.36 ), COL.gold, 1.2, 0.35 );
		rim.rotation.z = Math.PI / 4;
		holder.add( rim );
		holder.userData.home = holder.position.clone();
		g.add( holder );
		return holder;

	} );
	// thin golden halo ring behind
	const halo = new THREE.Mesh( new THREE.TorusGeometry( size * 1.9, size * 0.012, 8, 160 ), gold );
	halo.position.z = - size * 0.4;
	halo.position.y = h * 0.35;
	g.add( halo );
	return { g, cubes, halo };

}

function makeCar() {

	const g = new THREE.Group();
	const s = new THREE.Shape();
	s.moveTo( - 2.3, 0 ); s.lineTo( 2.3, 0 ); s.lineTo( 2.05, 0.42 ); s.lineTo( - 2.05, 0.42 ); s.closePath();
	const bodyGeo = new THREE.ExtrudeGeometry( s, { depth: 1.7, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 } );
	bodyGeo.translate( 0, 0, - 0.85 );
	g.add( new THREE.Mesh( bodyGeo, metal( '#131e33', 0.92, 0.22 ) ) );
	g.add( edges( bodyGeo, COL.cyan, 1.5, 0.85, 25 ) );
	const cs = new THREE.Shape();
	cs.moveTo( - 1.0, 0 ); cs.lineTo( 1.25, 0 ); cs.lineTo( 0.85, 0.5 ); cs.lineTo( - 0.75, 0.5 ); cs.closePath();
	const cabGeo = new THREE.ExtrudeGeometry( cs, { depth: 1.25, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 } );
	cabGeo.translate( 0, 0.42, - 0.625 );
	g.add( new THREE.Mesh( cabGeo, new THREE.MeshPhysicalMaterial( { color: '#7fe9ff', metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.42, emissive: '#0b5f73', emissiveIntensity: 0.7, clearcoat: 1 } ) ) );
	g.add( edges( cabGeo, COL.cyan, 1.8, 0.9, 25 ) );
	for ( const z of [ - 0.92, 0.92 ] ) {

		const st = new THREE.Mesh( new THREE.BoxGeometry( 4.2, 0.035, 0.02 ), glow( COL.cyan, 2.6 ) );
		st.position.set( 0, 0.2, z );
		g.add( st );

	}

	for ( const z of [ - 0.5, 0.5 ] ) {

		const hl = new THREE.Mesh( new THREE.BoxGeometry( 0.05, 0.08, 0.32 ), glow( '#ffffff', 4 ) );
		hl.position.set( 2.36, 0.22, z ); g.add( hl );
		const tl = new THREE.Mesh( new THREE.BoxGeometry( 0.05, 0.08, 0.32 ), glow( COL.violet, 3.5 ) );
		tl.position.set( - 2.36, 0.22, z ); g.add( tl );

	}

	// propeller arms
	const arms = new THREE.Group(), rotors = [];
	const armMat = metal( '#1b2740', 0.9, 0.3 );
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) {

		const a = new THREE.Vector3( sx * 1.5, 0.38, sz * 0.8 ), b = new THREE.Vector3( sx * 2.55, 0.78, sz * 1.6 );
		arms.add( cylBetween( a, b, 0.05, armMat ) );
		const r = new THREE.Group();
		r.position.copy( b ).add( new THREE.Vector3( 0, 0.06, 0 ) );
		r.add( new THREE.Mesh( new THREE.CylinderGeometry( 0.08, 0.08, 0.1, 16 ), armMat ) );
		const blades = new THREE.Group();
		for ( const rot of [ 0, Math.PI / 2 ] ) {

			const bl = new THREE.Mesh( new THREE.BoxGeometry( 1.1, 0.02, 0.09 ), metal( '#c9d6e8', 0.8, 0.25 ) );
			bl.rotation.y = rot; blades.add( bl );

		}

		r.add( blades );
		const duct = new THREE.Mesh( new THREE.TorusGeometry( 0.62, 0.025, 8, 64 ), glow( COL.cyan, 1.6 ) );
		duct.rotation.x = Math.PI / 2;
		r.add( duct );
		const blur = new THREE.Mesh( new THREE.CircleGeometry( 0.58, 48 ), new THREE.MeshBasicMaterial( { color: col( COL.cyan, 0.5 ), transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, toneMapped: false } ) );
		blur.rotation.x = - Math.PI / 2;
		r.add( blur );
		rotors.push( blades );
		arms.add( r );

	}

	g.add( arms );
	// anti-gravity hover pads
	const hover = new THREE.Group();
	for ( const x of [ - 1.3, 1.3 ] ) {

		const t = new THREE.Mesh( new THREE.TorusGeometry( 0.55, 0.045, 10, 64 ), glow( COL.violet, 3 ) );
		t.rotation.x = Math.PI / 2; t.position.set( x, - 0.08, 0 );
		hover.add( t );
		const t2 = new THREE.Mesh( new THREE.TorusGeometry( 0.32, 0.03, 10, 64 ), glow( COL.cyan, 3 ) );
		t2.rotation.x = Math.PI / 2; t2.position.set( x, - 0.08, 0 );
		hover.add( t2 );
		const beam = new THREE.Mesh( new THREE.CylinderGeometry( 0.5, 1.0, 1.8, 40, 1, true ), beamMat( COL.violet, 1.6, 0.55, false ) );
		beam.position.set( x, - 1.0, 0 );
		hover.add( beam );

	}

	g.add( hover );
	return { g, arms, rotors, hover };

}

function makeHouse( detail = true ) {

	const g = new THREE.Group();
	const glass = new THREE.MeshPhysicalMaterial( { color: COL.violet, transparent: true, opacity: 0.08, roughness: 0.1, metalness: 0, side: THREE.DoubleSide, depthWrite: false } );
	const slab = new THREE.Mesh( new RoundedBoxGeometry( 4.8, 0.22, 4.2, 3, 0.05 ), metal( '#111a2a', 0.8, 0.35 ) );
	slab.position.y = - 0.11; g.add( slab );
	g.add( at( edges( slab.geometry, COL.violet, 1.2, 0.6 ), slab.position ) );
	const wallsG = new THREE.BoxGeometry( 4, 2.6, 3.4 );
	const walls = new THREE.Mesh( wallsG, glass ); walls.position.y = 1.3; g.add( walls );
	const we = edges( wallsG, COL.violet, 2.2 ); we.position.y = 1.3; g.add( we );
	const rs = new THREE.Shape(); rs.moveTo( - 2.35, 0 ); rs.lineTo( 2.35, 0 ); rs.lineTo( 0, 1.6 ); rs.closePath();
	const roofG = new THREE.ExtrudeGeometry( rs, { depth: 3.8, bevelEnabled: false } ); roofG.translate( 0, 2.6, - 1.9 );
	g.add( new THREE.Mesh( roofG, glass ) );
	g.add( edges( roofG, COL.violet, 2.4 ) );
	// iron door on a hinge
	const hinge = new THREE.Group(); hinge.position.set( - 0.45, 0, 1.72 ); g.add( hinge );
	const doorG = new THREE.BoxGeometry( 0.9, 1.75, 0.1 );
	const doorMat = metal( '#39424f', 1, 0.32, { emissive: new THREE.Color( COL.cyan ), emissiveIntensity: 0 } );
	const door = new THREE.Mesh( doorG, doorMat ); door.position.set( 0.45, 0.875, 0 ); hinge.add( door );
	const de = edges( doorG, COL.cyan, 1.8 ); de.position.copy( door.position ); hinge.add( de );
	if ( detail ) for ( let i = 0; i < 4; i ++ ) for ( let j = 0; j < 2; j ++ ) {

		const rv = new THREE.Mesh( new THREE.SphereGeometry( 0.03, 8, 8 ), metal( '#9aa7b8', 1, 0.2 ) );
		rv.position.set( 0.18 + j * 0.54, 0.25 + i * 0.42, 0.06 ); hinge.add( rv );

	}

	const handle = new THREE.Mesh( new THREE.TorusGeometry( 0.07, 0.015, 8, 24 ), glow( COL.cyan, 2 ) );
	handle.position.set( 0.78, 0.9, 0.07 ); hinge.add( handle );
	// eye scanner
	const scanner = new THREE.Group(); scanner.position.set( 0.85, 1.25, 1.72 ); g.add( scanner );
	scanner.add( new THREE.Mesh( new RoundedBoxGeometry( 0.32, 0.46, 0.06, 2, 0.02 ), metal( '#0b111c', 0.6, 0.3 ) ) );
	const irisMat = glow( COL.cyan, 3 );
	const iris = new THREE.Mesh( new THREE.TorusGeometry( 0.08, 0.018, 8, 40 ), irisMat ); iris.position.set( 0, 0.06, 0.04 ); scanner.add( iris );
	const pupil = new THREE.Mesh( new THREE.CircleGeometry( 0.03, 24 ), irisMat ); pupil.position.set( 0, 0.06, 0.04 ); scanner.add( pupil );
	const fan = new THREE.Mesh( new THREE.ConeGeometry( 0.42, 1.4, 40, 1, true ), beamMat( COL.cyan, 2, 0.0, true ) );
	fan.rotation.x = - Math.PI / 2; fan.position.set( 0, 0.06, 0.74 ); scanner.add( fan );
	const scanLine = new THREE.Mesh( new THREE.PlaneGeometry( 0.7, 0.012 ), glow( COL.cyan, 4, { transparent: true, opacity: 0 } ) );
	scanLine.position.set( 0, 0.06, 1.3 ); scanner.add( scanLine );
	// window + lamp
	const win = new THREE.Mesh( new THREE.PlaneGeometry( 1.0, 0.8 ), glow( '#ffd58a', 0.9, { transparent: true, opacity: 0.5 } ) );
	win.position.set( 2.01, 1.5, 0 ); win.rotation.y = Math.PI / 2; g.add( win );
	const lampLine = cylBetween( new THREE.Vector3( 0, 2.6, 0 ), new THREE.Vector3( 0, 2.05, 0 ), 0.008, glow( COL.cyan, 1 ) ); g.add( lampLine );
	const shade = new THREE.Mesh( new THREE.ConeGeometry( 0.22, 0.2, 24, 1, true ), metal( '#ccd7e6', 0.6, 0.4, { side: THREE.DoubleSide } ) ); shade.position.y = 1.98; g.add( shade );
	const bulb = new THREE.Mesh( new THREE.SphereGeometry( 0.06, 16, 16 ), glow( '#ffe0a0', 4 ) ); bulb.position.y = 1.9; g.add( bulb );
	// wifi arcs
	const wifi = [];
	for ( let i = 0; i < 3; i ++ ) {

		const a = new THREE.Mesh( new THREE.TorusGeometry( 0.22 + i * 0.2, 0.03, 8, 40, Math.PI / 2 ), glow( COL.cyan, 2.5, { transparent: true, opacity: 1 } ) );
		a.rotation.z = Math.PI / 4; a.position.set( 0, 4.45, 0 ); g.add( a ); wifi.push( a );

	}

	return { g, hinge, door, doorMat, scanner, irisMat, fan, scanLine, wifi };

}

// ---------------------------------------------------------------- stations
const slidesEl = $$( '.slide' );
const N = slidesEl.length;
const FRAMES = { right: [ 0.2, 0.02 ], center: [ 0, 0 ], low: [ 0, 0.2 ], mid: [ 0, 0.06 ], high: [ 0, - 0.22 ], q: [ 0, 0.3 ] };
const stations = [];
function station( i, camOff, frame, build ) {

	const pos = new THREE.Vector3( i * 30, ( i % 2 ) * 0.8, - ( i % 2 ) * 8 );
	const root = new THREE.Group(); root.position.copy( pos ); scene.add( root );
	const spin = new THREE.Group(); root.add( spin );
	const s = { i, pos, root, spin, camOff: new THREE.Vector3( ...camOff ), frame, anchors: {}, actions: {}, update() {}, enter() {}, leave() {}, vel: 0 };
	build( s );
	stations[ i ] = s;
	return s;

}

const clickables = [];
const onClick = ( obj, fn ) => { obj.traverse( o => { o.userData.click = fn; } ); clickables.push( obj ); };

// 0 — Title: BLS emblem inside a glowing network sphere
station( 0, [ 0, 0.6, 13 ], 'right', s => {

	const net = new THREE.Group(); s.spin.add( net );
	const nodes = [], R = 3.6, n = 22;
	for ( let i = 0; i < n; i ++ ) {

		const y = 1 - ( i / ( n - 1 ) ) * 2, r = Math.sqrt( 1 - y * y ), th = i * 2.399963;
		nodes.push( new THREE.Vector3( Math.cos( th ) * r * R, y * R, Math.sin( th ) * r * R ) );

	}

	const nodeGeo = new THREE.SphereGeometry( 0.075, 12, 12 );
	nodes.forEach( ( p, i ) => {

		const m = new THREE.Mesh( nodeGeo, glow( i % 4 ? COL.cyan : COL.violet, 3 ) );
		m.position.copy( p ); net.add( m );

	} );
	const pairs = [];
	nodes.forEach( ( p, i ) => {

		nodes.map( ( q, j ) => [ j, p.distanceTo( q ) ] ).filter( ( [ j ] ) => j > i ).sort( ( a, b ) => a[ 1 ] - b[ 1 ] ).slice( 0, 3 ).forEach( ( [ j ] ) => pairs.push( [ i, j ] ) );

	} );
	const lp = [];
	pairs.forEach( ( [ a, b ] ) => lp.push( nodes[ a ], nodes[ b ] ) );
	net.add( new THREE.LineSegments( new THREE.BufferGeometry().setFromPoints( lp ), lineMat( COL.cyan, 1, 0.38 ) ) );
	net.add( edges( new THREE.IcosahedronGeometry( R * 1.22, 1 ), COL.violet, 1, 0.1 ) );
	// data pulses travelling along links
	const pulses = [];
	for ( let i = 0; i < 26; i ++ ) {

		const m = new THREE.Mesh( new THREE.SphereGeometry( 0.045, 8, 8 ), glow( i % 3 ? COL.cyan : COL.gold, 4 ) );
		net.add( m ); pulses.push( { m, e: pairs[ Math.floor( Math.random() * pairs.length ) ], t: Math.random(), v: rand( 0.3, 0.7 ) } );

	}

	// orbit rings
	const orbits = [];
	for ( let i = 0; i < 3; i ++ ) {

		const o = new THREE.Group();
		o.rotation.set( rand( - 0.6, 0.6 ), 0, rand( - 0.5, 0.5 ) );
		o.add( ring( 4.6 + i * 0.55, i === 1 ? COL.gold : COL.cyan, 1.2, 0.35 ) );
		const sat = new THREE.Mesh( new THREE.SphereGeometry( 0.07, 12, 12 ), glow( i === 1 ? COL.gold : COL.cyan, 4 ) );
		sat.position.x = 4.6 + i * 0.55; o.add( sat );
		s.spin.add( o ); orbits.push( o );

	}

	const em = makeEmblem( 1.25 );
	em.g.position.y = - 0.25;
	s.spin.add( em.g );
	s.emblem = em;
	onClick( em.g, () => { em.cubes.forEach( ( c, i ) => { const r0 = c.rotation.y; tween( 1.2 + i * 0.15, k => { c.rotation.y = r0 + k * Math.PI * 2; } ); } ); FW.burst( em.g.getWorldPosition( new THREE.Vector3() ), 260, [ COL.orange, COL.gold, COL.cyan ] ); } );
	s.update = ( dt, t ) => {

		net.rotation.y += dt * 0.08; net.rotation.x = Math.sin( t * 0.2 ) * 0.1;
		orbits.forEach( ( o, i ) => { o.rotation.y += dt * ( 0.25 + i * 0.1 ) * ( i % 2 ? - 1 : 1 ); } );
		pulses.forEach( p => {

			p.t += dt * p.v;
			if ( p.t > 1 ) { p.t = 0; p.e = pairs[ Math.floor( Math.random() * pairs.length ) ]; }
			p.m.position.lerpVectors( nodes[ p.e[ 0 ] ], nodes[ p.e[ 1 ] ], p.t );

		} );
		em.g.rotation.y = Math.sin( t * 0.45 ) * 0.35;
		em.g.position.y = - 0.25 + Math.sin( t * 0.9 ) * 0.12;
		em.halo.rotation.z += dt * 0.2;

	};

} );

// 1 — Who wants to fly to school?
station( 1, [ 0, 6, 17 ], 'q', s => {

	const island = new THREE.Mesh( new THREE.CylinderGeometry( 4.3, 1.1, 2.6, 9, 1 ), metal( '#0e1522', 0.4, 0.75, { flatShading: true } ) );
	island.position.y = - 1.35; s.spin.add( island );
	s.spin.add( at( edges( island.geometry, COL.cyan, 0.9, 0.25 ), island.position ) );
	const top = new THREE.Mesh( new THREE.CylinderGeometry( 4.32, 4.32, 0.1, 9 ), metal( '#0f2630', 0.5, 0.6, { flatShading: true } ) );
	top.position.y = - 0.02; s.spin.add( top );
	const edgeRing = ring( 4.32, COL.cyan, 1.8, 0.8, 9 ); edgeRing.position.y = 0.04; s.spin.add( edgeRing );
	const under = new THREE.Mesh( new THREE.CylinderGeometry( 0.6, 1.4, 3, 32, 1, true ), beamMat( COL.cyan, 1.4, 0.35, false ) );
	under.position.y = - 4; s.spin.add( under );
	// school building
	const wall = metal( '#aeb9c9', 0.2, 0.55 ), trim = metal( '#1a2438', 0.7, 0.35 );
	const hall = new THREE.Mesh( new RoundedBoxGeometry( 4.6, 1.5, 1.7, 2, 0.04 ), wall ); hall.position.set( 0, 0.75, - 0.6 ); s.spin.add( hall );
	const tower = new THREE.Mesh( new RoundedBoxGeometry( 1.5, 2.5, 1.7, 2, 0.04 ), wall ); tower.position.set( 0, 1.25, - 0.3 ); s.spin.add( tower );
	const roof = new THREE.Mesh( new THREE.ConeGeometry( 1.25, 0.9, 4 ), metal( COL.orange, 0.3, 0.4 ) ); roof.rotation.y = Math.PI / 4; roof.position.set( 0, 2.95, - 0.3 ); s.spin.add( roof );
	const hallRoof = new THREE.Mesh( new THREE.BoxGeometry( 4.75, 0.1, 1.85 ), trim ); hallRoof.position.set( 0, 1.52, - 0.6 ); s.spin.add( hallRoof );
	const winMat = glow( '#ffd58a', 1.6 ), winMat2 = glow( COL.cyan, 1.6 );
	for ( const sx of [ - 1, 1 ] ) for ( let k = 0; k < 3; k ++ ) for ( let r = 0; r < 2; r ++ ) {

		const w = new THREE.Mesh( new THREE.PlaneGeometry( 0.32, 0.3 ), ( k + r ) % 3 ? winMat : winMat2 );
		w.position.set( sx * ( 1.05 + k * 0.45 ), 0.45 + r * 0.55, 0.26 ); s.spin.add( w );

	}

	const sign = new THREE.Mesh( new THREE.PlaneGeometry( 1.22, 0.62 ), new THREE.MeshBasicMaterial( { map: logoTex, toneMapped: false } ) );
	sign.position.set( 0, 1.85, 0.56 ); s.spin.add( sign );
	const signFrame = edges( new THREE.PlaneGeometry( 1.28, 0.68 ), COL.gold, 1.4 ); signFrame.position.copy( sign.position ); s.spin.add( signFrame );
	const doorM = new THREE.Mesh( new THREE.PlaneGeometry( 0.55, 0.85 ), metal( '#1a2438', 0.8, 0.3 ) ); doorM.position.set( 0, 0.43, 0.56 ); s.spin.add( doorM );
	const doorE = edges( new THREE.PlaneGeometry( 0.55, 0.85 ), COL.cyan, 2 ); doorE.position.copy( doorM.position ); s.spin.add( doorE );
	// flag
	const pole = cylBetween( new THREE.Vector3( 2.9, 0, 0.9 ), new THREE.Vector3( 2.9, 2.6, 0.9 ), 0.025, metal( '#cfd8e6', 1, 0.2 ) ); s.spin.add( pole );
	const flagG = new THREE.PlaneGeometry( 0.9, 0.55, 12, 4 );
	const flag = new THREE.Mesh( flagG, new THREE.MeshStandardMaterial( { color: COL.orange, side: THREE.DoubleSide, roughness: 0.6 } ) );
	flag.position.set( 3.35, 2.3, 0.9 ); s.spin.add( flag );
	const fBase = flagG.attributes.position.array.slice();
	// trees
	for ( const [ x, z ] of [ [ - 3.1, 1.2 ], [ - 2.5, 2.2 ], [ 2.3, 2.4 ], [ - 3.4, - 1.2 ], [ 3.3, - 1.5 ] ] ) {

		const tr = new THREE.Mesh( new THREE.ConeGeometry( 0.35, 1.0, 6 ), metal( '#127a6a', 0.1, 0.7, { flatShading: true, emissive: '#0a3b33' } ) );
		tr.position.set( x, 0.55, z ); s.spin.add( tr );

	}

	// flying cars around the school
	const fliers = [];
	function addCar( sc, r, h, sp, from ) {

		const c = makeCar(); c.g.scale.setScalar( sc ); c.hover.visible = false; s.spin.add( c.g );
		const trailN = 50, tp = new Float32Array( trailN * 3 ), tc = new Float32Array( trailN * 3 );
		const tg = new THREE.BufferGeometry(); tg.setAttribute( 'position', new THREE.BufferAttribute( tp, 3 ) ); tg.setAttribute( 'color', new THREE.BufferAttribute( tc, 3 ) );
		const cc = new THREE.Color( Math.random() < 0.5 ? COL.cyan : COL.violet );
		for ( let i = 0; i < trailN; i ++ ) { const k = ( 1 - i / trailN ) * 2.2; tc.set( [ cc.r * k, cc.g * k, cc.b * k ], i * 3 ); }
		const trail = new THREE.Line( tg, new THREE.LineBasicMaterial( { vertexColors: true, transparent: true, opacity: 0.9, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false } ) );
		trail.frustumCulled = false; s.spin.add( trail );
		const f = { c, r, h, sp, a: rand( 0, 6.28 ), trail, tp, init: false, launch: from ? 0 : 1, from };
		fliers.push( f );
		return f;

	}

	addCar( 0.34, 5.8, 2.6, 0.45 );
	addCar( 0.28, 6.8, 1.6, - 0.35 );
	let hands = 0;
	s.actions.hand = () => {

		hands ++;
		$( '#hands' ).textContent = hands;
		if ( fliers.length < 26 ) {

			const a = rand( 0, 6.28 );
			const f = addCar( 0.2, rand( 4.8, 8.2 ), rand( 1.0, 4.2 ), rand( 0.3, 0.7 ) * ( Math.random() < 0.5 ? - 1 : 1 ), new THREE.Vector3( Math.cos( a ) * 3.6, 0.3, Math.sin( a ) * 3.6 ) );
			f.a = a;

		}

		FW.burst( s.root.position.clone().add( new THREE.Vector3( rand( - 3, 3 ), 5, rand( - 1, 1 ) ) ), 140 );

	};

	const tmp = new THREE.Vector3(), prev = new THREE.Vector3();
	s.update = ( dt, t ) => {

		s.spin.rotation.y += dt * 0.06;
		const ar = flagG.attributes.position.array;
		for ( let i = 0; i < ar.length; i += 3 ) { const x = fBase[ i ] + 0.45; ar[ i + 2 ] = Math.sin( x * 6 - t * 5 ) * 0.07 * x; }
		flagG.attributes.position.needsUpdate = true;
		for ( const f of fliers ) {

			f.a += dt * f.sp;
			const orbit = tmp.set( Math.cos( f.a ) * f.r, f.h + Math.sin( t * 1.3 + f.r ) * 0.15, Math.sin( f.a ) * f.r );
			prev.copy( f.c.g.position );
			if ( f.launch < 1 ) { f.launch = Math.min( 1, f.launch + dt * 0.6 ); f.c.g.position.lerpVectors( f.from, orbit, easeOut( f.launch ) ); } else f.c.g.position.copy( orbit );
			const d = prev.sub( f.c.g.position ).negate();
			if ( d.lengthSq() > 1e-6 ) { f.c.g.rotation.y = Math.atan2( - d.z, d.x ); f.c.g.rotation.x = - Math.sign( f.sp ) * 0.25; }
			f.c.rotors.forEach( r => { r.rotation.y += dt * 40; } );
			if ( ! f.init ) { for ( let i = 0; i < f.tp.length; i += 3 ) f.tp.set( [ f.c.g.position.x, f.c.g.position.y, f.c.g.position.z ], i ); f.init = true; }
			f.tp.copyWithin( 3, 0, f.tp.length - 3 );
			f.tp.set( [ f.c.g.position.x, f.c.g.position.y, f.c.g.position.z ], 0 );
			f.trail.geometry.attributes.position.needsUpdate = true;

		}

	};

} );

// 2 — Timeline
station( 2, [ 0, 1.4, 17 ], 'low', s => {

	const xs = [ - 5.4, - 1.8, 1.8, 5.4 ];
	const railPts = [ new THREE.Vector3( - 7, 0, 0 ), new THREE.Vector3( 7, 0, 0 ) ];
	const railG = new THREE.TubeGeometry( new THREE.CatmullRomCurve3( railPts ), 64, 0.035, 8 );
	const cAttr = [];
	const p = railG.attributes.position;
	for ( let i = 0; i < p.count; i ++ ) { const k = ( p.getX( i ) + 7 ) / 14; const c = new THREE.Color( COL.cyan ).lerp( new THREE.Color( COL.violet ), Math.max( 0, k - 0.6 ) / 0.4 ).multiplyScalar( 2.2 ); cAttr.push( c.r, c.g, c.b ); }
	railG.setAttribute( 'color', new THREE.Float32BufferAttribute( cAttr, 3 ) );
	s.spin.add( new THREE.Mesh( railG, new THREE.MeshBasicMaterial( { vertexColors: true, toneMapped: false } ) ) );
	const runner = new THREE.Mesh( new THREE.SphereGeometry( 0.09, 16, 16 ), glow( '#ffffff', 5 ) ); s.spin.add( runner );
	xs.forEach( ( x, i ) => {

		const m = new THREE.Mesh( new THREE.TorusGeometry( 0.2, 0.025, 8, 40 ), glow( i === 3 ? COL.violet : COL.cyan, 2.5 ) );
		m.position.x = x; s.spin.add( m );
		if ( i === 2 ) { const d = new THREE.Mesh( new THREE.CircleGeometry( 0.15, 32 ), glow( COL.cyan, 3 ) ); d.position.x = x; s.spin.add( d ); }
		const stem = cylBetween( new THREE.Vector3( x, 0.22, 0 ), new THREE.Vector3( x, 0.95, 0 ), 0.008, lineMat( i === 3 ? COL.violet : COL.cyan, 1, 0.4 ) );
		s.spin.add( stem );

	} );
	const items = [];
	// wheel
	{

		const g = new THREE.Group();
		const stone = metal( '#6e6253', 0.2, 0.8 );
		g.add( new THREE.Mesh( new THREE.TorusGeometry( 0.75, 0.12, 16, 64 ), stone ) );
		g.add( new THREE.Mesh( new THREE.TorusGeometry( 0.75, 0.13, 6, 64 ), glow( COL.cyan, 1.2, { wireframe: true, transparent: true, opacity: 0.15 } ) ) );
		for ( const r of [ 0, Math.PI / 2, Math.PI / 4, - Math.PI / 4 ] ) { const sp = new THREE.Mesh( new THREE.BoxGeometry( 1.5, 0.06, 0.06 ), stone ); sp.rotation.z = r; g.add( sp ); }
		{ const hub = new THREE.Mesh( new THREE.CylinderGeometry( 0.16, 0.16, 0.22, 24 ), glow( COL.cyan, 2 ) ); hub.rotation.x = Math.PI / 2; g.add( hub ); }
		items.push( { g, spin: ( o, dt ) => { o.rotation.z -= dt * 0.9; } } );

	}

	// gear (many inventions)
	{

		const sh = new THREE.Shape(), teeth = 12, ro = 0.78, ri = 0.62;
		for ( let i = 0; i < teeth * 4; i ++ ) { const a = i / ( teeth * 4 ) * Math.PI * 2; const r = ( i % 4 < 2 ) ? ro : ri; i ? sh.lineTo( Math.cos( a ) * r, Math.sin( a ) * r ) : sh.moveTo( r, 0 ); }
		const hole = new THREE.Path(); hole.absarc( 0, 0, 0.26, 0, Math.PI * 2, true ); sh.holes.push( hole );
		const geo = new THREE.ExtrudeGeometry( sh, { depth: 0.2, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 } ); geo.center();
		const g = new THREE.Group();
		g.add( new THREE.Mesh( geo, metal( '#7d8ba0', 1, 0.3 ) ) );
		g.add( edges( geo, COL.cyan, 1.6, 0.8, 30 ) );
		const g2 = new THREE.Mesh( geo, metal( COL.gold, 1, 0.25 ) ); g2.scale.setScalar( 0.5 ); g2.position.set( 0.78, 0.55, - 0.15 ); g.add( g2 );
		items.push( { g, spin: ( o, dt ) => { o.rotation.z += dt * 0.7; g2.rotation.z -= dt * 1.6; } } );

	}

	// laptop
	{

		const g = new THREE.Group();
		const base = new THREE.Mesh( new RoundedBoxGeometry( 1.6, 0.07, 1.05, 2, 0.02 ), metal( '#aab4c3', 1, 0.25 ) ); g.add( base );
		const lid = new THREE.Group(); lid.position.set( 0, 0.035, - 0.52 ); g.add( lid );
		const shell = new THREE.Mesh( new RoundedBoxGeometry( 1.6, 1.0, 0.05, 2, 0.02 ), metal( '#aab4c3', 1, 0.25 ) ); shell.position.y = 0.5; lid.add( shell );
		const scr = new THREE.Mesh( new THREE.PlaneGeometry( 1.46, 0.86 ), new THREE.MeshBasicMaterial( { toneMapped: false, map: textTex( ( c, w, h ) => {

			const gr = c.createLinearGradient( 0, 0, w, h ); gr.addColorStop( 0, '#071a2a' ); gr.addColorStop( 1, '#160f33' ); c.fillStyle = gr; c.fillRect( 0, 0, w, h );
			for ( let i = 0; i < 14; i ++ ) { c.fillStyle = [ '#2ee6ff', '#8b7bff', '#f3c77a', '#9fb3c8' ][ i % 4 ]; c.globalAlpha = 0.85; c.fillRect( 30 + ( i % 3 ) * 30, 26 + i * 21, rand( 80, 300 ), 8 ); }
			c.globalAlpha = 1; c.fillStyle = '#2ee6ff'; c.font = 'bold 30px monospace'; c.fillText( '> hello world_', 260, 270 );

		}, 512, 300 ) } ) );
		scr.position.set( 0, 0.5, 0.027 ); lid.add( scr );
		g.rotation.x = 0.25;
		items.push( { g, lid, spin: ( o, dt, t ) => { o.rotation.y = Math.sin( t * 0.6 ) * 0.4; } } );

	}

	// light bulb (think big)
	{

		const g = new THREE.Group();
		const glass = new THREE.Mesh( new THREE.SphereGeometry( 0.52, 40, 40 ), new THREE.MeshPhysicalMaterial( { color: '#d9d2ff', transparent: true, opacity: 0.22, roughness: 0.05, clearcoat: 1, depthWrite: false } ) );
		glass.position.y = 0.15; g.add( glass );
		const fil = new THREE.Mesh( new THREE.TorusKnotGeometry( 0.13, 0.018, 80, 8, 2, 5 ), glow( '#ffe6a8', 5 ) ); fil.position.y = 0.15; g.add( fil );
		const core = new THREE.Mesh( new THREE.SphereGeometry( 0.2, 20, 20 ), glow( COL.violet, 2, { transparent: true, opacity: 0.35 } ) ); core.position.y = 0.15; g.add( core );
		for ( let i = 0; i < 4; i ++ ) { const r = new THREE.Mesh( new THREE.TorusGeometry( 0.2 - i * 0.012, 0.03, 8, 32 ), metal( '#c8d2e0', 1, 0.25 ) ); r.rotation.x = Math.PI / 2; r.position.y = - 0.42 - i * 0.07; g.add( r ); }
		const dr = dashedRing( 0.95, COL.violet, 2, 0.9, 0.16, 0.12 ); dr.rotation.x = Math.PI / 2; dr.position.y = 0.05; g.add( dr );
		items.push( { g, spin: ( o, dt, t ) => { dr.rotation.z += dt * 0.6; const f = 1 + Math.sin( t * 9 ) * 0.04 + Math.sin( t * 2.3 ) * 0.08; fil.scale.setScalar( f ); core.material.opacity = 0.25 + 0.2 * f; o.rotation.y += dt * 0.4; } } );

	}

	items.forEach( ( it, i ) => {

		it.g.position.set( xs[ i ], 1.9, 0 );
		it.g.scale.setScalar( 0.001 );
		it.target = 1;
		s.spin.add( it.g );
		const a = new THREE.Object3D(); a.position.set( xs[ i ], - 0.85, 0 ); s.spin.add( a ); s.anchors[ 'tl' + i ] = a;
		onClick( it.g, () => s.actions[ i ]() );

	} );
	let focus = - 1, shown = false;
	for ( let i = 0; i < 4; i ++ ) s.actions[ i ] = () => {

		focus = focus === i ? - 1 : i;
		$$( '[data-act^="tl:"]' ).forEach( ( b, j ) => b.classList.toggle( 'on', j === focus ) );
		if ( focus >= 0 ) FW.burst( items[ i ].g.getWorldPosition( new THREE.Vector3() ), 90, [ i === 3 ? COL.violet : COL.cyan, COL.gold ], 3 );

	};

	s.enter = async () => {

		if ( shown ) return; shown = true;
		for ( let i = 0; i < 4; i ++ ) {

			const it = items[ i ];
			tween( 0.9, k => { it.g.scale.setScalar( Math.max( 0.001, easeOut( k ) * ( 1 + Math.sin( k * Math.PI ) * 0.25 ) ) ); }, t => t );
			if ( it.lid ) { it.lid.rotation.x = 0; tween( 1.6, k => { it.lid.rotation.x = - k * 1.85 + 0.0; } ); }
			await wait( 0.22 );

		}

		s.ready = true;

	};

	s.update = ( dt, t ) => {

		runner.position.x = - 7 + ( ( t * 2.2 ) % 14 );
		items.forEach( ( it, i ) => {

			it.spin( it.g, dt, t );
			if ( s.ready ) { const target = focus < 0 ? 1 : focus === i ? 1.45 : 0.75; it.g.scale.setScalar( damp( it.g.scale.x, target, 6, dt ) ); }
			it.g.position.y = 1.9 + Math.sin( t * 1.2 + i ) * 0.08 + ( focus === i ? 0.35 : 0 );

		} );

	};

} );

// 3 — The plan
station( 3, [ 0, 1.8, 15.5 ], 'mid', s => {

	const minis = [];
	[ - 3.6, 3.6 ].forEach( ( x, i ) => {

		const c = i ? COL.violet : COL.cyan;
		const ped = new THREE.Group(); ped.position.set( x, - 1.2, 0 ); s.spin.add( ped );
		ped.add( new THREE.Mesh( new THREE.CylinderGeometry( 1.55, 1.75, 0.5, 64 ), metal( '#0f1828', 0.9, 0.25 ) ) );
		const rim = new THREE.Mesh( new THREE.TorusGeometry( 1.56, 0.025, 8, 100 ), glow( c, 3 ) ); rim.rotation.x = Math.PI / 2; rim.position.y = 0.25; ped.add( rim );
		const gr = new THREE.Mesh( new THREE.TorusGeometry( 1.76, 0.012, 8, 100 ), metal( COL.gold, 1, 0.2 ) ); gr.rotation.x = Math.PI / 2; gr.position.y = - 0.25; ped.add( gr );
		const dr = dashedRing( 1.2, c, 1.6, 0.8 ); dr.position.y = 0.27; ped.add( dr );
		const beam = new THREE.Mesh( new THREE.CylinderGeometry( 1.35, 1.35, 3.6, 64, 1, true ), beamMat( c, 1.3, 0.35, true ) ); beam.position.y = 2.05; ped.add( beam );
		const holder = new THREE.Group(); holder.position.set( x, 0.9, 0 ); s.spin.add( holder );
		if ( i === 0 ) { const car = makeCar(); car.g.scale.setScalar( 0.48 ); car.hover.visible = false; holder.add( car.g ); minis.push( { holder, rot: car.rotors } ); } else { const h = makeHouse( false ); h.g.scale.setScalar( 0.42 ); h.g.position.y = - 0.8; holder.add( h.g ); minis.push( { holder, rot: [] } ); }
		const a = new THREE.Object3D(); a.position.set( x, - 1.9, 0 ); s.spin.add( a ); s.anchors[ 'plan' + i ] = a;
		onClick( holder, () => go( i ? 6 : 4 ) );
		minis[ i ].dr = dr;

	} );
	const div = cylBetween( new THREE.Vector3( 0, - 1.6, 0 ), new THREE.Vector3( 0, 2.8, 0 ), 0.01, lineMat( COL.gold, 1.4, 0.5 ) ); s.spin.add( div );
	s.update = ( dt, t ) => minis.forEach( ( m, i ) => {

		m.holder.rotation.y += dt * ( i ? - 0.35 : 0.35 );
		m.holder.position.y = 0.9 + Math.sin( t * 1.4 + i * 2 ) * 0.15;
		m.rot.forEach( r => { r.rotation.y += dt * 30; } );
		m.dr.rotation.y += dt * 0.3;

	} );

} );

// 4 — SKY-01 flying car
station( 4, [ 2.5, 2.6, 11 ], 'right', s => {

	const car = makeCar(); s.spin.add( car.g );
	car.hover.scale.setScalar( 0.001 );
	const plat = new THREE.Group(); plat.position.y = - 1.3; s.spin.add( plat );
	plat.add( ring( 3.6, COL.cyan, 1.5, 0.7 ) );
	plat.add( ring( 4.3, COL.cyan, 1, 0.25 ) );
	const gold = ring( 4.6, COL.gold, 1.3, 0.5 ); plat.add( gold );
	const dr = dashedRing( 3.95, COL.violet, 2, 0.9, 0.3, 0.2 ); plat.add( dr );
	const ticks = [];
	for ( let i = 0; i < 72; i ++ ) { const a = i / 72 * Math.PI * 2, r1 = 3.6, r2 = i % 6 ? 3.72 : 3.9; ticks.push( new THREE.Vector3( Math.cos( a ) * r1, 0, Math.sin( a ) * r1 ), new THREE.Vector3( Math.cos( a ) * r2, 0, Math.sin( a ) * r2 ) ); }
	plat.add( new THREE.LineSegments( new THREE.BufferGeometry().setFromPoints( ticks ), lineMat( COL.cyan, 1.4, 0.6 ) ) );
	const disc = new THREE.Mesh( new THREE.CircleGeometry( 3.6, 64 ), metal( '#0a1220', 0.9, 0.2, { transparent: true, opacity: 0.85 } ) ); disc.rotation.x = - Math.PI / 2; disc.position.y = - 0.01; plat.add( disc );
	// dimension line
	const dim = new THREE.Group(); dim.position.set( 0, - 1.25, 2.4 ); s.spin.add( dim );
	dim.add( new THREE.LineSegments( new THREE.BufferGeometry().setFromPoints( [ new THREE.Vector3( - 2.3, 0, 0 ), new THREE.Vector3( 2.3, 0, 0 ), new THREE.Vector3( - 2.3, - 0.12, 0 ), new THREE.Vector3( - 2.3, 0.12, 0 ), new THREE.Vector3( 2.3, - 0.12, 0 ), new THREE.Vector3( 2.3, 0.12, 0 ) ] ), lineMat( COL.cyan, 1.2, 0.6 ) ) );
	const a = new THREE.Object3D(); a.position.set( 0, - 1.7, 2.4 ); s.spin.add( a ); s.anchors.sky = a;
	let mode = 0, m = 0, spinSpeed = 40;
	s.actions[ 0 ] = () => setMode( 0 );
	s.actions[ 1 ] = () => setMode( 1 );
	function setMode( v ) {

		mode = v;
		$$( '[data-act^="car:"]' ).forEach( ( b, j ) => b.classList.toggle( 'on', j === v ) );
		if ( v === 1 ) FW.burst( car.g.getWorldPosition( new THREE.Vector3() ).add( new THREE.Vector3( 0, - 0.4, 0 ) ), 120, [ COL.violet, COL.cyan ], 3 );

	}

	onClick( car.g, () => setMode( mode ? 0 : 1 ) );
	s.update = ( dt, t ) => {

		m = damp( m, mode, 3, dt );
		car.arms.scale.setScalar( Math.max( 0.001, 1 - m ) );
		car.hover.scale.setScalar( Math.max( 0.001, m ) );
		spinSpeed = damp( spinSpeed, mode ? 0 : 45, 2, dt );
		car.rotors.forEach( r => { r.rotation.y += dt * spinSpeed; } );
		car.g.position.y = 0.3 + Math.sin( t * ( mode ? 1.2 : 3 ) ) * ( mode ? 0.22 : 0.06 );
		car.g.rotation.z = Math.sin( t * 0.9 ) * 0.03;
		car.hover.children.forEach( ( c, i ) => { if ( c.geometry.type === 'TorusGeometry' ) c.scale.setScalar( 1 + Math.sin( t * 4 + i ) * 0.08 ); } );
		dr.rotation.y += dt * 0.25; gold.rotation.y -= dt * 0.1;
		if ( ! dragging ) s.spin.rotation.y += dt * 0.12;

	};

} );

// 5 — Radar & sky lanes
station( 5, [ 0, 7.5, 12 ], 'right', s => {

	const disk = new THREE.Group(); disk.position.y = - 1.2; s.spin.add( disk );
	[ 1.5, 3, 4.5, 6 ].forEach( ( r, i ) => disk.add( ring( r, COL.cyan, 1.2, i === 3 ? 0.7 : 0.3 ) ) );
	disk.add( new THREE.LineSegments( new THREE.BufferGeometry().setFromPoints( [ new THREE.Vector3( - 6, 0, 0 ), new THREE.Vector3( 6, 0, 0 ), new THREE.Vector3( 0, 0, - 6 ), new THREE.Vector3( 0, 0, 6 ) ] ), lineMat( COL.cyan, 1, 0.25 ) ) );
	const base = new THREE.Mesh( new THREE.CircleGeometry( 6, 96 ), metal( '#071018', 0.8, 0.35, { transparent: true, opacity: 0.9 } ) ); base.rotation.x = - Math.PI / 2; base.position.y = - 0.02; disk.add( base );
	const sweepM = new THREE.ShaderMaterial( {
		uniforms: { uC: { value: col( COL.cyan, 1.6 ) } },
		vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
		fragmentShader: 'uniform vec3 uC; varying vec3 vP; void main(){ float a=atan(vP.y,vP.x)/1.1; a=clamp(a,0.,1.); a=pow(a,2.2)*.75; gl_FragColor=vec4(uC*a,a); }',
		transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false
	} );
	const sweep = new THREE.Mesh( new THREE.CircleGeometry( 6, 64, 0, 1.1 ), sweepM ); sweep.rotation.x = - Math.PI / 2; sweep.position.y = 0.01;
	const sweepHolder = new THREE.Group(); sweepHolder.add( sweep ); disk.add( sweepHolder );
	const center = new THREE.Mesh( new THREE.SphereGeometry( 0.1, 16, 16 ), glow( '#ffffff', 3 ) ); disk.add( center );
	const lanes = [ { r: 2.4, h: 0.9, sp: 0.55, c: COL.cyan }, { r: 3.6, h: 1.9, sp: 0.4, c: COL.violet }, { r: 4.8, h: 2.9, sp: 0.3, c: COL.cyan } ];
	const heights = [ [ 0.9, 1.9, 2.9 ], [ 0.6, 2.4, 4.2 ] ];
	const cars = [], bubbles = [], chevrons = [];
	lanes.forEach( ( L, li ) => {

		L.g = new THREE.Group(); L.g.position.y = L.h; s.spin.add( L.g );
		L.line = ring( L.r, L.c, 1.6, 0.35 ); L.g.add( L.line );
		const n = 3;
		for ( let k = 0; k < n; k ++ ) {

			const c = makeCar(); c.g.scale.setScalar( 0.17 ); c.arms.visible = false; c.hover.scale.setScalar( 1 ); L.g.add( c.g );
			const blip = new THREE.Mesh( new THREE.CircleGeometry( 0.09, 20 ), glow( L.c, 3, { transparent: true } ) ); blip.rotation.x = - Math.PI / 2; blip.position.y = 0.02; disk.add( blip );
			const bub = new THREE.Mesh( new THREE.IcosahedronGeometry( 0.6, 1 ), glow( L.c, 1.6, { wireframe: true, transparent: true, opacity: 0 } ) ); L.g.add( bub ); bubbles.push( bub );
			cars.push( { c, L, a: k / n * Math.PI * 2 + li, blip, bub } );

		}

		for ( let k = 0; k < 10; k ++ ) {

			const ch = new THREE.Mesh( new THREE.ConeGeometry( 0.09, 0.26, 3 ), glow( L.c, 3, { transparent: true, opacity: 0 } ) );
			L.g.add( ch ); chevrons.push( { m: ch, L, a: k / 10 * Math.PI * 2 } );

		}

	} );
	let mode = - 1;
	for ( let i = 0; i < 3; i ++ ) s.actions[ i ] = () => {

		mode = mode === i ? - 1 : i;
		$$( '[data-act^="radar:"]' ).forEach( ( b, j ) => b.classList.toggle( 'on', j === mode ) );

	};

	s.update = ( dt, t ) => {

		sweepHolder.rotation.y -= dt * 1.4;
		const hs = heights[ mode === 0 ? 1 : 0 ];
		lanes.forEach( ( L, i ) => {

			L.g.position.y = damp( L.g.position.y, hs[ i ], 3, dt );
			L.line.material.opacity = damp( L.line.material.opacity, mode === 0 ? 0.95 : 0.35, 4, dt );

		} );
		for ( const o of cars ) {

			o.a += dt * o.L.sp;
			const x = Math.cos( o.a ) * o.L.r, z = Math.sin( o.a ) * o.L.r;
			o.c.g.position.set( x, Math.sin( t * 2 + o.a ) * 0.05, z );
			o.c.g.rotation.y = Math.atan2( - Math.cos( o.a ), - Math.sin( o.a ) );
			o.bub.position.copy( o.c.g.position );
			o.bub.rotation.y += dt;
			o.bub.material.opacity = damp( o.bub.material.opacity, mode === 1 ? 0.55 : 0, 4, dt );
			o.bub.scale.setScalar( 1 + Math.sin( t * 3 + o.a ) * 0.06 );
			o.blip.position.set( x, 0.02, z );
			const sw = ( ( - sweepHolder.rotation.y ) % ( Math.PI * 2 ) + Math.PI * 2 ) % ( Math.PI * 2 );
			let ang = ( ( Math.atan2( - z, x ) ) % ( Math.PI * 2 ) + Math.PI * 2 ) % ( Math.PI * 2 );
			const dd = ( ( sw - ang ) % ( Math.PI * 2 ) + Math.PI * 2 ) % ( Math.PI * 2 );
			o.blip.material.opacity = Math.max( 0.15, 1 - dd / 2.5 );

		}

		for ( const ch of chevrons ) {

			ch.a += dt * ch.L.sp * 1.6;
			ch.m.position.set( Math.cos( ch.a ) * ch.L.r, 0, Math.sin( ch.a ) * ch.L.r );
			ch.m.rotation.set( 0, 0, 0 );
			ch.m.lookAt( ch.m.position.clone().add( new THREE.Vector3( - Math.sin( ch.a ), 0, Math.cos( ch.a ) ) ).add( ch.L.g.getWorldPosition( new THREE.Vector3() ) ) );
			ch.m.rotateX( Math.PI / 2 );
			ch.m.material.opacity = damp( ch.m.material.opacity, mode === 2 ? 1 : 0, 4, dt );

		}

		if ( ! dragging ) s.spin.rotation.y += dt * 0.05;

	};

} );

// 6 — Smart home
station( 6, [ 3.2, 3.2, 14 ], 'right', s => {

	const h = makeHouse( true ); h.g.position.y = - 1.6; s.spin.add( h.g );
	const plat = new THREE.Group(); plat.position.y = - 1.75; s.spin.add( plat );
	plat.add( ring( 5.6, COL.violet, 1.4, 0.5 ) );
	const drr = dashedRing( 6.1, COL.cyan, 1.4, 0.6, 0.4, 0.25 ); plat.add( drr );
	plat.add( ring( 6.6, COL.gold, 1.2, 0.35 ) );
	// shield dome
	const shieldU = { uO: { value: 0 }, uT: { value: 0 }, uC: { value: col( COL.cyan, 1.4 ) } };
	const shield = new THREE.Mesh( new THREE.SphereGeometry( 5.4, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2 ), new THREE.ShaderMaterial( {
		uniforms: shieldU,
		vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP=position; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
		fragmentShader: 'uniform float uO; uniform float uT; uniform vec3 uC; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ float f=pow(1.-abs(dot(vN,vV)),2.2); float l=smoothstep(.92,1.,sin(vP.y*7.-uT*3.)*.5+.5)*.6; float hx=smoothstep(.96,1.,abs(sin(atan(vP.z,vP.x)*18.)))*.25; float a=(f*.9+l+hx+.04)*uO; gl_FragColor=vec4(uC*a,a); }',
		transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false
	} ) );
	shield.position.y = - 1.75; shield.visible = false; s.spin.add( shield );
	// burglar
	const thief = new THREE.Group();
	const tMat = metal( '#2a0e14', 0.3, 0.6, { emissive: new THREE.Color( '#ff2a44' ), emissiveIntensity: 0.4 } );
	const body = new THREE.Mesh( new THREE.CapsuleGeometry( 0.28, 0.75, 6, 16 ), tMat ); body.position.y = 0.65; thief.add( body );
	const head = new THREE.Mesh( new THREE.SphereGeometry( 0.22, 20, 20 ), tMat ); head.position.y = 1.45; thief.add( head );
	const mask = new THREE.Mesh( new THREE.TorusGeometry( 0.2, 0.05, 8, 24 ), glow( '#ff2a44', 3 ) ); mask.rotation.x = Math.PI / 2; mask.position.y = 1.5; thief.add( mask );
	const bag = new THREE.Mesh( new THREE.SphereGeometry( 0.25, 12, 12 ), metal( '#5a4a38', 0.1, 0.9 ) ); bag.position.set( - 0.3, 1.0, - 0.2 ); thief.add( bag );
	thief.visible = false; thief.position.y = - 1.75; s.spin.add( thief );
	s.anchors.scan = new THREE.Object3D(); s.anchors.scan.position.set( 1.6, 0.05, 1.8 ); h.g.add( s.anchors.scan );
	const txt = () => $( '#scanTxt' );
	const setTxt = ( t, cls ) => { const e = txt(); e.textContent = t; e.className = cls || ''; };
	let busy = false, doorTarget = 0, shieldOn = 0;
	const flash = () => tween( 0.6, k => { h.doorMat.emissiveIntensity = Math.sin( k * Math.PI ) * 0.6; } );
	const mark = i => $$( '[data-act^="home:"]' ).forEach( ( b, j ) => b.classList.toggle( 'on', j === i ) );
	s.actions[ 0 ] = async () => {

		if ( busy ) return; busy = true; mark( 0 );
		h.irisMat.color.copy( col( COL.cyan, 3 ) );
		setTxt( 'SCANNING EYE…' );
		h.scanLine.material.opacity = 1;
		await tween( 1.8, k => { h.fan.material.uniforms.uO.value = 0.5; h.scanLine.position.y = 0.06 + Math.sin( k * Math.PI * 4 ) * 0.3; } );
		h.fan.material.uniforms.uO.value = 0; h.scanLine.material.opacity = 0;
		h.irisMat.color.copy( col( '#45ffa8', 3 ) );
		setTxt( 'ACCESS GRANTED · WELCOME HOME', 'ok' );
		doorTarget = - 1.7;
		await wait( 3 );
		doorTarget = 0; await wait( 1 );
		h.irisMat.color.copy( col( COL.cyan, 3 ) );
		setTxt( 'EYE SCANNER · READY' ); busy = false;

	};

	s.actions[ 1 ] = async () => {

		if ( busy ) return; busy = true; mark( 1 );
		doorTarget = 0;
		setTxt( 'IRON DOOR · LOCKING…' );
		await wait( 0.8 );
		const p0 = s.spin.position.clone();
		tween( 0.4, k => { s.spin.position.x = p0.x + Math.sin( k * 40 ) * 0.05 * ( 1 - k ); } );
		await flash(); await flash();
		setTxt( 'LOCKED · 100% IRON', 'ok' );
		await wait( 2 );
		setTxt( 'EYE SCANNER · READY' ); busy = false;

	};

	s.actions[ 2 ] = async () => {

		if ( busy ) return; busy = true; mark( 2 );
		doorTarget = 0;
		shield.visible = true; shieldOn = 1;
		setTxt( 'SHIELD ON · HOUSE PROTECTED', 'ok' );
		await wait( 0.8 );
		thief.visible = true;
		const start = new THREE.Vector3( 8.5, - 1.75, 5.5 ), hit = start.clone().setLength( 5.6 ); hit.y = - 1.75;
		thief.lookAt( new THREE.Vector3( 0, - 1.75, 0 ) );
		await tween( 2.2, k => { thief.position.lerpVectors( start, hit, k ); thief.position.y = - 1.75 + Math.abs( Math.sin( k * 18 ) ) * 0.12; }, t => t );
		setTxt( 'INTRUDER BLOCKED', 'bad' );
		shieldU.uC.value.copy( col( '#ff2a44', 2 ) );
		FW.burst( thief.getWorldPosition( new THREE.Vector3() ).add( new THREE.Vector3( 0, 1, 0 ) ), 120, [ '#ff2a44', '#ffffff' ], 3 );
		await tween( 1.4, k => { thief.position.lerpVectors( hit, start.clone().multiplyScalar( 1.6 ), easeOut( k ) ); thief.rotation.z = k * 0.8; thief.position.y = - 1.75 + Math.sin( k * Math.PI ) * 1.2; } );
		thief.visible = false; thief.rotation.z = 0;
		shieldU.uC.value.copy( col( COL.cyan, 1.4 ) );
		setTxt( 'NO BURGLARS · ALL SAFE', 'ok' );
		await wait( 2.5 );
		shieldOn = 0;
		setTxt( 'EYE SCANNER · READY' ); busy = false;

	};

	onClick( h.scanner, () => s.actions[ 0 ]() );
	onClick( h.hinge, () => s.actions[ 1 ]() );
	s.update = ( dt, t ) => {

		h.hinge.rotation.y = damp( h.hinge.rotation.y, doorTarget, 3, dt );
		h.wifi.forEach( ( w, i ) => { w.material.opacity = 0.25 + 0.75 * Math.max( 0, Math.sin( t * 3 - i * 0.9 ) ); } );
		shieldU.uT.value = t;
		shieldU.uO.value = damp( shieldU.uO.value, shieldOn * 0.42, 3, dt );
		if ( shieldU.uO.value < 0.01 && ! shieldOn ) shield.visible = false;
		drr.rotation.y += dt * 0.15;
		if ( ! dragging && ! busy ) s.spin.rotation.y = damp( s.spin.rotation.y, Math.sin( t * 0.25 ) * 0.35, 1, dt );

	};

} );

// 7 — Thank you: BLS emblem + fireworks
station( 7, [ 0, 0.4, 14 ], 'high', s => {

	const em = makeEmblem( 1.45 ); s.spin.add( em.g ); s.emblem = em;
	const halo2 = new THREE.Mesh( new THREE.TorusGeometry( 4.2, 0.012, 8, 200 ), glow( COL.cyan, 2, { transparent: true, opacity: 0.6 } ) ); halo2.position.set( 0, 0.4, - 0.8 ); s.spin.add( halo2 );
	const sparkN = 400, sp = new Float32Array( sparkN * 3 ), seeds = [];
	for ( let i = 0; i < sparkN; i ++ ) seeds.push( [ rand( 3.4, 5.6 ), rand( 0, 6.28 ), rand( - 0.6, 0.6 ), rand( 0.1, 0.4 ) ] );
	const sg = new THREE.BufferGeometry(); sg.setAttribute( 'position', new THREE.BufferAttribute( sp, 3 ) );
	const sparks = new THREE.Points( sg, new THREE.PointsMaterial( { size: 0.08, color: col( COL.gold, 2 ), map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false } ) );
	s.spin.add( sparks );
	onClick( em.g, () => { em.cubes.forEach( ( c, i ) => { const r0 = c.rotation.y; tween( 1.2 + i * 0.15, k => { c.rotation.y = r0 + k * Math.PI * 2; } ); } ); FW.burst( em.g.getWorldPosition( new THREE.Vector3() ), 300, [ COL.orange, COL.gold, '#ffffff' ], 6 ); } );
	let timer = 0;
	s.enter = () => { timer = 0.2; };
	s.update = ( dt, t ) => {

		em.g.rotation.y = Math.sin( t * 0.5 ) * 0.4;
		em.g.position.y = Math.sin( t * 0.8 ) * 0.12;
		em.halo.rotation.z += dt * 0.15; halo2.rotation.z -= dt * 0.1;
		seeds.forEach( ( [ r, a, y, v ], i ) => { const aa = a + t * v; sp.set( [ Math.cos( aa ) * r, 0.4 + y + Math.sin( t + i ) * 0.1, Math.sin( aa ) * r * 0.5 - 0.8 ], i * 3 ); } );
		sg.attributes.position.needsUpdate = true;
		timer -= dt;
		if ( timer < 0 && ! reduce ) { timer = rand( 0.7, 1.6 ); FW.burst( s.root.position.clone().add( new THREE.Vector3( rand( - 9, 9 ), rand( 3, 7 ), rand( - 6, - 2 ) ) ), 220 ); }

	};

} );

// ---------------------------------------------------------------- navigation & camera
let cur = - 1, flying = false, flyFrom = - 1;
const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
const frame = [ 0, 0 ], frameT = [ 0, 0 ];
const portrait = () => innerWidth / innerHeight < 1 || innerWidth < 760;
function camFor( i ) {

	const s = stations[ i ];
	const off = s.camOff.clone();
	if ( portrait() ) off.multiplyScalar( 1.55 );
	return { p: s.pos.clone().add( off ), t: s.pos.clone() };

}

function frameFor( i ) {

	const f = FRAMES[ stations[ i ].frame ];
	if ( portrait() ) return [ 0, stations[ i ].frame === 'high' ? - 0.2 : 0.2 ];
	return f;

}

const dotsEl = $( '#dots' );
dotsEl.innerHTML = slidesEl.map( ( e, i ) => `<button aria-label="Slide ${i + 1}" data-i="${i}"></button>` ).join( '' );
dotsEl.addEventListener( 'click', e => { const b = e.target.closest( 'button' ); if ( b ) go( + b.dataset.i ); } );

async function go( i, instant = false ) {

	i = Math.max( 0, Math.min( N - 1, i ) );
	if ( i === cur ) return;
	const prev = cur;
	cur = i;
	if ( prev >= 0 ) stations[ prev ].leave();
	slidesEl.forEach( ( e, j ) => e.classList.toggle( 'on', j === i ) );
	$$( 'button', dotsEl ).forEach( ( b, j ) => b.classList.toggle( 'on', j === i ) );
	$( '#count' ).textContent = String( i + 1 ).padStart( 2, '0' ) + ' / ' + String( N ).padStart( 2, '0' );
	$( '#code' ).innerHTML = slidesEl[ i ].dataset.code;
	$( '#bar i' ).style.width = ( ( i + 1 ) / N * 100 ) + '%';
	document.body.classList.toggle( 'big', i === 0 );
	const name = slidesEl[ i ].dataset.name;
	if ( location.hash.slice( 1 ) !== name ) history.replaceState( null, '', '#' + name );
	window.claude?.hot?.snapshot?.( () => ( { i: cur } ) );
	const to = camFor( i );
	const ff = frameFor( i );
	if ( instant || prev < 0 ) {

		camPos.copy( to.p ); camTgt.copy( to.t ); frame[ 0 ] = frameT[ 0 ] = ff[ 0 ]; frame[ 1 ] = frameT[ 1 ] = ff[ 1 ];
		stations[ i ].enter();
		return;

	}

	flying = true; flyFrom = prev;
	const p0 = camPos.clone(), t0 = camTgt.clone(), f0 = [ ...frame ];
	const dist = p0.distanceTo( to.p );
	const ctrl = p0.clone().add( to.p ).multiplyScalar( 0.5 ).add( new THREE.Vector3( 0, Math.min( 10, 2 + dist * 0.12 ), Math.min( 14, 4 + dist * 0.18 ) ) );
	const dur = Math.min( 3.2, 1.7 + Math.abs( i - prev ) * 0.25 );
	setTimeout( () => stations[ i ].enter(), dur * 600 );
	await tween( dur, k => {

		const a = 1 - k;
		camPos.set( a * a * p0.x + 2 * a * k * ctrl.x + k * k * to.p.x, a * a * p0.y + 2 * a * k * ctrl.y + k * k * to.p.y, a * a * p0.z + 2 * a * k * ctrl.z + k * k * to.p.z );
		camTgt.lerpVectors( t0, to.t, k );
		frame[ 0 ] = f0[ 0 ] + ( ff[ 0 ] - f0[ 0 ] ) * k; frame[ 1 ] = f0[ 1 ] + ( ff[ 1 ] - f0[ 1 ] ) * k;

	} );
	flying = false;

}

const next = () => go( cur + 1 ), prevS = () => go( cur - 1 );
$( '#next' ).onclick = next;
$( '#prev' ).onclick = prevS;
$( '#fs' ).onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch( () => {} ); } catch ( e ) { /* not allowed */ } };
addEventListener( 'keydown', e => {

	if ( e.target.closest && e.target.closest( 'input,textarea' ) ) return;
	const k = e.key;
	if ( [ 'ArrowRight', 'PageDown', ' ', 'Enter', 'ArrowDown' ].includes( k ) ) { if ( k === 'Enter' && e.target.tagName === 'BUTTON' ) return; e.preventDefault(); next(); }
	else if ( [ 'ArrowLeft', 'PageUp', 'Backspace', 'ArrowUp' ].includes( k ) ) { e.preventDefault(); prevS(); }
	else if ( k === 'Home' ) go( 0 );
	else if ( k === 'End' ) go( N - 1 );
	else if ( k === 'f' || k === 'F' ) $( '#fs' ).onclick();
	else if ( /^[1-8]$/.test( k ) ) go( + k - 1 );

} );

document.addEventListener( 'click', e => {

	const b = e.target.closest( '[data-act]' );
	if ( ! b ) return;
	const [ key, arg ] = b.dataset.act.split( ':' );
	if ( key === 'go' ) return go( + arg );
	const map = { q: 1, tl: 2, car: 4, radar: 5, home: 6 };
	const fn = stations[ map[ key ] ]?.actions[ arg ];
	if ( fn ) fn();

} );

// pointer: drag to turn, click 3D objects, swipe to change slide
const mouse = new THREE.Vector2(), ndc = new THREE.Vector2();
const ray = new THREE.Raycaster();
let dragging = false, down = null;
function pick( x, y ) {

	ndc.set( x / innerWidth * 2 - 1, - ( y / innerHeight ) * 2 + 1 );
	ray.setFromCamera( ndc, camera );
	const list = clickables.filter( o => stations[ cur ] && isIn( o, stations[ cur ].root ) );
	const hit = ray.intersectObjects( list, true )[ 0 ];
	return hit && hit.object.userData.click;

}

function isIn( o, root ) { for ( let p = o; p; p = p.parent ) if ( p === root ) return true; return false; }
canvas.addEventListener( 'pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), lx: e.clientX }; canvas.setPointerCapture( e.pointerId ); } );
canvas.addEventListener( 'pointermove', e => {

	mouse.set( e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1 );
	if ( down ) {

		const dx = e.clientX - down.lx; down.lx = e.clientX;
		if ( Math.abs( e.clientX - down.x ) > 6 ) dragging = true;
		if ( dragging && stations[ cur ] ) { stations[ cur ].vel = dx * 0.006; stations[ cur ].spin.rotation.y += dx * 0.006; }

	} else canvas.style.cursor = pick( e.clientX, e.clientY ) ? 'pointer' : 'grab';

} );
canvas.addEventListener( 'pointerup', e => {

	if ( ! down ) return;
	const dx = e.clientX - down.x, dt = performance.now() - down.t;
	if ( ! dragging ) { const fn = pick( e.clientX, e.clientY ); if ( fn ) fn(); }
	else if ( e.pointerType === 'touch' && dt < 320 && Math.abs( dx ) > 80 ) { stations[ cur ].vel = 0; dx < 0 ? next() : prevS(); }
	down = null; setTimeout( () => { dragging = false; }, 0 );

} );

// ---------------------------------------------------------------- pinned labels
const tags = $$( '[data-anchor]' );
const v3 = new THREE.Vector3();
function placeTags() {

	for ( const el of tags ) {

		const slide = el.closest( '.slide' );
		if ( ! slide.classList.contains( 'on' ) ) continue;
		const a = stations[ slidesEl.indexOf( slide ) ].anchors[ el.dataset.anchor ];
		if ( ! a ) continue;
		a.getWorldPosition( v3 ).project( camera );
		const x = ( v3.x + 1 ) / 2 * innerWidth, y = ( 1 - v3.y ) / 2 * innerHeight;
		el.style.transform = `translate(${x}px,${y}px) translate(-50%,0)`;

	}

}

// ---------------------------------------------------------------- resize & loop
function resize() {

	const w = innerWidth, h = innerHeight;
	renderer.setSize( w, h, false );
	composer.setSize( w, h );
	bloom.setSize( w * 0.5, h * 0.5 );
	camera.aspect = w / h;
	camera.updateProjectionMatrix();
	if ( cur >= 0 ) { const f = frameFor( cur ); frameT[ 0 ] = f[ 0 ]; frameT[ 1 ] = f[ 1 ]; if ( ! flying ) { const c = camFor( cur ); camPos.copy( c.p ); camTgt.copy( c.t ); frame[ 0 ] = f[ 0 ]; frame[ 1 ] = f[ 1 ]; } }

}

addEventListener( 'resize', resize );
resize();

const clock = new THREE.Clock();
const tele = $( '#tele' );
let frameN = 0;
const look = new THREE.Vector3(), par = new THREE.Vector2();
function loop() {

	const dt = Math.min( clock.getDelta(), 0.05 ), t = clock.elapsedTime;
	for ( let i = tweens.length - 1; i >= 0; i -- ) {

		const tw = tweens[ i ];
		tw.t += dt;
		const k = Math.min( tw.t / tw.d, 1 );
		tw.fn( tw.e( k ) );
		if ( k >= 1 ) { tweens.splice( i, 1 ); tw.res(); }

	}

	stations.forEach( ( s, i ) => {

		const near = i === cur || ( flying && i === flyFrom );
		s.root.visible = near;
		if ( near ) s.update( dt, t );
		if ( ! dragging && s.vel ) { s.spin.rotation.y += s.vel; s.vel *= 0.92; if ( Math.abs( s.vel ) < 1e-4 ) s.vel = 0; }

	} );
	FW.update( dt );
	dust.rotation.y = Math.sin( t * 0.05 ) * 0.02;
	dust.position.y = Math.sin( t * 0.3 ) * 0.3;
	// camera with gentle parallax + breathing
	par.x = damp( par.x, reduce ? 0 : mouse.x, 2, dt ); par.y = damp( par.y, reduce ? 0 : mouse.y, 2, dt );
	camera.position.copy( camPos ).add( new THREE.Vector3( par.x * 0.8 + Math.sin( t * 0.3 ) * 0.15, - par.y * 0.5 + Math.sin( t * 0.4 ) * 0.1, 0 ) );
	look.copy( camTgt );
	camera.lookAt( look );
	const w = innerWidth, h = innerHeight;
	camera.setViewOffset( w, h, - frame[ 0 ] * w, - frame[ 1 ] * h, w, h );
	gridU.uCam.value.copy( camera.position );
	composer.render();
	placeTags();
	if ( ( frameN = ( frameN + 1 ) % 6 ) === 0 && tele ) tele.innerHTML = `<em>BLS</em> · NAV ${String( cur + 1 ).padStart( 2, '0' )}/${String( N ).padStart( 2, '0' )}\nX ${camera.position.x.toFixed( 1 ).padStart( 6, '0' )}  Y ${camera.position.y.toFixed( 1 ).padStart( 5, '0' )}  Z ${camera.position.z.toFixed( 1 ).padStart( 5, '0' )}  ${flying ? '<em>IN FLIGHT</em>' : 'LOCKED'}`;
	requestAnimationFrame( loop );

}

// ---------------------------------------------------------------- start (cinematic intro)
function start( data ) {

	const fromHash = slidesEl.findIndex( e => e.dataset.name === location.hash.slice( 1 ) );
	const first = Number.isInteger( data?.i ) ? data.i : fromHash >= 0 ? fromHash : 0;
	go( first, true );
	requestAnimationFrame( loop );
	setTimeout( () => $( '#boot' ).classList.add( 'gone' ), 250 );
	if ( first === 0 && ! reduce ) {

		// emblem assembles from far away while the camera glides in
		const em = stations[ 0 ].emblem;
		em.cubes.forEach( ( c, i ) => {

			const from = new THREE.Vector3( rand( - 14, 14 ), rand( - 8, 10 ), rand( - 30, - 12 ) );
			c.position.copy( from );
			c.rotation.set( rand( - 3, 3 ), rand( - 3, 3 ), 0 );
			const r0 = c.rotation.clone();
			tween( 2.4 + i * 0.25, k => { c.position.lerpVectors( from, c.userData.home, k ); c.rotation.set( r0.x * ( 1 - k ), r0.y * ( 1 - k ), 0 ); } ).then( () => { if ( i === 2 ) FW.burst( em.g.getWorldPosition( new THREE.Vector3() ), 280, [ COL.orange, COL.gold, COL.cyan ], 5 ); } );

		} );
		const end = camPos.clone(), beg = end.clone().add( new THREE.Vector3( - 6, 5, 22 ) );
		tween( 3.2, k => { camPos.lerpVectors( beg, end, k ); } );

	}

}

window.claude?.hot?.ready ? window.claude.hot.ready( start ) : start( window.claude?.hot?.data ?? {} );
addEventListener( 'hashchange', () => { const j = slidesEl.findIndex( e => e.dataset.name === location.hash.slice( 1 ) ); if ( j >= 0 ) go( j ); } );

}
