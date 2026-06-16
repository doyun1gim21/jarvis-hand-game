const species = [
  { name: "황소개구리", image: "bullfrog.PNG", invasive: true },
  { name: "뉴트리아", image: "nutria.PNG", invasive: true },
  { name: "파랑볼우럭", image: "bluegill.PNG", invasive: true },
  { name: "큰입배스", image: "bass.PNG", invasive: true },
  { name: "꽃매미", image: "lanternfly.PNG", invasive: true },
  { name: "단풍잎돼지풀", image: "maple_ragweed.PNG", invasive: true },
  { name: "남생이", image: "native_turtle.PNG", invasive: false },
  { name: "수달", image: "otter.PNG", invasive: false },
  { name: "붕어", image: "crucian.PNG", invasive: false },
  { name: "진달래", image: "azalea.PNG", invasive: false }
];

const difficultySettings = {
  easy: { spawnInterval: 1600, speedMultiplier: 0.7, maxTargets: 4, label: "쉬움" },
  normal: { spawnInterval: 1100, speedMultiplier: 1.1, maxTargets: 6, label: "보통" },
  hard: { spawnInterval: 750, speedMultiplier: 1.8, maxTargets: 9, label: "어려움" }
};

let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playClickSound() {
  initAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(800, audioCtx.currentTime);
  gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.05);
}

function playStartSound() {
  initAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(150, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.4);
  gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
  gain.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.4);
}

function playSuccessSound() {
  initAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(850, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(60, audioCtx.currentTime + 0.28);
  gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
  gain.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.28);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.28);
}

function playWarningSound() {
  initAudio();
  const now = audioCtx.currentTime;
  [0, 0.08].forEach((delay) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, now + delay);
    gain.gain.setValueAtTime(0.15, now + delay);
    gain.gain.linearRampToValueAtTime(0.01, now + delay + 0.06);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + 0.06);
  });
}

function playMissSound() {
  initAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(130, audioCtx.currentTime);
  gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
  gain.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.12);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.12);
}

const arena = document.querySelector("#arena");
const crosshair = document.querySelector("#crosshair");
const scoreEl = document.querySelector("#score");
const highScoreEl = document.querySelector("#highScore"); 
const timeEl = document.querySelector("#time");
const leftEl = document.querySelector("#left");
const messageEl = document.querySelector("#message");
const startBtn = document.querySelector("#startBtn");
const resetBtn = document.querySelector("#resetBtn");
const aiStatusEl = document.querySelector("#ai-status");
const videoElement = document.getElementById("webcam");
const canvasElement = document.getElementById("output-canvas");
const canvasCtx = canvasElement.getContext("2d");

const menuOverlay = document.querySelector("#menuOverlay");
const gameLayout = document.querySelector(".game-layout");

const reportPanel = document.querySelector("#reportPanel");
const invasiveReportList = document.querySelector("#invasiveReportList");
const nativeReportList = document.querySelector("#nativeReportList");

let score = 0;
let highScore = localStorage.getItem("shootingGame_high") ? parseInt(localStorage.getItem("shootingGame_high")) : 0; 
let timeLeft = 45;
let missedInvasive = 0; 
let playing = false;

let currentControlMode = "mouse"; 
let currentPlayMode = "normal";   
let currentDiff = "normal";       

let caughtLog = {};

let timer = null;
let spawnTimer = null;
let moveTimer = null;
let animateTimer = null; 
let targets = [];

let targetX = 0;  
let targetY = 0;  
let currentX = 0; 
let currentY = 0; 
const easeAmount = 0.25; 

let isThumbFolded = false; 

highScoreEl.textContent = highScore;

const cards = document.querySelectorAll(".mode-card");
cards.forEach(card => {
  card.addEventListener("click", () => {
    playClickSound();
    
    const type = card.getAttribute("data-type");
    document.querySelectorAll(`.mode-card[data-type="${type}"]`).forEach(c => c.classList.remove("active"));
    card.classList.add("active");
    
    const radio = card.querySelector("input[type='radio']");
    radio.checked = true;
    
    if (type === "control") {
      currentControlMode = radio.value;
      if (currentControlMode === "ai") {
        gameLayout.classList.add("show-ai");
        document.getElementById("webcamPanel").style.display = "flex";
        initCamera(); 
      } else {
        gameLayout.classList.remove("show-ai");
        document.getElementById("webcamPanel").style.display = "none";
        stopCamera(); 
      }
    } else if (type === "game") {
      currentPlayMode = radio.value;
    }
  });
});

