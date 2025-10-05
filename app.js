// Pocket Dice & Spin — Glassy Modern Web App
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

// --- Theme toggle ---
const themeBtn = document.getElementById('theme-toggle');
function setTheme(dark) {
	document.documentElement.classList.toggle('dark', dark);
	localStorage.setItem('pds_theme', dark ? 'dark' : 'light');
	themeBtn.textContent = dark ? '☀️' : '🌙';
}
themeBtn.onclick = () => setTheme(!document.documentElement.classList.contains('dark'));
setTheme(localStorage.getItem('pds_theme') === 'dark');

// --- Dice Roller ---
const diceRow = $('#dice-row');
const diceCountInput = $('#dice-count');
const rollBtn = $('#roll-btn');
let diceCount = 1;
function renderDice(vals=[], rolling=false) {
	diceRow.innerHTML = '';
	for (let i=0; i<diceCount; ++i) {
		const v = vals[i] || 1;
		const d = document.createElement('div');
		d.className = 'dice' + (rolling ? ' rolling' : '');
		d.textContent = v;
		diceRow.appendChild(d);
	}
}
diceCountInput.oninput = e => {
	diceCount = Math.max(1, Math.min(6, +diceCountInput.value||1));
	renderDice();
};
rollBtn.onclick = () => {
	renderDice([], true);
	setTimeout(() => {
		const vals = Array.from({length:diceCount}, ()=>Math.floor(Math.random()*6)+1);
		renderDice(vals);
		addHistory('🎲 Dice', vals.join(', '));
	}, 500);
};
renderDice();

// --- Coin Toss ---
const coin = $('#coin');
const flipBtn = $('#flip-btn');
let coinSide = 'H';
function renderCoin(side, flipping=false) {
	coin.className = 'coin' + (flipping ? ' flipping' : '');
	coin.textContent = side==='H' ? 'Head' : 'Tail';
}
flipBtn.onclick = () => {
	renderCoin(coinSide, true);
	setTimeout(() => {
		coinSide = Math.random()<0.5 ? 'H' : 'T';
		renderCoin(coinSide);
		addHistory('🪙 Coin', coinSide==='H'?'Head':'Tail');
	}, 700);
};
renderCoin(coinSide);

