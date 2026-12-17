// Synthesised sound effects and background music (Web Audio API) – no audio files needed.

let ctx = null;
let master = null;
let musicGain = null;
let musicTimer = null;
let sfxOn = true;
let musicOn = false;

export function initAudio() {
	if ( ctx ) { ctx.resume(); return; }
	ctx = new ( window.AudioContext || window.webkitAudioContext )();
	master = ctx.createGain();
	master.gain.value = 0.55;
	master.connect( ctx.destination );
	musicGain = ctx.createGain();
	musicGain.gain.value = 0;
	musicGain.connect( master );
}

export const isSfxOn = () => sfxOn;
export const isMusicOn = () => musicOn;
export function setSfx( v ) { sfxOn = v; }

function tone( freq, start, dur, { type = 'sine', vol = 0.3, slide = 0, out = master, attack = 0.01 } = {} ) {
	const t = ctx.currentTime + start;
	const o = ctx.createOscillator();
	const g = ctx.createGain();
	o.type = type;
	o.frequency.setValueAtTime( freq, t );
	if ( slide ) o.frequency.exponentialRampToValueAtTime( Math.max( 20, freq + slide ), t + dur );
	g.gain.setValueAtTime( 0.0001, t );
	g.gain.exponentialRampToValueAtTime( vol, t + attack );
	g.gain.exponentialRampToValueAtTime( 0.0001, t + dur );
	o.connect( g ).connect( out );
	o.start( t );
	o.stop( t + dur + 0.05 );
}

function noise( start, dur, { vol = 0.25, from = 400, to = 4000, q = 1.5 } = {} ) {
	const t = ctx.currentTime + start;
	const len = Math.floor( ctx.sampleRate * dur );
	const buf = ctx.createBuffer( 1, len, ctx.sampleRate );
	const d = buf.getChannelData( 0 );
	for ( let i = 0; i < len; i ++ ) d[ i ] = Math.random() * 2 - 1;
	const src = ctx.createBufferSource();
	src.buffer = buf;
	const f = ctx.createBiquadFilter();
	f.type = 'bandpass';
	f.Q.value = q;
	f.frequency.setValueAtTime( from, t );
	f.frequency.exponentialRampToValueAtTime( to, t + dur );
	const g = ctx.createGain();
	g.gain.setValueAtTime( 0.0001, t );
	g.gain.exponentialRampToValueAtTime( vol, t + dur * 0.3 );
	g.gain.exponentialRampToValueAtTime( 0.0001, t + dur );
	src.connect( f ).connect( g ).connect( master );
	src.start( t );
}

const SOUNDS = {
	click: () => tone( 880, 0, 0.08, { type: 'triangle', vol: 0.2 } ),
	hover: () => tone( 1320, 0, 0.05, { type: 'sine', vol: 0.06 } ),
	whoosh: () => noise( 0, 0.45, { vol: 0.22, from: 300, to: 3500 } ),
	flip: () => { noise( 0, 0.18, { vol: 0.15, from: 2000, to: 6000, q: 3 } ); tone( 600, 0.02, 0.12, { type: 'triangle', vol: 0.12, slide: 400 } ); },
	pop: () => tone( 400, 0, 0.15, { type: 'sine', vol: 0.3, slide: 600 } ),
	correct: () => [ 523.25, 659.25, 783.99, 1046.5 ].forEach( ( f, i ) => tone( f, i * 0.07, 0.35, { type: 'triangle', vol: 0.22 } ) ),
	wrong: () => { tone( 220, 0, 0.35, { type: 'sawtooth', vol: 0.12, slide: - 90 } ); tone( 160, 0.12, 0.4, { type: 'square', vol: 0.06, slide: - 60 } ); },
	tick: () => tone( 1500, 0, 0.03, { type: 'square', vol: 0.05 } ),
	timeup: () => [ 440, 330, 220 ].forEach( ( f, i ) => tone( f, i * 0.15, 0.25, { type: 'square', vol: 0.08 } ) ),
	power: () => { tone( 300, 0, 0.5, { type: 'sawtooth', vol: 0.08, slide: 1200 } ); noise( 0, 0.5, { vol: 0.1, from: 500, to: 5000 } ); },
	robot: () => [ 700, 500, 900, 600 ].forEach( ( f, i ) => tone( f, i * 0.06, 0.06, { type: 'square', vol: 0.07 } ) ),
	levelup: () => [ 392, 523.25, 659.25, 783.99, 1046.5, 1318.5 ].forEach( ( f, i ) => tone( f, i * 0.08, 0.4, { type: 'triangle', vol: 0.2 } ) ),
	fanfare: () => {
		const n = [ [ 523.25, 0, 0.18 ], [ 523.25, 0.2, 0.18 ], [ 523.25, 0.4, 0.18 ], [ 659.25, 0.6, 0.5 ], [ 587.33, 1.1, 0.18 ], [ 659.25, 1.3, 0.18 ], [ 783.99, 1.5, 0.9 ] ];
		n.forEach( ( [ f, s, d ] ) => { tone( f, s, d, { type: 'triangle', vol: 0.22 } ); tone( f / 2, s, d, { type: 'sine', vol: 0.12 } ); } );
	},
	start: () => { noise( 0, 0.8, { vol: 0.15, from: 200, to: 6000 } ); [ 261.6, 392, 523.25, 783.99 ].forEach( ( f, i ) => tone( f, 0.2 + i * 0.1, 0.8, { type: 'triangle', vol: 0.15 } ) ); }
};

export function play( name ) {
	if ( ! ctx || ! sfxOn || ! SOUNDS[ name ] ) return;
	SOUNDS[ name ]();
}

// Gentle generative "tech" background music.
const SCALE = [ 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25 ];
const CHORDS = [ [ 0, 2, 4 ], [ 5, 0, 2 ], [ 3, 5, 0 ], [ 4, 1, 3 ] ];
let step = 0;

function musicTick() {
	const chord = CHORDS[ Math.floor( step / 8 ) % CHORDS.length ];
	const note = SCALE[ chord[ step % 3 ] ] * ( step % 4 === 3 ? 2 : 1 );
	tone( note, 0, 0.5, { type: 'triangle', vol: 0.05, out: musicGain } );
	if ( step % 8 === 0 ) chord.forEach( ( c ) => tone( SCALE[ c ] / 2, 0, 3.2, { type: 'sine', vol: 0.05, out: musicGain, attack: 0.5 } ) );
	if ( step % 2 === 0 ) tone( 55 * ( 1 + chord[ 0 ] / 8 ), 0, 0.2, { type: 'sine', vol: 0.08, out: musicGain } );
	step ++;
}

export function setMusic( on ) {
	musicOn = on;
	if ( ! ctx ) return;
	musicGain.gain.setTargetAtTime( on ? 1 : 0, ctx.currentTime, 0.4 );
	if ( on && ! musicTimer ) musicTimer = setInterval( musicTick, 400 );
	if ( ! on && musicTimer ) { clearInterval( musicTimer ); musicTimer = null; }
}

// Text-to-speech for pronouncing words and sentences.
export function speak( text, rate = 0.9 ) {
	if ( ! ( 'speechSynthesis' in window ) ) return;
	speechSynthesis.cancel();
	const u = new SpeechSynthesisUtterance( text );
	u.lang = 'en-GB';
	u.rate = rate;
	const v = speechSynthesis.getVoices().find( ( x ) => /en-GB/i.test( x.lang ) ) || speechSynthesis.getVoices().find( ( x ) => /^en/i.test( x.lang ) );
	if ( v ) u.voice = v;
	speechSynthesis.speak( u );
}