const diffButtons = document.querySelectorAll(".diff-btn");
diffButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    playClickSound();
    
    diffButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const radio = btn.querySelector("input[type='radio']");
    radio.checked = true;
    currentDiff = radio.value;
  });
});

function randomBetween(min, max) { return Math.random() * (max - min) + min; }
function randomItem(list) { return list[Math.floor(Math.random() * list.length)]; }
function setMessage(text) { messageEl.textContent = text; }

function updateStats() {
  scoreEl.textContent = score;
  timeEl.textContent = currentPlayMode === "infinite" ? "∞" : timeLeft;
  leftEl.textContent = missedInvasive;
  if (score > highScore) {
    highScore = score;
    highScoreEl.textContent = highScore;
  }
}

function createShotFlash(x, y) {
  const flash = document.createElement("span");
  flash.className = "shot-flash";
  flash.style.left = `${x}px`;
  flash.style.top = `${y}px`;
  arena.appendChild(flash);
  setTimeout(() => flash.remove(), 250);
}

function createScorePopup(x, y, text, isPositive) {
  const popup = document.createElement("div");
  popup.className = `score-popup ${isPositive ? 'plus' : 'minus'}`;
  popup.textContent = text;
  popup.style.left = `${x}px`;
  popup.style.top = `${y}px`;
  arena.appendChild(popup);
  setTimeout(() => popup.remove(), 600);
}

function triggerRecoilEffects(isSuccess) {
  const flashClass = isSuccess ? "flash-success" : "flash-fail";
  arena.classList.add(flashClass);
  crosshair.classList.add("shoot-pump");
  setTimeout(() => {
    arena.classList.remove(flashClass);
    crosshair.classList.remove("shoot-pump");
  }, 60);
}

// 🔥 [리팩토링]: 화면 정체 방지 - 순환형 무한 스폰 시스템
function spawnTarget() {
  if (!playing) return;
  
  const activeSettings = difficultySettings[currentDiff];

  // 만약 화면에 생물이 꽉 찼다면?
  if (targets.length >= activeSettings.maxTargets) {
    // 현재 화면에 있는 생물 중 '가장 먼저 태어난 토착종(invasive가 false)'을 찾습니다.
    const oldestNative = targets.find(t => !t.done && !t.species.invasive);
    
    if (oldestNative) {
      // 찾았다면, 새 생물에게 자리를 주기 위해 조용히 자연 방생(패널티 없음) 처리합니다.
      removeTarget(oldestNative);
    } else {
      // 화면이 온통 교란종으로만 꽉 찬 특수 상황이라면, 새로운 생물 스폰을 잠시 대기합니다.
      return; 
    }
  }

  const item = randomItem(species);
  const rect = arena.getBoundingClientRect();
  
  const data = {
    species: item,
    done: false,
    x: randomBetween(20, rect.width - 140),
    y: randomBetween(20, rect.height - 160),
    vx: randomBetween(-1.5, 1.5) * activeSettings.speedMultiplier,
    vy: randomBetween(-1.2, 1.2) * activeSettings.speedMultiplier,
    element: document.createElement("div")
  };

  data.element.className = "target";
  data.element.innerHTML = `
    <div class="creature-box">
      <img src="images/${item.image}" onerror="this.src='${item.image}'" class="animal-img" alt="${item.name}">
    </div>
    <span class="animal-name">${item.name}</span>
  `;
  
  data.element.style.left = `${data.x}px`;
  data.element.style.top = `${data.y}px`;

  arena.appendChild(data.element);
  targets.push(data);
}

function moveTargets() {
  const rect = arena.getBoundingClientRect();
  targets.forEach((t) => {
    if (t.done) return;
    t.x += t.vx;
    t.y += t.vy;
    if (t.x <= 0 || t.x >= rect.width - 120) t.vx *= -1;
    if (t.y <= 0 || t.y >= rect.height - 140) t.vy *= -1;
    t.element.style.left = `${t.x}px`;
    t.element.style.top = `${t.y}px`;
  });
}

function updateSmoothCrosshair() {
  if (currentControlMode !== "ai" || !playing) return;
  currentX += (targetX - currentX) * easeAmount;
  currentY += (targetY - currentY) * easeAmount;
  crosshair.style.left = `${currentX}px`;
  crosshair.style.top = `${currentY}px`;
  animateTimer = requestAnimationFrame(updateSmoothCrosshair);
}