// --- Spin Wheel ---
let spinItems = JSON.parse(localStorage.getItem('pds_spin_items')||'[]');
const spinInput = $('#spin-input');
const spinBtn = $('#spin-btn');
const spinItemsDiv = $('#spin-items');
const wheelCanvas = $('#wheel-canvas');
let spinning = false;
function renderSpinItems() {
	spinItemsDiv.innerHTML = '';
	spinItems.forEach((item, i) => {
		const el = document.createElement('span');
		el.className = 'spin-item';
		el.textContent = item;
		const rm = document.createElement('button');
		rm.className = 'remove';
		rm.textContent = '×';
		rm.onclick = () => {
			spinItems.splice(i,1);
			localStorage.setItem('pds_spin_items', JSON.stringify(spinItems));
			renderSpinItems();
			drawWheel();
		};
		el.appendChild(rm);
		spinItemsDiv.appendChild(el);
	});
}
spinInput.onkeydown = e => {
	if (e.key==='Enter' && spinInput.value.trim()) {
		spinItems.push(spinInput.value.trim());
		localStorage.setItem('pds_spin_items', JSON.stringify(spinItems));
		spinInput.value = '';
		renderSpinItems();
		drawWheel();
	}
};
function drawWheel(selectedIdx=-1) {
	const ctx = wheelCanvas.getContext('2d');
	ctx.clearRect(0,0,220,220);
	const n = spinItems.length;
	if (!n) {
		ctx.fillStyle = '#eee';
		ctx.beginPath(); ctx.arc(110,110,100,0,2*Math.PI); ctx.fill();
		ctx.fillStyle = '#764ba2';
		ctx.font = '18px Poppins';
		ctx.textAlign = 'center';
		ctx.fillText('Add items',110,120);
		return;
	}
	const colors = ['#764ba2','#667eea','#43cea2','#ff6a00','#f7971e','#fd5e53','#00c3ff','#f953c6'];
	for (let i=0; i<n; ++i) {
		ctx.save();
		ctx.beginPath();
		ctx.moveTo(110,110);
		ctx.arc(110,110,100,2*Math.PI*i/n,2*Math.PI*(i+1)/n);
		ctx.closePath();
		ctx.fillStyle = colors[i%colors.length]+(selectedIdx===i?'cc':'99');
		ctx.fill();
		ctx.restore();
		ctx.save();
		ctx.translate(110,110);
		ctx.rotate(2*Math.PI*(i+0.5)/n);
		ctx.textAlign = 'right';
		ctx.font = 'bold 15px Poppins';
		ctx.fillStyle = '#fff';
		ctx.fillText(spinItems[i],90,6);
		ctx.restore();
	}
	// Draw pointer
	ctx.save();
	ctx.beginPath();
	ctx.moveTo(110,10);
	ctx.lineTo(100,30);
	ctx.lineTo(120,30);
	ctx.closePath();
	ctx.fillStyle = '#764ba2';
	ctx.shadowColor = '#764ba2';
	ctx.shadowBlur = 8;
	ctx.fill();
	ctx.restore();
}
spinBtn.onclick = () => {
	if (spinning || spinItems.length<2) return;
	spinning = true;
	const n = spinItems.length;
	const selected = Math.floor(Math.random()*n);
	const slice = 360/n;
	const randomOffset = Math.random()*slice*0.7 - slice*0.35;
	const finalAngle = 360*4 + (360 - (selected*slice + slice/2 + randomOffset));
	let start = null;
	function animate(ts) {
		if (!start) start = ts;
		let elapsed = ts-start;
		let progress = Math.min(1, elapsed/1800);
		// Ease out
		let eased = 1 - Math.pow(1-progress, 3);
		let angle = finalAngle * eased;
		wheelCanvas.style.transform = `rotate(${angle}deg)`;
		if (progress<1) requestAnimationFrame(animate);
		else {
			spinning = false;
			wheelCanvas.style.transform = '';
			drawWheel(selected);
			setTimeout(()=>showModal(`<b>Spin Result</b><br><span style='font-size:1.5em;color:#764ba2;font-weight:700;'>${spinItems[selected]}</span>`), 350);
			addHistory('🎡 Spin', spinItems[selected]);
		}
	}
	requestAnimationFrame(animate);
};
renderSpinItems();
drawWheel();

// --- History ---
let history = JSON.parse(localStorage.getItem('pds_history')||'[]');
const historyList = $('#history-list');
function addHistory(type, result) {
	const entry = {type, result, date: new Date().toLocaleString()};
	history.unshift(entry);
	if (history.length>30) history.length=30;
	localStorage.setItem('pds_history', JSON.stringify(history));
	renderHistory();
}
function renderHistory() {
	historyList.innerHTML = '';
	if (!history.length) {
		historyList.innerHTML = '<li>No history yet.</li>';
		return;
	}
	history.forEach(h => {
		const li = document.createElement('li');
		li.innerHTML = `<b>${h.type}</b>: ${h.result} <span style='font-size:0.9em;color:#764ba2;'>${h.date}</span>`;
		historyList.appendChild(li);
	});
}
renderHistory();
$('#reset-btn').onclick = () => {
	if (confirm('Clear all history?')) {
		history = [];
		localStorage.removeItem('pds_history');
		renderHistory();
	}
};

// --- Modal ---
function showModal(html) {
	const root = $('#modal-root');
	root.innerHTML = `<div class='modal-content'>${html}<br><br><button class='btn' onclick='document.getElementById("modal-root").innerHTML=""'>OK</button></div>`;
	root.className = 'modal';
	root.onclick = e => { if (e.target===root) root.innerHTML=''; root.className=''; };
}
