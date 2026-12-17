// Slide content for the Unit 3 presentation.
// Each slide: title, tag (section label), shot (3D camera shot name), mood (robot mood), html (panel content).
// Interactive markup used by main.js:
//   .flip                 -> flip card (front/back), speaks data-say
//   [data-say]            -> speak text aloud
//   .reveal[data-target]  -> show hidden answers (.ans) inside the target element
//   .pick[data-ok]        -> quick-check option: data-ok="1" is correct
//   .toggle[data-ok]      -> choose between two words (ever / never …)

const flip = ( emoji, word, meaning ) => `
	<button class="flip" data-say="${word}">
		<span class="face front"><span class="emo">${emoji}</span><b>${word}</b></span>
		<span class="face back">${meaning}</span>
	</button>`;

const picks = ( name, opts ) => `<div class="picks" data-group="${name}">${opts.map( ( [ t, ok ] ) => `<button class="pick" data-ok="${ok ? 1 : 0}">${t}</button>` ).join( '' )}</div>`;

const toggle = ( before, a, b, ok, after ) => `<li>${before} <span class="tog"><button class="toggle" data-ok="${ok === a ? 1 : 0}">${a}</button><button class="toggle" data-ok="${ok === b ? 1 : 0}">${b}</button></span> ${after}</li>`;

const blank = ( ans ) => `<span class="blank"><span class="ans">${ans}</span></span>`;