function removeTarget(data) {
  data.done = true;
  data.element.remove();
  targets = targets.filter(t => t !== data);
  updateStats();
}

function checkHit(x, y) {
  if (!playing) return;
  createShotFlash(x, y);

  let hitAnything = false;
  let isTargetInvasive = false; 
  const arenaRect = arena.getBoundingClientRect();
  const absoluteShotX = arenaRect.left + x;
  const absoluteShotY = arenaRect.top + y;

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    if (t.done) continue;
    const tRect = t.element.getBoundingClientRect();

    if (
      absoluteShotX >= tRect.left && absoluteShotX <= tRect.right &&
      absoluteShotY >= tRect.top && absoluteShotY <= tRect.bottom
    ) {
      hitAnything = true;
      
      const name = t.species.name;
      if (!caughtLog[name]) {
        caughtLog[name] = { count: 0, invasive: t.species.invasive };
      }
      caughtLog[name].count++;

      if (t.species.invasive) {
        score += 10;
        isTargetInvasive = true; 
        setMessage(`교란종 [${t.species.name}] 저격 성공! (+10)`);
        createScorePopup(x, y, "+10", true);
        playSuccessSound(); 
      } else {
        score -= 15;
        isTargetInvasive = false; 
        setMessage(`[경고] 토착생물 [${t.species.name}] 오인 사격! (-15)`);
        createScorePopup(x, y, "-15", false);
        playWarningSound(); 
      }
      removeTarget(t);
      break;
    }
  }

  if (!hitAnything) {
    score -= 1;
    setMessage("오인 사격 혹은 조준 실패! (-1)");
    createScorePopup(x, y, "MISS", false);
    triggerRecoilEffects(false); 
    playMissSound(); 
  } else {
    triggerRecoilEffects(isTargetInvasive); 
  }
  updateStats();
}

arena.addEventListener("mousemove", (e) => {
  if (currentControlMode !== "mouse" || !playing) return;
  const rect = arena.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;
  
  crosshair.style.left = `${mouseX}px`;
  crosshair.style.top = `${mouseY}px`;
  crosshair.style.opacity = "1";
});

arena.addEventListener("click", (e) => {
  if (currentControlMode !== "mouse" || !playing) return;
  const rect = arena.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  const clickY = e.clientY - rect.top;
  checkHit(clickX, clickY);
});

function displayMissionReport() {
  invasiveReportList.innerHTML = "";
  nativeReportList.innerHTML = "";

  let hasInvasive = false;
  let hasNative = false;

  for (const key in caughtLog) {
    const data = caughtLog[key];
    const listItem = document.createElement("div");
    listItem.className = "report-item";
    listItem.innerHTML = `<span class="item-name">${key}</span> <span class="item-count">${data.count}마리</span>`;

    if (data.invasive) {
      invasiveReportList.appendChild(listItem);
      hasInvasive = true;
    } else {
      nativeReportList.appendChild(listItem);
      hasNative = true;
    }
  }

  if (!hasInvasive) {
    invasiveReportList.innerHTML = `<div class="report-empty">적중한 교란종이 없습니다.</div>`;
  }
  if (!hasNative) {
    nativeReportList.innerHTML = `<div class="report-empty">오인 격발된 토착종이 없습니다.</div>`;
  }

  reportPanel.classList.remove("id-hidden");
}

function startGame() {
  if (playing) return; 
  
  playStartSound();
  
  score = 0;
  timeLeft = 45;
  missedInvasive = 0;
  playing = true;
  targets.forEach(t => t.element.remove());
  targets = [];
  
  caughtLog = {};
  reportPanel.classList.add("id-hidden");

  updateStats();
  
  menuOverlay.classList.add("hidden");
  crosshair.style.opacity = "1";
  document.body.style.overflow = "hidden";

  const diffName = difficultySettings[currentDiff].label;
  const modeName = currentPlayMode === "normal" ? "일반 모드" : "무한 오버드라이브 모드";

  if (currentControlMode === "mouse") {
    setMessage(`[${diffName} - ${modeName}] 마우스로 대상을 락온하고 클릭해 사격하세요!`);
  } else {
    setMessage(`[${diffName} - ${modeName}] 검지 끝으로 조준하고 엄지를 구부려 격발하세요!`);
    updateSmoothCrosshair(); 
  }

  clearInterval(timer);
  clearInterval(spawnTimer);
  clearInterval(moveTimer);

  const activeInterval = difficultySettings[currentDiff].spawnInterval;
  spawnTimer = setInterval(spawnTarget, activeInterval);
  moveTimer = setInterval(moveTargets, 16);
  
  if (currentPlayMode === "normal") {
    timer = setInterval(() => {
      timeLeft--;
      updateStats();
      if (timeLeft <= 0) {
        endGame();
      }
    }, 1000);
  }
}

