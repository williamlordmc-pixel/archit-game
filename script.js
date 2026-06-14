// Flappy Friend: a compact canvas game inspired by Flappy Bird.
// Drop your own character.png, jump.mp3, and gameover.mp4 beside this file to replace the built-in fallbacks.

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const startScreen = document.getElementById("startScreen");
const storyScreen = document.getElementById("storyScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const startButton = document.getElementById("startButton");
const nextStoryButton = document.getElementById("nextStoryButton");
const skipStoryButton = document.getElementById("skipStoryButton");
const storyChapter = document.getElementById("storyChapter");
const storyText = document.getElementById("storyText");
const storyProgress = document.getElementById("storyProgress");
const restartButton = document.getElementById("restartButton");
const victoryScreen = document.getElementById("victoryScreen");
const victoryScore = document.getElementById("victoryScore");
const playAgainButton = document.getElementById("playAgainButton");
const gameOverVideo = document.getElementById("gameOverVideo");
const gameOverResults = document.getElementById("gameOverResults");
const finalScoreEl = document.getElementById("finalScore");
const bestScoreEl = document.getElementById("bestScore");
const messageToast = document.getElementById("messageToast");

const GAME_WIDTH = 432;
const GAME_HEIGHT = 720;
const GRAVITY = 0.36;
const JUMP_FORCE = -7.5;
const PIPE_WIDTH = 72;
const PIPE_GAP = 190;
const PIPE_SPACING = 245;
const GROUND_HEIGHT = 82;
const PLAYER_SIZE = 48;
const WIN_SCORE = 39;

const milestoneMessages = {
  5: ["Archit ne safar ki pehli rukawat paar kar li!", "Sudhanshu tak pahuchne ki umeed jag gayi hai!"],
  10: ["Jay Mutthmare peeche reh raha hai, Archit aage badh raha hai!", "Archit himmat mat harna, papa Sudhanshu intezar kar rahe hain!"],
  20: ["Aadha safar poora! Archit ab Sudhanshu ke aur kareeb hai.", "Jay Mutthmare ka khatra badh raha hai, sambhal kar Archit!"],
  30: ["Bas 9 kadam aur! Sudhanshu ab bahut kareeb hain.", "Aakhri jung shuru! Archit ko Jay Mutthmare se bachao!"]
};

const storyMessages = [
  "Archit ke papa Sudhanshu uska door aasman ke paar intezar kar rahe hain.",
  "Archit ko un tak pahuchna hai, lekin beech mein Jay Mutthmare Archit ki marne ki soch raha hai.",
  "Ab tumhe Archit ko darinde Jay Mutthmare se bacha kar Sudhanshu ke paas pahuchana hai."
];

let player;
let pipes;
let clouds;
let score;
let bestScore = Number(localStorage.getItem("flappyFriendBest")) || 0;
let gameState = "start";
let lastTime = 0;
let pipeTimer = 0;
let groundOffset = 0;
let toastTimeout;
let announcedMilestones;
let storyIndex = 0;

const characterImage = new Image();
characterImage.src = "character.png";
let hasCharacterImage = false;
characterImage.addEventListener("load", () => {
  hasCharacterImage = true;
});

const pillarImage = new Image();
pillarImage.src = "pillar.png";
let hasPillarImage = false;
pillarImage.addEventListener("load", () => {
  hasPillarImage = true;
});

const jumpSound = new Audio("jump.mp3");
jumpSound.preload = "auto";

function playSound(sound) {
  // Browsers only allow sound after a user gesture, and missing placeholder files should not stop the game.
  sound.currentTime = 0;
  sound.play().catch(() => {});
}

function resetGame() {
  player = {
    x: 94,
    y: GAME_HEIGHT * 0.38,
    velocity: 0,
    rotation: 0
  };
  pipes = [];
  clouds = createClouds();
  score = 0;
  pipeTimer = PIPE_SPACING;
  groundOffset = 0;
  announcedMilestones = new Set();
  scoreEl.textContent = score;
  hideToast();
}

function createClouds() {
  return Array.from({ length: 6 }, (_, index) => ({
    x: index * 94 + Math.random() * 60,
    y: 46 + Math.random() * 190,
    width: 74 + Math.random() * 54,
    speed: 0.16 + Math.random() * 0.14
  }));
}

function resetGameOverScreen() {
  gameOverVideo.pause();
  gameOverVideo.currentTime = 0;
  gameOverResults.classList.add("hidden");
}

function showGameOverResults() {
  finalScoreEl.textContent = `Score: ${score}`;
  bestScoreEl.textContent = `Best: ${bestScore}`;
  gameOverResults.classList.remove("hidden");
}

function startGame() {
  resetGame();
  resetGameOverScreen();
  player.velocity = JUMP_FORCE;
  gameState = "playing";
  startScreen.classList.add("hidden");
  storyScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
  gameOverScreen.setAttribute("aria-hidden", "true");
  victoryScreen.classList.add("hidden");
  victoryScreen.setAttribute("aria-hidden", "true");
  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function openStory() {
  storyIndex = 0;
  gameState = "story";
  startScreen.classList.add("hidden");
  storyScreen.classList.remove("hidden");
  renderStoryStep();
}

function renderStoryStep() {
  storyChapter.textContent = `Chapter ${storyIndex + 1}`;
  storyText.textContent = storyMessages[storyIndex];
  storyText.style.animation = "none";
  void storyText.offsetWidth;
  storyText.style.animation = "";
  nextStoryButton.textContent = storyIndex === storyMessages.length - 1 ? "Start Adventure" : "Next";
  storyProgress.innerHTML = storyMessages
    .map((_, index) => `<span class="story-dot${index === storyIndex ? " active" : ""}"></span>`)
    .join("");
}

function advanceStory() {
  if (storyIndex < storyMessages.length - 1) {
    storyIndex += 1;
    renderStoryStep();
    return;
  }

  startGame();
}

function endGame() {
  if (gameState !== "playing") return;

  gameState = "over";
  hideToast();
  bestScore = Math.max(bestScore, score);
  localStorage.setItem("flappyFriendBest", String(bestScore));
  resetGameOverScreen();
  gameOverScreen.classList.remove("hidden");
  gameOverScreen.setAttribute("aria-hidden", "false");

  gameOverVideo.currentTime = 0;
  gameOverVideo.play().catch(() => {
    showGameOverResults();
  });
}

function winGame() {
  if (gameState !== "playing") return;

  gameState = "won";
  hideToast();
  bestScore = Math.max(bestScore, score);
  localStorage.setItem("flappyFriendBest", String(bestScore));
  victoryScore.textContent = `Final Score: ${score}`;
  victoryScreen.classList.remove("hidden");
  victoryScreen.setAttribute("aria-hidden", "false");
}

function jump() {
  if (gameState === "start") {
    startGame();
    return;
  }

  if (gameState === "over") {
    return;
  }

  player.velocity = JUMP_FORCE;
  playSound(jumpSound);
}

function addPipe() {
  const minTop = 90;
  const maxTop = GAME_HEIGHT - GROUND_HEIGHT - PIPE_GAP - 110;
  const topHeight = minTop + Math.random() * (maxTop - minTop);

  pipes.push({
    x: GAME_WIDTH + PIPE_WIDTH,
    topHeight,
    bottomY: topHeight + PIPE_GAP,
    scored: false
  });
}

function update(delta) {
  const speedScale = Math.min(delta / 16.67, 2);

  player.velocity += GRAVITY * speedScale;
  player.y += player.velocity * speedScale;
  player.rotation = Math.max(-0.55, Math.min(0.9, player.velocity / 10));
  groundOffset = (groundOffset + 2.2 * speedScale) % 36;

  pipeTimer += 2.45 * speedScale;
  if (pipeTimer >= PIPE_SPACING) {
    addPipe();
    pipeTimer = 0;
  }

  pipes.forEach((pipe) => {
    pipe.x -= 2.45 * speedScale;

    if (!pipe.scored && pipe.x + PIPE_WIDTH < player.x) {
      pipe.scored = true;
      score += 1;
      scoreEl.textContent = score;
      checkMilestone();
      if (score === WIN_SCORE) {
        winGame();
      }
    }
  });

  pipes = pipes.filter((pipe) => pipe.x + PIPE_WIDTH > -10);

  clouds.forEach((cloud) => {
    cloud.x -= cloud.speed * speedScale;
    if (cloud.x + cloud.width < -10) {
      cloud.x = GAME_WIDTH + Math.random() * 120;
      cloud.y = 42 + Math.random() * 210;
    }
  });

  if (player.y < -PLAYER_SIZE || player.y + PLAYER_SIZE > GAME_HEIGHT - GROUND_HEIGHT) {
    endGame();
  }

  if (pipes.some(collidesWithPipe)) {
    endGame();
  }
}

function collidesWithPipe(pipe) {
  const padding = 8;
  const playerLeft = player.x + padding;
  const playerRight = player.x + PLAYER_SIZE - padding;
  const playerTop = player.y + padding;
  const playerBottom = player.y + PLAYER_SIZE - padding;
  const pipeLeft = pipe.x;
  const pipeRight = pipe.x + PIPE_WIDTH;

  const overlapsX = playerRight > pipeLeft && playerLeft < pipeRight;
  const hitsTop = playerTop < pipe.topHeight;
  const hitsBottom = playerBottom > pipe.bottomY;

  return overlapsX && (hitsTop || hitsBottom);
}

function checkMilestone() {
  if (!milestoneMessages[score] || announcedMilestones.has(score)) return;

  announcedMilestones.add(score);
  const options = milestoneMessages[score];
  showToast(options[Math.floor(Math.random() * options.length)]);
}

function showToast(message) {
  clearTimeout(toastTimeout);
  messageToast.textContent = message;
  messageToast.classList.remove("hidden");
  toastTimeout = setTimeout(hideToast, 2600);
}

function hideToast() {
  clearTimeout(toastTimeout);
  messageToast.classList.add("hidden");
}

function draw() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawSky();
  drawClouds();
  drawPipes();
  drawGround();
  drawPlayer();
}

function drawSky() {
  const sky = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  sky.addColorStop(0, "#7dd8ff");
  sky.addColorStop(0.68, "#bcedff");
  sky.addColorStop(1, "#f9d078");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.beginPath();
  ctx.arc(350, 84, 34, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds() {
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  clouds.forEach((cloud) => {
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, cloud.width * 0.36, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x + cloud.width * 0.28, cloud.y + 4, cloud.width * 0.28, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x - cloud.width * 0.26, cloud.y + 5, cloud.width * 0.26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawPipes() {
  pipes.forEach((pipe) => {
    drawPipeSegment(pipe.x, 0, PIPE_WIDTH, pipe.topHeight, true);
    drawPipeSegment(pipe.x, pipe.bottomY, PIPE_WIDTH, GAME_HEIGHT - GROUND_HEIGHT - pipe.bottomY, false);
  });
}

function drawPipeSegment(x, y, width, height, isTop) {
  if (hasPillarImage) {
    drawCustomPillar(x, y, width, height, isTop);
    return;
  }

  const capHeight = 26;
  const pipeGradient = ctx.createLinearGradient(x, 0, x + width, 0);
  pipeGradient.addColorStop(0, "#208e55");
  pipeGradient.addColorStop(0.45, "#5fd97c");
  pipeGradient.addColorStop(1, "#167545");

  ctx.fillStyle = pipeGradient;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
  ctx.fillRect(x + width - 11, y, 8, height);

  const capY = isTop ? y + height - capHeight : y;
  ctx.fillStyle = "#38bd68";
  ctx.fillRect(x - 8, capY, width + 16, capHeight);
  ctx.strokeStyle = "rgba(31, 36, 48, 0.28)";
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 8, capY, width + 16, capHeight);
}

function drawCustomPillar(x, y, width, height, isTop) {
  ctx.save();

  if (isTop) {
    ctx.translate(x + width / 2, y + height / 2);
    ctx.rotate(Math.PI);
    ctx.drawImage(pillarImage, -width / 2, -height / 2, width, height);
  } else {
    ctx.drawImage(pillarImage, x, y, width, height);
  }

  ctx.restore();
}

function drawGround() {
  const groundY = GAME_HEIGHT - GROUND_HEIGHT;
  ctx.fillStyle = "#d9994d";
  ctx.fillRect(0, groundY, GAME_WIDTH, GROUND_HEIGHT);
  ctx.fillStyle = "#63be61";
  ctx.fillRect(0, groundY, GAME_WIDTH, 16);

  ctx.strokeStyle = "rgba(111, 75, 34, 0.28)";
  ctx.lineWidth = 3;
  for (let x = -36 - groundOffset; x < GAME_WIDTH + 36; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, groundY + 32);
    ctx.lineTo(x + 18, GAME_HEIGHT);
    ctx.stroke();
  }
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x + PLAYER_SIZE / 2, player.y + PLAYER_SIZE / 2);
  ctx.rotate(player.rotation);

  if (hasCharacterImage) {
    ctx.drawImage(characterImage, -PLAYER_SIZE / 2, -PLAYER_SIZE / 2, PLAYER_SIZE, PLAYER_SIZE);
  } else {
    drawFallbackPlayer();
  }

  ctx.restore();
}

function drawFallbackPlayer() {
  // This cheerful fallback keeps the game playable if the custom image cannot load.
  ctx.fillStyle = "#ffd44d";
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER_SIZE / 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ff9f43";
  ctx.beginPath();
  ctx.moveTo(16, -2);
  ctx.lineTo(31, 5);
  ctx.lineTo(16, 13);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(8, -10, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1f2430";
  ctx.beginPath();
  ctx.arc(10, -10, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(31, 36, 48, 0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function gameLoop(time) {
  if (gameState !== "playing") return;

  const delta = time - lastTime;
  lastTime = time;
  update(delta);
  draw();

  if (gameState === "playing") {
    requestAnimationFrame(gameLoop);
  }
}

function drawIdleScene() {
  resetGame();
  draw();
}

startButton.addEventListener("click", openStory);
nextStoryButton.addEventListener("click", advanceStory);
skipStoryButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
playAgainButton.addEventListener("click", startGame);
gameOverVideo.addEventListener("ended", showGameOverResults);
gameOverVideo.addEventListener("error", showGameOverResults);
canvas.addEventListener("pointerdown", jump);

window.addEventListener("keydown", (event) => {
  if (event.code === "Space" || event.code === "ArrowUp") {
    event.preventDefault();
    if (gameState === "story") {
      advanceStory();
      return;
    }
    jump();
  }
});

window.addEventListener("resize", draw);

drawIdleScene();

// Add ?ending=1 to the URL to preview the victory screen without changing gameplay.
if (new URLSearchParams(window.location.search).get("ending") === "1") {
  score = WIN_SCORE;
  scoreEl.textContent = score;
  victoryScore.textContent = `Final Score: ${score}`;
  startScreen.classList.add("hidden");
  storyScreen.classList.add("hidden");
  victoryScreen.classList.remove("hidden");
  victoryScreen.setAttribute("aria-hidden", "false");
  gameState = "won";
}
