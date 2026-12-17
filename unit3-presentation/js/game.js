// Robot Quest – a 100-question game on Unit 3.
import { QUESTIONS, LEVELS } from './questions.js';
import { play, speak } from './sfx.js';

const $ = ( s, r = document ) => r.querySelector( s );
const shuffle = ( a ) => { a = [ ...a ]; for ( let i = a.length - 1; i > 0; i -- ) { const j = Math.floor( Math.random() * ( i + 1 ) ); [ a[ i ], a[ j ] ] = [ a[ j ], a[ i ] ]; } return a; };
const esc = ( s ) => String( s ).replace( /[&<>"]/g, ( c ) => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } )[ c ] );
const LETTERS = [ 'A', 'B', 'C', 'D' ];
const BEST_KEY = 'unit3-robot-quest-best';

export function initGame( world, { onClose } ) {
	const root = $( '#game' );
	const st = { mode: 'solo', timer: 20, level: 0, list: [], i: 0, answered: false, teams: [], turn: 0, streak: 0, bestStreak: 0, timeLeft: 0, tick: null, life: { fifty: 2, time: 2 }, missed: [], orbStates: [], blockStart: 0 };

	function best() { try { return JSON.parse( localStorage.getItem( BEST_KEY ) ) || {}; } catch { return {}; } }
	function saveBest( level, score ) {
		const b = best();
		if ( ! b[ level ] || score > b[ level ] ) { b[ level ] = score; try { localStorage.setItem( BEST_KEY, JSON.stringify( b ) ); } catch { /* storage unavailable */ } return true; }
		return false;
	}

	// ---------------------------------------------------------- menu
	function menu() {
		stopTimer();
		world.showOrbs( false );
		world.robotMood( 'wave' );
		const b = best();
		root.innerHTML = `
		<div class="g-menu">
			<button class="g-close" data-act="close" title="Back to slides">✕</button>
			<img class="g-logo" src="assets/logo.jpg" alt="">
			<h1>🤖 Robot Quest</h1>
			<p class="g-sub">Unit 3 • Is technology good or bad? • 100 questions</p>
			<div class="g-opts">
				<div class="seg" data-opt="mode"><button data-v="solo" class="${st.mode === 'solo' ? 'on' : ''}">👤 Solo</button><button data-v="teams" class="${st.mode === 'teams' ? 'on' : ''}">👥 2 Teams</button></div>
				<div class="seg" data-opt="timer"><button data-v="20" class="${st.timer === 20 ? 'on' : ''}">⏱ 20s</button><button data-v="30" class="${st.timer === 30 ? 'on' : ''}">⏱ 30s</button><button data-v="0" class="${st.timer === 0 ? 'on' : ''}">∞ No timer</button></div>
			</div>
			<div class="g-levels">
				${LEVELS.map( ( l ) => `<button class="lvl" data-level="${l.id}" style="--c:${l.color}"><span class="li">${l.icon}</span><b>Level ${l.id}: ${l.name}</b><small>${l.desc}</small><em>20 questions${b[ l.id ] ? ` • 🏆 ${b[ l.id ]}` : ''}</em></button>` ).join( '' )}
				<button class="lvl all" data-level="0" style="--c:#ff4f8b"><span class="li">🏆</span><b>Marathon: All 100</b><small>Every level, one after another</small><em>100 questions${b[ 0 ] ? ` • 🏆 ${b[ 0 ]}` : ''}</em></button>
			</div>
			<p class="g-keys">Keys: <kbd>1</kbd>–<kbd>4</kbd> or <kbd>A</kbd>–<kbd>D</kbd> to answer • <kbd>Enter</kbd> next question</p>
		</div>`;
	}

	// ---------------------------------------------------------- start
	function start( level ) {
		st.level = level;
		const pool = level ? QUESTIONS.filter( ( q ) => q.l === level ) : LEVELS.flatMap( ( l ) => shuffle( QUESTIONS.filter( ( q ) => q.l === l.id ) ) );
		st.list = ( level ? shuffle( pool ) : pool ).map( ( q ) => ( { ...q, opts: shuffle( [ q.a, ...q.w ] ) } ) );
		st.i = 0; st.streak = 0; st.bestStreak = 0; st.missed = []; st.turn = 0;
		st.teams = st.mode === 'teams' ? [ { name: 'Team Orange', color: '#ff7a3d', score: 0, right: 0 }, { name: 'Team Blue', color: '#3ad1e6', score: 0, right: 0 } ] : [ { name: 'You', color: '#ffc542', score: 0, right: 0 } ];
		st.life = st.mode === 'teams' ? [ { fifty: 2, time: 2 }, { fifty: 2, time: 2 } ] : [ { fifty: 3, time: 3 } ];
		st.orbStates = [];
		st.blockStart = 0;
		world.showOrbs( true );
		world.setOrbs( [] );
		play( 'levelup' );
		world.burst( 150, 1 );
		show();
	}

	function levelOf( q ) { return LEVELS.find( ( l ) => l.id === q.l ); }

	// ---------------------------------------------------------- question
	function show() {
		const q = st.list[ st.i ];
		const lv = levelOf( q );
		// a new block of 20 starts → reset orbs (marathon)
		if ( st.i % 20 === 0 ) {
			st.orbStates = [];
			if ( st.i > 0 ) { play( 'levelup' ); world.burst( 160, 1.1 ); banner( `${lv.icon} Level ${lv.id}: ${lv.name}` ); }
		}
		st.orbStates[ st.i % 20 ] = 'now';
		world.setOrbs( st.orbStates );
		st.answered = false;
		world.robotMood( 'think' );
		const team = st.teams[ st.turn ];
		const life = st.life[ st.turn ];
		root.innerHTML = `
		<div class="g-hud">
			<button class="g-close" data-act="menu" title="Menu">☰</button>
			<div class="g-lv" style="--c:${lv.color}">${lv.icon} ${lv.name}</div>
			<div class="g-prog"><div style="width:${( st.i / st.list.length ) * 100}%"></div><span>Question ${st.i + 1} / ${st.list.length}</span></div>
			<div class="g-scores">${st.teams.map( ( t, i ) => `<div class="g-score${i === st.turn && st.teams.length > 1 ? ' turn' : ''}" style="--c:${t.color}"><small>${t.name}</small><b>${t.score}</b></div>` ).join( '' )}</div>
			<div class="g-streak${st.streak >= 3 ? ' hot' : ''}">🔥 ${st.streak}</div>
		</div>
		<div class="g-card">
			${st.teams.length > 1 ? `<div class="g-turn" style="--c:${team.color}">${team.name}'s turn!</div>` : ''}
			<div class="g-top">
				${st.timer ? `<svg class="g-timer" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" class="bg"/><circle cx="22" cy="22" r="19" class="fg" id="tRing"/><text x="22" y="27" id="tNum">${st.timer}</text></svg>` : ''}
				<h2 class="g-q">${esc( q.q )}</h2>
			</div>
			<div class="g-answers${q.opts.length === 2 ? ' two' : ''}">
				${q.opts.map( ( o, k ) => `<button class="ans-btn" data-k="${k}"><span class="L">${LETTERS[ k ]}</span><span>${esc( o )}</span></button>` ).join( '' )}
			</div>
			<div class="g-tools">
				<button data-act="fifty" ${life.fifty && q.opts.length > 2 ? '' : 'disabled'}>✂️ 50:50 <small>×${life.fifty}</small></button>
				<button data-act="time" ${life.time && st.timer ? '' : 'disabled'}>⏱ +10s <small>×${life.time}</small></button>
				<button data-act="read">🔊 Read</button>
			</div>
			<div class="g-feedback" id="fb"></div>
		</div>`;
		root.querySelector( '.g-card' ).classList.add( 'pop' );
		play( 'whoosh' );
		startTimer();
	}

	function banner( text ) {
		const b = document.createElement( 'div' );
		b.className = 'g-banner';
		b.textContent = text;
		document.body.appendChild( b );
		setTimeout( () => b.remove(), 2200 );
	}

	// ---------------------------------------------------------- timer
	function startTimer() {
		stopTimer();
		if ( ! st.timer ) return;
		st.timeLeft = st.timer;
		updateTimer();
		st.tick = setInterval( () => {
			st.timeLeft -= 0.1;
			updateTimer();
			if ( st.timeLeft <= 5 && Math.abs( st.timeLeft - Math.round( st.timeLeft ) ) < 0.05 && st.timeLeft > 0 ) play( 'tick' );
			if ( st.timeLeft <= 0 ) { stopTimer(); play( 'timeup' ); answer( - 1 ); }
		}, 100 );
	}
	function stopTimer() { if ( st.tick ) clearInterval( st.tick ); st.tick = null; }
	function updateTimer() {
		const ring = $( '#tRing', root ), num = $( '#tNum', root );
		if ( ! ring ) return;
		const f = Math.min( 1, Math.max( 0, st.timeLeft / st.timer ) );
		ring.style.strokeDashoffset = String( 119.4 * ( 1 - f ) );
		ring.style.stroke = f > 0.5 ? '#38f0a8' : f > 0.25 ? '#ffc542' : '#ff3b5c';
		num.textContent = Math.ceil( Math.max( 0, st.timeLeft ) );
	}

	// ---------------------------------------------------------- answer
	function answer( k ) {
		if ( st.answered ) return;
		st.answered = true;
		stopTimer();
		const q = st.list[ st.i ];
		const team = st.teams[ st.turn ];
		const btns = [ ...root.querySelectorAll( '.ans-btn' ) ];
		const correctK = q.opts.indexOf( q.a );
		const ok = k === correctK;
		btns.forEach( ( b, i ) => { b.disabled = true; if ( i === correctK ) b.classList.add( 'right' ); else if ( i === k ) b.classList.add( 'wrong' ); } );
		root.querySelectorAll( '.g-tools button' ).forEach( ( b ) => { if ( b.dataset.act !== 'read' ) b.disabled = true; } );
		let gained = 0;
		if ( ok ) {
			st.streak ++;
			st.bestStreak = Math.max( st.bestStreak, st.streak );
			const timeBonus = st.timer ? Math.round( 50 * Math.max( 0, st.timeLeft ) / st.timer ) : 25;
			gained = 100 + timeBonus + Math.min( 50, ( st.streak - 1 ) * 10 );
			team.score += gained;
			team.right ++;
			play( 'correct' );
			if ( st.streak > 0 && st.streak % 5 === 0 ) { setTimeout( () => play( 'levelup' ), 300 ); banner( `🔥 ${st.streak} in a row!` ); }
			world.robotMood( 'happy' );
			world.burst( 90 + Math.min( st.streak, 10 ) * 10, 0.9 );
		} else {
			st.streak = 0;
			st.missed.push( q );
			play( 'wrong' );
			world.robotMood( 'sad' );
			world.shake();
		}
		st.orbStates[ st.i % 20 ] = ok ? 'ok' : 'bad';
		world.setOrbs( st.orbStates );
		const last = st.i === st.list.length - 1;
		$( '#fb', root ).innerHTML = `
			<div class="fb ${ok ? 'ok' : 'no'}">
				<b>${ok ? `✅ Correct! +${gained}` : k === - 1 ? `⏰ Time's up! Answer: ${esc( q.a )}` : `❌ Not quite. Answer: ${esc( q.a )}`}</b>
				<span>💡 ${esc( q.t )}</span>
			</div>
			<button class="g-next" data-act="next">${last ? '🏁 See results' : 'Next ▶'}</button>`;
		root.querySelectorAll( '.g-score b' ).forEach( ( el, i ) => { el.textContent = st.teams[ i ].score; } );
		const sEl = root.querySelector( '.g-streak' );
		sEl.textContent = `🔥 ${st.streak}`;
		sEl.classList.toggle( 'hot', st.streak >= 3 );
	}

	function next() {
		if ( ! st.answered ) return;
		if ( st.i >= st.list.length - 1 ) return results();
		st.i ++;
		if ( st.teams.length > 1 ) st.turn = ( st.turn + 1 ) % st.teams.length;
		show();
	}

	function useFifty() {
		const life = st.life[ st.turn ];
		if ( ! life.fifty || st.answered ) return;
		const q = st.list[ st.i ];
		const btns = [ ...root.querySelectorAll( '.ans-btn' ) ];
		const wrong = shuffle( btns.filter( ( b ) => q.opts[ + b.dataset.k ] !== q.a ) ).slice( 0, 2 );
		wrong.forEach( ( b ) => { b.disabled = true; b.classList.add( 'gone' ); } );
		life.fifty --;
		const tb = root.querySelector( '[data-act="fifty"]' );
		tb.disabled = true; tb.querySelector( 'small' ).textContent = `×${life.fifty}`;
		play( 'power' );
	}
	function useTime() {
		const life = st.life[ st.turn ];
		if ( ! life.time || st.answered || ! st.timer ) return;
		st.timeLeft = Math.min( st.timer, st.timeLeft + 10 );
		updateTimer();
		life.time --;
		const tb = root.querySelector( '[data-act="time"]' );
		tb.disabled = true; tb.querySelector( 'small' ).textContent = `×${life.time}`;
		play( 'power' );
	}

	// ---------------------------------------------------------- results
	function results() {
		stopTimer();
		const total = st.list.length;
		const right = st.teams.reduce( ( s, t ) => s + t.right, 0 );
		const pct = Math.round( ( right / total ) * 100 );
		const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 50 ? 1 : 0;
		const top = st.teams.reduce( ( a, b ) => ( b.score > a.score ? b : a ) );
		const isRecord = st.teams.length === 1 && saveBest( st.level, top.score );
		const msg = pct >= 90 ? 'Amazing! You are a technology expert! 🚀' : pct >= 70 ? 'Great job! Your robot is proud of you! 🤖' : pct >= 50 ? 'Good work! Practise a little more. 💪' : 'Keep trying – review the slides and play again! 📚';
		const tie = st.teams.length > 1 && st.teams[ 0 ].score === st.teams[ 1 ].score;
		world.robotMood( stars >= 1 ? 'happy' : 'wave' );
		play( 'fanfare' );
		world.burst( 400, 1.4 );
		setTimeout( () => world.burst( 300, 1.2 ), 900 );
		root.innerHTML = `
		<div class="g-result">
			<div class="stars">${[ 0, 1, 2 ].map( ( i ) => `<span class="${i < stars ? 'on' : ''}" style="animation-delay:${0.3 + i * 0.3}s">★</span>` ).join( '' )}</div>
			<h1>${st.teams.length > 1 ? ( tie ? '🤝 It\'s a tie!' : `🏆 ${top.name} wins!` ) : msg}</h1>
			${st.teams.length > 1 ? `<p class="g-sub">${msg}</p>` : ''}
			<div class="g-stats">
				${st.teams.map( ( t ) => `<div style="--c:${t.color}"><small>${t.name}</small><b>${t.score}</b><em>${t.right} correct${isRecord ? ' • 🎉 New best!' : ''}</em></div>` ).join( '' )}
				<div style="--c:#a86bff"><small>Accuracy</small><b>${pct}%</b><em>${right} / ${total}</em></div>
				<div style="--c:#ff4f8b"><small>Best streak</small><b>🔥 ${st.bestStreak}</b><em>in a row</em></div>
			</div>
			${st.missed.length ? `<details class="g-review"><summary>📋 Review ${st.missed.length} missed question${st.missed.length > 1 ? 's' : ''}</summary><ol>${st.missed.map( ( q ) => `<li>${esc( q.q )}<br><b>✔ ${esc( q.a )}</b> <span>– ${esc( q.t )}</span></li>` ).join( '' )}</ol></details>` : '<p class="g-sub">🌟 Perfect – no mistakes!</p>'}
			<div class="g-actions">
				<button class="cta" data-act="again">🔁 Play again</button>
				<button data-act="menu">☰ Choose level</button>
				<button data-act="close">📽 Back to slides</button>
			</div>
		</div>`;
	}

	// ---------------------------------------------------------- events
	root.addEventListener( 'click', ( e ) => {
		const b = e.target.closest( 'button' );
		if ( ! b ) return;
		if ( b.classList.contains( 'ans-btn' ) ) return answer( + b.dataset.k );
		if ( b.classList.contains( 'lvl' ) ) { play( 'click' ); return start( + b.dataset.level ); }
		const seg = b.closest( '.seg' );
		if ( seg ) {
			seg.querySelectorAll( 'button' ).forEach( ( x ) => x.classList.toggle( 'on', x === b ) );
			if ( seg.dataset.opt === 'mode' ) st.mode = b.dataset.v; else st.timer = + b.dataset.v;
			play( 'click' );
			return;
		}
		const act = b.dataset.act;
		if ( act ) play( 'click' );
		if ( act === 'next' ) next();
		if ( act === 'fifty' ) useFifty();
		if ( act === 'time' ) useTime();
		if ( act === 'read' ) { const q = st.list[ st.i ]; speak( `${q.q.replace( /_+/g, 'blank' )}. ${q.opts.map( ( o, i ) => `${LETTERS[ i ]}: ${o}` ).join( '. ' )}` ); }
		if ( act === 'menu' ) menu();
		if ( act === 'again' ) start( st.level );
		if ( act === 'close' ) close();
	} );

	window.addEventListener( 'keydown', ( e ) => {
		if ( ! document.body.classList.contains( 'gaming' ) ) return;
		if ( e.key === 'Escape' ) return close();
		if ( ! root.querySelector( '.g-card' ) ) return;
		const map = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };
		const k = map[ e.key.toLowerCase() ];
		if ( k !== undefined && ! st.answered ) {
			const btn = root.querySelector( `.ans-btn[data-k="${k}"]` );
			if ( btn && ! btn.disabled ) answer( k );
		}
		if ( ( e.key === 'Enter' || e.key === ' ' ) && st.answered ) { e.preventDefault(); next(); }
	} );

	function open() {
		document.body.classList.add( 'gaming' );
		world.setLayout( 'game' );
		world.setShot( 'game' );
		play( 'start' );
		menu();
	}
	function close() {
		stopTimer();
		world.showOrbs( false );
		root.innerHTML = '';
		onClose();
	}

	return { open, close };
}