function endGame() {
  playing = false;
  clearInterval(timer);
  clearInterval(spawnTimer);
  clearInterval(moveTimer);
  if (animateTimer) cancelAnimationFrame(animateTimer);
  
  crosshair.style.opacity = "0";
  document.body.style.overflow = "";

  const oldHigh = parseInt(localStorage.getItem("shootingGame_high") || "0");
  if (score >= oldHigh) {
    localStorage.setItem("shootingGame_high", score);
    setMessage(`🎉 최고 기록 경신! 시스템 최고 스코어 마킹: ${score}점!`);
  } else {
    setMessage(`작전 종료. 최종 점수: ${score}점 (최고 스코어 레코드: ${oldHigh}점)`);
  }
  
  displayMissionReport();

  setTimeout(() => {
    menuOverlay.classList.remove("hidden");
    menuOverlay.scrollTop = 0; 
  }, 2500);
}

resetBtn.addEventListener("click", () => {
  playClickSound();
  
  playing = false;
  clearInterval(timer);
  clearInterval(spawnTimer);
  clearInterval(moveTimer);
  if (animateTimer) cancelAnimationFrame(animateTimer);
  targets.forEach(t => t.element.remove());
  targets = [];
  crosshair.style.opacity = "0";
  document.body.style.overflow = "";
  
  displayMissionReport();

  menuOverlay.classList.remove("hidden");
  menuOverlay.scrollTop = 0; 
  setMessage("작전이 강제 중단되었습니다. 메뉴를 재설정하십시오.");
});

function onResults(results) {
  if (currentControlMode !== "ai" || !playing) return;
  canvasCtx.save();
  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
  
  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    const landmarks = results.multiHandLandmarks[0];
    
    const indexTip = landmarks[8];
    const arenaRect = arena.getBoundingClientRect();
    
    targetX = (1 - indexTip.x) * arenaRect.width;
    targetY = indexTip.y * arenaRect.height;

    const thumbTip = landmarks[4];   
    const indexKnuckle = landmarks[5];
    const middleKnuckle = landmarks[9];
    
    const handScale = Math.sqrt(
      Math.pow(indexKnuckle.x - middleKnuckle.x, 2) +
      Math.pow(indexKnuckle.y - middleKnuckle.y, 2)
    );

    const distance2D = Math.sqrt(
      Math.pow(thumbTip.x - indexKnuckle.x, 2) +
      Math.pow(thumbTip.y - indexKnuckle.y, 2)
    );

    const shootRatio = distance2D / (handScale * 2.2);

    aiStatusEl.innerHTML = `AI SYSTEM | TRIGGER FACTOR: <span style="color:#00f2fe; font-size:14px; font-weight:700;">${shootRatio.toFixed(2)}</span>`;

    if (shootRatio < 0.85) { 
      if (!isThumbFolded) {
        isThumbFolded = true; 
        checkHit(currentX, currentY); 
      }
    } else if (shootRatio > 1.05) {
      isThumbFolded = false; 
    }
  } else {
    aiStatusEl.textContent = "화면에 손총 모양(👉)을 정확히 조준하세요";
  }
  canvasCtx.restore();
}

const hands = new Hands({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}` });
hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.55, minTrackingConfidence: 0.6 });
hands.onResults(onResults);

let camera = null;
function initCamera() {
  if (camera) return;
  aiStatusEl.textContent = "방해 요소 제거 및 웹캠 스캔 중...";
  camera = new Camera(videoElement, {
    onFrame: async () => { if(currentControlMode === "ai") await hands.send({ image: videoElement }); },
    width: 320, height: 240
  });
  camera.start().then(() => { aiStatusEl.textContent = "JARVIS TARGETING ACTIVE"; });
}

function stopCamera() {
  if (!camera) return;
  const stream = videoElement.srcObject;
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
  }
  videoElement.srcObject = null;
  camera = null;
  aiStatusEl.textContent = "AI 모드가 비활성화되었습니다";
}

startBtn.addEventListener("click", startGame);