export const SLIDES = [
	{
		tag: 'Unit 3', shot: 'title', mood: 'wave',
		html: `
		<div class="title-slide">
			<img class="logo-big" src="assets/logo.jpg" alt="Bilingual Learning School logo">
			<p class="kicker">English • Cambridge Primary Path 4 • Grade 4</p>
			<h1>Is Technology<br><span class="grad">Good or Bad?</span></h1>
			<p class="sub">Unit 3 Revision • Technology and Robots</p>
			<p class="teacher">Teacher: Abdullateef Mostafa • Semester One</p>
			<p class="hint">Press <kbd>→</kbd> or click <b>Next</b> to start the journey</p>
		</div>`
	},
	{
		tag: 'Big Question', shot: 'overview', mood: 'talk', title: 'Our Unit 3 Mission',
		html: `
		<p class="lead">What do the pictures have in common? Which technology do <b>you</b> use?</p>
		<div class="goals">
			<div class="goal" style="--c:#ff7a3d"><span>🗣️</span><b>Talk</b> about technology</div>
			<div class="goal" style="--c:#3ad1e6"><span>❓</span><b>Learn</b> how to ask questions</div>
			<div class="goal" style="--c:#a86bff"><span>✉️</span><b>Write</b> an email</div>
			<div class="goal" style="--c:#38d39f"><span>📊</span><b>Give</b> a poster presentation</div>
			<div class="goal" style="--c:#ffc542"><span>🤖</span><b>Design</b> a robot</div>
		</div>
		<div class="map">
			<div><b>3A</b> Technology in our lives • Present perfect: <i>Have you ever …?</i> • Long <i>o</i> • Email</div>
			<div><b>3B</b> Sci-fi &amp; the ELSA story • <i>used to / didn't use to</i> • Holograms • Big Challenge</div>
		</div>`
	},
	{
		tag: 'Key Words 1', shot: 'phone', mood: 'happy', title: 'Technology Words',
		html: `
		<p class="lead">Click a card to flip it and hear the word. 🔊</p>
		<div class="cards">
			${flip( '💡', 'invention', 'something new that someone creates for the first time' )}
			${flip( '🌐', 'Internet', 'the network that connects computers all over the world' )}
			${flip( '✅', 'allow', 'to let someone do something' )}
			${flip( '🔌', 'connect', 'to join two things together' )}
			${flip( '🔎', 'search engine', 'a website that finds information on the Internet' )}
			${flip( '⚙️', 'technology', 'machines and tools made using science' )}
			${flip( '🖥️', 'screen', 'the flat part of a computer or phone where you see things' )}
			${flip( '📱', 'mobile device', 'a small computer you can carry, like a phone or tablet' )}
		</div>`
	},
	{
		tag: '3A Reading', shot: 'robotClose', mood: 'think', title: 'Technology and Medicine',
		html: `
		<p class="lead"><b>Reading strategy:</b> the main idea is often in the <u>first sentence</u>. Details support it.</p>
		<div class="paras">
			<div class="para"><span class="n">1</span><span class="emo">🩺</span><p><b>Doctors sometimes need to see inside the body.</b> They can identify illnesses and broken bones.</p></div>
			<div class="para"><span class="n">2</span><span class="emo">🦴</span><p><b>Technology takes clear pictures of the inside of our bodies.</b> Doctors use X-rays and scans.</p></div>
			<div class="para"><span class="n">3</span><span class="emo">❤️</span><p><b>Technology helps the body work better.</b> Hearing aids, pacemakers, ventilators and artificial limbs.</p></div>
		</div>
		<div class="check">
			<p>Quick check: A <b>pacemaker</b> helps …</p>
			${picks( 'med', [ [ 'the ears', 0 ], [ 'the heart', 1 ], [ 'people breathe', 0 ] ] )}
		</div>`
	},
	{
		tag: 'Key Words 2', shot: 'drone', mood: 'happy', title: 'Smart Machines',
		html: `
		<p class="lead">Flip the cards. Which ones do you use every day?</p>
		<div class="cards">
			${flip( '📱', 'smartphone', 'a phone that works like a small computer' )}
			${flip( '🚁', 'drone', 'a small flying robot' )}
			${flip( '📡', 'sensor', 'a part that detects things, like other cars' )}
			${flip( '💾', 'software', 'the programs a computer uses' )}
			${flip( '👨‍💻', 'program', 'to give a computer instructions' )}
			${flip( '🧩', 'app', 'a small program on a phone or tablet' )}
			${flip( '🎞️', 'animation', 'moving pictures made with a computer' )}
		</div>`
	},
	{
		tag: '3A Reading', shot: 'drone', mood: 'talk', title: 'How Can Technology Change My Life?',
		html: `
		<div class="qa">
			<h3>🚁 Will drones deliver my shopping?</h3>
			<p><b>Maybe!</b> Trucks take <b>two or three days</b>. Small flying robots called <b>octocopters</b> can carry up to <b>2 kg</b> and bring your things only <b>30 minutes</b> after you pay!</p>
		</div>
		<div class="qa">
			<h3>🚗 Will cars need drivers?</h3>
			<p><b>Maybe not!</b> Car manufacturers are building cars that drive themselves using <b>sensors</b>. In the U.S.A. there is a fake city, <b>Mcity</b>, to test them. The <b>software</b> talks to other cars and traffic lights.</p>
		</div>
		<div class="think">💭 Can you think of any problems with drones?</div>`
	},
	{
		tag: '3A Reading', shot: 'phone', mood: 'think', title: 'AI, Tiny Computers and AR Games',
		html: `
		<div class="grid2">
			<div class="qa"><h3>🧠 What's AI?</h3><p>When a computer learns from wrong answers, it has <b>artificial intelligence</b>. Smart assistants dial numbers, check the weather and switch on lights.</p></div>
			<div class="qa"><h3>👓 How small?</h3><p>Some computers are so small you can <b>wear</b> them – on your glasses! Ask "Where is a park?" and a map appears.</p></div>
			<div class="qa"><h3>🎮 Games</h3><p><b>Augmented reality</b> adds digital images and animations to the real world. Find game creatures in your town!</p></div>
			<div class="qa"><h3>⚖️ Good or bad?</h3><p>Robots may <b>replace</b> some jobs… but there will be more jobs <b>programming</b> computers.</p></div>
		</div>
		<div class="check">
			<p>Best summary of the article?</p>
			${picks( 'sum', [ [ 'Technology is changing medicine.', 0 ], [ 'Technology is changing leisure activities and transportation.', 1 ], [ 'Technology is changing education.', 0 ] ] )}
		</div>`
	},
	{
		tag: 'Key Words 3', shot: 'phone', mood: 'happy', title: 'Picture Words',
		html: `
		<p class="lead">Match the word with its meaning. Click the correct meaning!</p>
		<div class="matchq"><b data-say="image">🖼️ image</b>${picks( 'k1', [ [ 'a picture or photo of something', 1 ], [ 'to show', 0 ] ] )}</div>
		<div class="matchq"><b data-say="selfie">🤳 selfie</b>${picks( 'k2', [ [ 'a person that makes things', 0 ], [ 'a photo you take of yourself', 1 ] ] )}</div>
		<div class="matchq"><b data-say="display">📺 display</b>${picks( 'k3', [ [ 'to show', 1 ], [ 'a picture or photo', 0 ] ] )}</div>
		<div class="matchq"><b data-say="manufacturer">🏭 manufacturer</b>${picks( 'k4', [ [ 'a photo of yourself', 0 ], [ 'a person or company that makes things', 1 ] ] )}</div>`
	},
	{
		tag: 'Grammar', shot: 'robotLeft', mood: 'talk', title: 'Have You Ever …?',
		html: `
		<div class="rule"><b>Present perfect questions</b> – we talk about <u>past experiences</u> when we don't say <i>when</i>.
			<div class="formula"><span>Have</span> + you + <span>ever</span> + <span class="pp">past participle</span> … ?</div>
			<div class="ex" data-say="Have you ever lived for a week without technology?">🔊 Have you <b>ever lived</b> for a week without technology?</div>
			<div class="ex" data-say="Have you ever been on a bus with no driver?">🔊 Have you <b>ever been</b> on a bus with no driver?</div>
		</div>
		<p class="lead">Build a question! Click one from each column.</p>
		<div class="builder">
			<div class="col" data-col="0"><button>been to</button><button>caught</button><button>eaten</button><button>made</button><button>seen</button></div>
			<div class="col" data-col="1"><button>kangaroo meat?</button><button>an amusement park?</button><button>a cake?</button><button>a train?</button><button>a dolphin?</button></div>
		</div>
		<div class="built" id="built">Have you ever … ?</div>
		<p class="small">Answers: <b>Yes, I have.</b> / <b>No, I haven't.</b> • I have <b>never</b> seen a dolphin.</p>`
	},
	{
		tag: 'Spelling', shot: 'robotLeft', mood: 'happy', title: 'The Long o Sound',
		html: `
		<p class="lead">Long <b>o</b> can be spelled <span class="tagc ow">ow</span> <span class="tagc oa">oa</span> <span class="tagc oe">oe</span>. Click each word to hear it and see its spelling.</p>
		<div class="words">
			${[ [ 'blow', 'ow' ], [ 'road', 'oa' ], [ 'oboe', 'oe' ], [ 'show', 'ow' ], [ 'goal', 'oa' ], [ 'toe', 'oe' ], [ 'throw', 'ow' ], [ 'coat', 'oa' ], [ 'know', 'ow' ], [ 'slow', 'ow' ], [ 'goat', 'oa' ], [ 'snow', 'ow' ], [ 'boat', 'oa' ], [ 'soap', 'oa' ] ].map( ( [ w, s ] ) => `<button class="word" data-say="${w}" data-s="${s}">${w.replace( s, `<i>${s}</i>` )}</button>` ).join( '' )}
		</div>
		<div class="song" data-say="Row, row, row your boat. Soap, soap, soap your goat. Throw, throw, throw the snow.">🎵 Row, row, row your b<b>oa</b>t … S<b>oa</b>p, s<b>oa</b>p, s<b>oa</b>p your g<b>oa</b>t … Thr<b>ow</b>, thr<b>ow</b>, thr<b>ow</b> the sn<b>ow</b> … 🔊</div>`
	},
	{
		tag: 'Oracy & Writing', shot: 'overview', mood: 'talk', title: 'Ask Questions & Write an Email',
		html: `
		<div class="grid2">
			<div class="qa"><h3>🔍 Find out more</h3><p>Why …? Because … • How about …? • Why did they have balloons?</p></div>
			<div class="qa"><h3>✅ Check understanding</h3><p>Can you repeat that? • What does … mean? • Is that clear? • Do you agree?</p></div>
		</div>
		<div class="email">
			<div class="ehead"><span>From: shamsa457@kidsworld.com</span><span>Subject: <b>Awesome day at the tech fair!</b> <em>← subject</em></span></div>
			<p>Hi Babu, <em>← greeting</em><br>Today I went to a technology fair. I was really <b>surprised at</b> some of the inventions… The coolest thing was a pair of high-tech sneakers that change color! You are <b>curious about</b> new inventions. I'll attach a photo 📎 <em>← attachment</em>. I'm really <b>happy with</b> it.<br>Take care, <em>← closing</em><br>Shamsa</p>
		</div>
		<p class="small"><b>Adjective + preposition:</b> curious <b>about</b> • happy <b>with</b> • surprised <b>at</b> • interested <b>in</b> • worried <b>about</b> • good <b>for</b> • famous <b>for</b></p>`
	},
	{
		tag: 'Key Words 4', shot: 'robotClose', mood: 'puzzled', title: 'Humans and Robots',
		html: `
		<p class="lead">Flip the cards. Can a robot do these things?</p>
		<div class="cards">
			${flip( '🧑', 'owner', 'a person who has possession of something' )}
			${flip( '♀️', 'female', 'the opposite of male' )}
			${flip( '🧍', 'human being', 'a person' )}
			${flip( '🧠', 'memory', 'something you don\'t forget, or a place to keep information' )}
			${flip( '🌿', 'natural', 'the opposite of artificial' )}
			${flip( '🤨', 'eyebrow', 'a line of hair on your face, above the eye' )}
			${flip( '😄', 'facial expression', 'showing emotions through your face' )}
			${flip( '😮', 'react', 'respond to new information or something that happens' )}
			${flip( '😕', 'puzzled', 'confused' )}
			${flip( '🙌', 'body language', 'a gesture; how you move your body to show feelings' )}
		</div>`
	},
	{
		tag: '3B Reading', shot: 'title', mood: 'think', title: 'Sci-fi: Inventing New Worlds!',
		html: `
		<div class="paras">
			<div class="para"><span class="n">1</span><span class="emo">📚</span><p><b>Science fiction (sci-fi)</b> is a type of literature and film about imaginary or future worlds: time travel, technology, space…</p></div>
			<div class="para"><span class="n">2</span><span class="emo">🚀</span><p><b>Inventors later make sci-fi ideas real!</b> Jules Verne, more than 150 years ago, predicted <b>submarines</b> and <b>space rockets</b>.</p></div>
			<div class="para"><span class="n">3</span><span class="emo">🎧</span><p><b>Writers imagine amazing inventions:</b> an ear device to understand any language, smart wallpaper that changes color, a drink that makes you smaller!</p></div>
		</div>
		<div class="think">💭 Which invention would be the most useful? Which would be the most fun?</div>`
	},
	{
		tag: '3B Story', shot: 'robotClose', mood: 'talk', title: 'ELSA by Ivor Williams',
		html: `
		<p class="lead"><b>E</b>xperimental <b>L</b>ive-in <b>S</b>ervice <b>A</b>pparatus – a domestic robot that keeps a diary. Click each entry.</p>
		<div class="tabs">
			<button class="tab on" data-tab="0">🗣️ Language</button><button class="tab" data-tab="1">❓ Questions</button><button class="tab" data-tab="2">🎵 Music</button><button class="tab" data-tab="3">✉️ Messages</button>
		</div>
		<div class="tabpanes">
			<div class="pane on"><p><b>Feb 16, 2036.</b> ELSA looks like a <b>human being</b> and has a big <b>memory</b>. After a language upgrade she uses contractions – "I don't", "they're" – so her voice sounds more <b>natural</b>.</p></div>
			<div class="pane"><p><b>Mar 11, 2036.</b> She <b>used to</b> say "Affirmative", "Negative" or "Insufficient Data". Now she says "It depends". Her owner raised her <b>eyebrows</b> – a <b>facial expression</b>!</p></div>
			<div class="pane"><p><b>Apr 20, 2036.</b> ELSA <b>didn't use to</b> select music. Now she secretly makes playlists! Her owner looks <b>puzzled</b>. ELSA understands her <b>body language</b>.</p></div>
			<div class="pane"><p><b>May 16, 2036.</b> ELSA <b>used to</b> be like an answering machine. Now she reads and sends messages… to other ELSAs! Her secret: an <b>independent mind</b>. Will she tell her owner? Maybe… or maybe not! 😮</p></div>
		</div>
		<div class="think">💭 Do you think robots are dangerous? Why or why not?</div>`
	},
	{
		tag: 'Grammar', shot: 'robotLeft', mood: 'happy', title: 'Used to / Didn\'t use to',
		html: `
		<div class="rule"><b>used to</b> = habits or situations in the past that are <u>no longer true</u>.
			<div class="ex" data-say="I used to be like an answering machine.">🔊 I <b>used to</b> be like an answering machine.</div>
			<div class="ex" data-say="I didn't use to select any music myself.">🔊 I <b>didn't use to</b> select any music myself.</div>
			<div class="ex" data-say="Did you use to have a radio?">🔊 <b>Did</b> you <b>use to</b> have a radio?</div>
		</div>
		<div class="thennow">
			<div class="then"><h4>👵 Then (Grandma)</h4><ul><li>took buses to school</li><li>sat on wooden chairs</li><li>ate in the cafeteria</li></ul></div>
			<div class="now"><h4>🧒 Now (2050)</h4><ul><li>driverless taxis</li><li>flying chairs</li><li>the Space Cafeteria</li></ul></div>
		</div>
		<div class="check"><p>She ______ sit on flying chairs.</p>${picks( 'ut', [ [ 'used to', 0 ], [ 'didn\'t use to', 1 ], [ 'didn\'t used to', 0 ] ] )}</div>`
	},
	{
		tag: 'Listening', shot: 'phone', mood: 'talk', title: 'Dr. Ava Long: Tech at School',
		html: `
		<p class="lead">Technology expert Dr. Ava Long talks about <b>video games</b> 🎮 and <b>holograms</b> 🌐. True or false?</p>
		<div class="tf">
			<div><span>Pilots use video games to learn how to fly.</span>${picks( 't1', [ [ 'T', 1 ], [ 'F', 0 ] ] )}</div>
			<div><span>Students learning with the video game don't need a teacher.</span>${picks( 't2', [ [ 'T', 0 ], [ 'F', 1 ] ] )}</div>
			<div><span>Holograms are 3D pictures made from paper.</span>${picks( 't3', [ [ 'T', 0 ], [ 'F', 1 ] ] )}</div>
			<div><span>Using holograms, you can see things that aren't really there.</span>${picks( 't4', [ [ 'T', 1 ], [ 'F', 0 ] ] )}</div>
		</div>
		<div class="think">💭 Is it better to learn English through a computer game or with a teacher? Why?</div>`
	},
	{
		tag: 'Worksheet • Part A', shot: 'overview', mood: 'happy', title: 'Vocabulary Review',
		html: `
		<p class="lead">A1. Complete the sentences. Click <b>Show answers</b> to check.</p>
		<ol class="ws" id="wsA1">
			<li>I typed my question into a ${blank( 'search engine' )} to find the answer.</li>
			<li>My tablet is a small ${blank( 'mobile device' )} that I can carry everywhere.</li>
			<li>Can you ${blank( 'connect' )} the printer to the computer, please?</li>
			<li>Our teacher doesn't ${blank( 'allow' )} phones in the classroom.</li>
			<li>Sara took a ${blank( 'selfie' )} with her new phone.</li>
			<li>I downloaded two new ${blank( 'apps' )} for learning English.</li>
			<li>The ${blank( 'screen' )} on my laptop is broken.</li>
			<li>Car ${blank( 'manufacturers' )} make thousands of cars every year.</li>
			<li>This cartoon was made with computer ${blank( 'animation' )}.</li>
			<li>You need special ${blank( 'software' )} to edit videos.</li>
		</ol>
		<button class="reveal" data-target="wsA1">👁️ Show answers</button>
		<p class="lead" style="margin-top:12px">A2. puzzled → <span class="spoil">confused</span> • expressions → <span class="spoil">the looks on your face</span> • natural → <span class="spoil">normal and real</span> <span class="small">(click to reveal)</span></p>`
	},
	{
		tag: 'Worksheet • Part B', shot: 'robotLeft', mood: 'think', title: 'Grammar Review',
		html: `
		<p class="lead">B1. <i>used to</i> or <i>didn't use to</i>?</p>
		<ol class="ws" id="wsB1">
			<li>People ${blank( 'used to write' )} letters. Now they send emails.</li>
			<li>My grandpa ${blank( 'didn\'t use to have' )} a mobile phone. He got one last year.</li>
			<li>Children ${blank( 'used to play' )} outside more before video games.</li>
			<li>${blank( 'Did' )} you ${blank( 'use to watch' )} cartoons when you were small?</li>
		</ol>
		<button class="reveal" data-target="wsB1">👁️ Show answers</button>
		<p class="lead">B2. Click the correct word.</p>
		<ul class="ws toggles">
			${toggle( 'Have you', 'ever', 'never', 'ever', 'taken a selfie with a robot?' )}
			${toggle( 'I have', 'ever', 'never', 'never', 'seen a real robot. I\'d love to see one!' )}
			${toggle( 'My brother has', 'ever', 'never', 'never', 'played that game. He doesn\'t like it.' )}
		</ul>
		<p class="lead">B3. <i>for, about</i> or <i>in</i>?</p>
		<ul class="ws toggles">
			${toggle( 'I\'m very interested', 'in', 'for', 'in', 'robots and computers.' )}
			${toggle( 'She is worried', 'in', 'about', 'about', 'her English test.' )}
			${toggle( 'Saudi Arabia is famous', 'for', 'about', 'for', 'its dates.' )}
		</ul>`
	},
	{
		tag: 'Worksheet • Parts C & D', shot: 'robotClose', mood: 'happy', title: 'ELSA, the Classroom Robot',
		html: `
		<div class="story" data-say="Hi! My name is ELSA. I am a robot, not a human being. I work in a school in Dubai, and I help children learn English. I can show expressions on my screen face: happy, sad and puzzled. Schools didn't use to have robots, but now many schools have them. I can connect to the internet and use a search engine to answer questions. I'm not very good at body language because my arms move slowly. The children love taking selfies with me! Have you ever met a robot?">
			<b>🔊 Listen:</b> Hi! My name is ELSA. I am a robot, not a human being. I work in a school in Dubai, and I help children learn English. I can show expressions on my screen face: happy, sad and puzzled. Schools <b>didn't use to</b> have robots, but now many schools have them. I can connect to the internet and use a search engine to answer questions. I'm not very good at body language because my arms move slowly. The children love taking selfies with me! <b>Have you ever</b> met a robot?
		</div>
		<div class="tf">
			<div><span>ELSA is a human being.</span>${picks( 'c1', [ [ 'T', 0 ], [ 'F', 1 ] ] )}</div>
			<div><span>ELSA helps children learn English.</span>${picks( 'c2', [ [ 'T', 1 ], [ 'F', 0 ] ] )}</div>
			<div><span>ELSA can show her feelings on her screen.</span>${picks( 'c3', [ [ 'T', 1 ], [ 'F', 0 ] ] )}</div>
			<div><span>ELSA is very good at body language.</span>${picks( 'c4', [ [ 'T', 0 ], [ 'F', 1 ] ] )}</div>
		</div>
		<p class="small"><b>Part D – Writing:</b> 40–50 words about your grandparents' life. Use <i>used to / didn't use to</i> 4 times and end with a <i>Have you ever …?</i> question.</p>
		<details class="model"><summary>✍️ See a model answer</summary><p>When my grandparents were young, they didn't use to have mobile phones. They used to write letters to their friends. They didn't use to watch TV every day. They used to play outside with their friends after school. They didn't use to have apps or screens. Have you ever written a letter?</p></details>`
	},
	{
		tag: 'The Big Challenge', shot: 'game', mood: 'wave', title: 'Ready for Robot Quest?',
		html: `
		<p class="lead">🌍 <b>How can we imagine the world in 10 years' time?</b> Think about entertainment, medicine, travel, education and home.</p>
		<div class="steps"><span>1 Brainstorm</span><span>2 Work together</span><span>3 Practice</span><span>4 Present</span><span>5 Listen</span><span>6 Reflect</span></div>
		<div class="gamecard">
			<h2>🤖 Robot Quest</h2>
			<p><b>100 questions</b> • 5 levels • timer • power-ups • team mode</p>
			<div class="lvlrow">
				<span style="--c:#ff7a3d">🔤 Key Words</span><span style="--c:#3ad1e6">🚁 Tech World</span><span style="--c:#a86bff">✈️ Have You Ever?</span><span style="--c:#38d39f">⏳ Then &amp; Now</span><span style="--c:#ffc542">🤖 ELSA &amp; Friends</span>
			</div>
			<button class="cta" id="launchGame">▶ Play the 100-Question Game</button>
		</div>`
	}
];
