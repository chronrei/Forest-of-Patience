// ========================================
// Platformer Jump 게임 JavaScript 코드
// 플랫폼 점프 게임
// ========================================

// ========================================
// Canvas 설정
// ========================================
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = 1000;
canvas.height = 600;

const bgImage = new Image();
bgImage.src = "image/back.jfif"; // 배경 이미지 파일명

const charIdle = new Image();
charIdle.src = "image/normal-Photoroom.png";      // 가만히 있을 때

const charJump = new Image();
charJump.src = "image/jump-Photoroom.png";      // 점프/넉백

const charClimb = new Image();
charClimb.src = "image/rope-Photoroom.png";    // 밧줄 타기

// ========================================
// 게임 상태 변수
// ========================================

// 게임 상태: 'LOBBY', 'STAGE1', 'STAGE2', 'STAGE3'
let gameState = "LOBBY";

// 플레이어 설정
let player = {
  x: 0,                    // 플레이어 X 좌표
  y: 0,                    // 플레이어 Y 좌표
  width: 30,                 // 플레이어 너비
  height: 30,                // 플레이어 높이
  xSpeed: 0,                 // 플레이어 X 방향 속도
  ySpeed: 0,
  moveSpeed: 2,                 // 플레이어 Y 방향 속도
  jumpPower: -7.5,            // 점프 힘 (음수 = 위쪽)
  gravity: 0.4,              // 중력 가속도
  grounded: false,           // 플레이어가 바닥에 서있는지 여부
  isHit: false,          // 피격 상태 여부
  knockbackTimer: 0,     // 넉백 지속 시간
  invincibleTimer: 0,    // 무적 시간 (연속 피격 방지)
  climbing: false,
  flyMode: false,
  direction: 1    // 1: 오른쪽, -1: 왼쪽
};

// ❤️ [추가] 카메라 변수
let cameraY = 0;

// 플랫폼 배열
let platforms = [];

// [추가] 장애물 배열
let obstacles = [];
let portals = []; // 포탈 배열
let ropes = [];

// 게임 시간 관리
let startTime = Date.now();  // 게임 시작 시간 (밀리초)
let elapsedTime = 0;         // 경과 시간 (초)
let timerRunning = false; // 로비에서는 타이머 정지
let lastTime = performance.now(); // 마지막 프레임 시간
let deltaTime = 0;                // 프레임 간 시간 차이
let tick = 1;                     // 보정 계수 (60FPS 기준 = 1)
let portalCooldown = 0;
let showHitboxes = false; 
const debugBtn = { 
  w: 120, 
  h: 30, 
  get x() { return canvas.width - this.w - 10; }, // 캔버스 우측 상단 (여백 10)
  y: 10 
};

// ========================================
// 키보드 입력 처리
// ========================================
let keys = {};  // 현재 눌려있는 키들을 저장하는 객체

document.addEventListener("keydown", e => {
  // 방향키 입력 시 브라우저 스크롤 방지
  if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].indexOf(e.key) > -1) {
    e.preventDefault();
  }
  keys[e.key] = true;
  // ❤️ [추가] 'a' 또는 'A' 키를 누르면 플라이 모드 토글
  if (e.key === 'a' || e.key === 'A') {
    player.flyMode = !player.flyMode;
    
    if (player.flyMode) {
      console.log("✈️ 플라이 모드 ON");
      player.isHit = false;    // 피격 상태 해제
      player.climbing = false; // 밧줄 해제
      player.xSpeed = 0;       // 속도 초기화
      player.ySpeed = 0;
    } else {
      console.log("🚶 플라이 모드 OFF");
    }
  }
});
document.addEventListener("keyup", e => keys[e.key] = false);

canvas.addEventListener("mousedown", (e) => {
  // 캔버스 내부 좌표 계산
  const rect = canvas.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  // 버튼 영역 클릭 확인
  if (mouseX >= debugBtn.x && mouseX <= debugBtn.x + debugBtn.w &&
      mouseY >= debugBtn.y && mouseY <= debugBtn.y + debugBtn.h) {
    
    showHitboxes = !showHitboxes; // 켜기/끄기 토글
    console.log("Hitboxes:", showHitboxes ? "ON" : "OFF");
  }
});

// ========================================
// 맵 데이터 (레벨 디자인)
// ========================================
// 여기서 각 스테이지의 발판과 장애물 위치를 '고정'합니다.
const mapData = {
  STAGE1: {
    platforms: [ // 간격 60
      { x: 480, y: -50,  w: 30, h: 10 },
      { x: 380, y: -110, w: 30, h: 10 }, 
      { x: 580, y: -110, w: 30, h: 10 },
      { x: 280, y: -170, w: 30, h: 10 },
      { x: 680, y: -170, w: 30, h: 10 },
      { x: 180, y: -230, w: 30, h: 10 },
      { x: 780, y: -230, w: 30, h: 10 },
      { x: 80,  y: -290, w: 30, h: 10 },
      { x: 880, y: -290, w: 30, h: 10 },
      { x: 180, y: -350, w: 30, h: 10 },
      { x: 780, y: -350, w: 30, h: 10 },
      { x: 280, y: -410, w: 30, h: 10 },
      { x: 680, y: -410, w: 30, h: 10 },
      { x: 380, y: -470, w: 30, h: 10 },
      { x: 580, y: -470, w: 30, h: 10 },
      { x: 480, y: -530, w: 30, h: 10 },

      { x: 380, y: -590, w: 30, h: 10 }, 
      { x: 580, y: -590, w: 30, h: 10 },
      { x: 280, y: -650, w: 30, h: 10 },
      { x: 680, y: -650, w: 30, h: 10 },
      { x: 180, y: -710, w: 30, h: 10 },
      { x: 780, y: -710, w: 30, h: 10 },
      { x: 80,  y: -770, w: 30, h: 10 },
      { x: 880, y: -770, w: 30, h: 10 },
      { x: 180, y: -830, w: 30, h: 10 },
      { x: 780, y: -830, w: 30, h: 10 },
      { x: 280, y: -890, w: 30, h: 10 },
      { x: 680, y: -890, w: 30, h: 10 },
      { x: 380, y: -950, w: 30, h: 10 },
      { x: 480, y: -1010, w: 30, h: 10 },

      { x: 380, y: -1070, w: 30, h: 10 }, 
      { x: 580, y: -1070, w: 30, h: 10 },
      { x: 280, y: -1130, w: 30, h: 10 },
      { x: 680, y: -1130, w: 30, h: 10 },
      { x: 180, y: -1190, w: 30, h: 10 },
      { x: 780, y: -1190, w: 30, h: 10 },
      { x: 80,  y: -1250, w: 30, h: 10 },
      { x: 880, y: -1250, w: 30, h: 10 },
      { x: 180, y: -1310, w: 30, h: 10 },
      { x: 780, y: -1310, w: 30, h: 10 },
      { x: 280, y: -1370, w: 30, h: 10 },
      { x: 680, y: -1370, w: 30, h: 10 },
      { x: 580, y: -1430, w: 30, h: 10 },
      { x: 480, y: -1490, w: 30, h: 10 },
      { x: 580, y: -1550, w: 30, h: 10 },
      { x: 680, y: -1610, w: 30, h: 10 },
      { x: 780, y: -1670, w: 30, h: 10 }
    ],
    ropes: [
      { x: 795, y: -2215, h: 530 } 
    ],
    obstacles: [
      { x: 730, y: -1800, w: 20, h: 20, range: 130, speed: 1.5 },
      { x: 860, y: -1900, w: 20, h: 20, range: -130, speed: 1.5 },
      { x: 730, y: -2000, w: 20, h: 20, range: 130, speed: 1.5 },
      { x: 860, y: -2100, w: 20, h: 20, range: -130, speed: 1.5 }
    ],
    goal: { x: 650, y: -2280 }
  },
  STAGE2: {
    platforms: [
      { x: 860, y: -240, w: 30, h: 10 },
      { x: 690, y: -300, w: 100, h: 10 },
      { x: 520, y: -360, w: 100, h: 10 },
      { x: 350, y: -420, w: 100, h: 10 },
      { x: 180, y: -480, w: 100, h: 10 },
      { x: 10, y: -540, w: 100, h: 10 },
      { x: 180, y: -600, w: 100, h: 10 },
      { x: 350, y: -660, w: 100, h: 10 },
      { x: 520, y: -720, w: 100, h: 10 },
      { x: 690, y: -780, w: 200, h: 10 },
      { x: 820, y: -840, w: 30, h: 10 },
      { x: 820, y: -900, w: 30, h: 10 },
      { x: 820, y: -960, w: 30, h: 10 },
      { x: 820, y: -1020, w: 30, h: 10 },
      { x: 820, y: -1080, w: 30, h: 10 },
      { x: 820, y: -1140, w: 30, h: 10 },
      { x: 820, y: -1200, w: 30, h: 10 },
      { x: 720, y: -1260, w: 30, h: 10 },
      { x: 720, y: -1860, w: 30, h: 10 },
      { x: 610, y: -1860, w: 50, h: 10 },
      { x: 520, y: -1860, w: 30, h: 10 },
      { x: 520, y: -2310, w: 30, h: 10 },
      { x: 400, y: -2370, w: 50, h: 10 },
      { x: 280, y: -2430, w: 50, h: 10 },
      { x: 160, y: -2490, w: 50, h: 10 },
      { x: 80, y: -2550, w: 50, h: 10 },
      { x: 160, y: -2610, w: 80, h: 10 },
      { x: 310, y: -2670, w: 80, h: 10 },
      { x: 460, y: -2730, w: 80, h: 10 },
      { x: 730, y: -2250, w: 100, h: 10 }
    ],
    ropes: [
      { x: 875, y: -255, h: 230 },
      { x: 735, y: -1875, h: 595 },
      { x: 535, y: -2325, h: 445 }
    ],
    obstacles: [
      { x: 800, y: -100, w: 40, h: 20, range: 150, speed: 1 },
      { x: 800, y: -200, w: 40, h: 20, range: 150, speed: 1 },
      { x: 360, y: -395, w: 20, h: 40, range: -100, speed: 1.5, axis: "y" },
      { x: 190, y: -455, w: 20, h: 40, range: -100, speed: 1.5, axis: "y" },
      { x: 250, y: -565, w: 20, h: 40, range: -100, speed: 1.5, axis: "y" },
      { x: 420, y: -625, w: 20, h: 40, range: -100, speed: 1.5, axis: "y" },
      { x: 590, y: -685, w: 20, h: 40, range: -100, speed: 1.5, axis: "y" },
      { x: 820, y: -860, w: 40, h: 20, range: 100, speed: 1.5 },
      { x: 920, y: -980, w: 40, h: 20, range: -100, speed: 1.5 },
      { x: 920, y: -1100, w: 40, h: 20, range: -100, speed: 1.5 },
      { x: 820, y: -1160, w: 40, h: 20, range: 100, speed: 1.5 },
      { x: 920, y: -1220, w: 40, h: 20, range: -100, speed: 1.5 },
      { x: 660, y: -1350, w: 40, h: 20, range: 150, speed: 1.2 },
      { x: 660, y: -1450, w: 40, h: 20, range: 200, speed: 1.2 },
      { x: 810, y: -1480, w: 40, h: 20, range: -150, speed: 1.2 },
      { x: 660, y: -1630, w: 40, h: 20, range: 200, speed: 1.2 },
      { x: 810, y: -1600, w: 40, h: 20, range: -150, speed: 1.2 },
      { x: 810, y: -1750, w: 40, h: 20, range: -150, speed: 1.2 },
      { x: 485, y: -2000, w: 20, h: 20, range: 100, speed: 1 },
      { x: 485, y: -2120, w: 20, h: 20, range: 100, speed: 1 },
      { x: 585, y: -2120, w: 20, h: 20, range: -100, speed: 1 },
      { x: 435, y: -2240, w: 20, h: 20, range: 200, speed: 1 },
      { x: 585, y: -2240, w: 20, h: 20, range: -100, speed: 1 },
      { x: 197, y: -2620, w: 6, h: 10, range: 0, speed: 0 },
      { x: 347, y: -2680, w: 6, h: 10, range: 0, speed: 0 },
      { x: 497, y: -2740, w: 6, h: 10, range: 0, speed: 0 },
    ],
    goal: { x: 800, y: -2330 }
  },
  STAGE3: {
    platforms: [
      { x: 180, y: -60, w: 40, h: 10 },
      { x: 100, y: -120, w: 40, h: 10 },
      { x: 260, y: -180, w: 40, h: 10 },
      { x: 180, y: -240, w: 40, h: 10 },
      { x: 100, y: -300, w: 40, h: 10 },
      { x: 260, y: -360, w: 40, h: 10 },
      { x: 180, y: -420, w: 40, h: 10 },
      { x: 100, y: -480, w: 40, h: 10 },
      { x: 260, y: -540, w: 40, h: 10 },
      { x: 180, y: -600, w: 40, h: 10 },
      { x: 180, y: -660, w: 200, h: 10 }
    ],
    obstacles: [
      { x: 180, y: -260, w: 20, h: 20, range: 40, speed: 2.5 },
      { x: 100, y: -320, w: 20, h: 20, range: 40, speed: 2.5 },
      { x: 260, y: -380, w: 20, h: 20, range: 40, speed: 2.5 },
      { x: 180, y: -440, w: 20, h: 20, range: 40, speed: 3.0 }
    ],
    goalY: -730
  }
};

// ========================================
// 맵 로드 함수 (핵심)
// ========================================
function loadStage(stageName, spawnLabel = null) {
  // 초기화
  platforms = [];
  obstacles = [];
  portals = [];
  ropes = [];
  player.xSpeed = 0;
  player.ySpeed = 0;
  player.isHit = false;
  player.grounded = true;
  player.climbing = false;
  cameraY = 0;
  portalCooldown = 60;

  if (stageName === "LOBBY") {
    gameState = "LOBBY";
    timerRunning = false;
    
    // 로비 바닥
    platforms.push({ x: 0, y: canvas.height - 20, width: canvas.width, height: 20 });
    
    // 플레이어 위치 (화면 중앙)
    player.x = 50;
    player.y = canvas.height - 50;

    const centerX = canvas.width / 2;

    // 스테이지 진입 포탈 3개 생성
    // { target: 이동할곳, x, y, label: 표시이름 }
    // 왼쪽(1단계), 중앙(2단계), 오른쪽(3단계)으로 배치 (간격 150px)
    const record1 = localStorage.getItem("STAGE1_RECORD") || "도전";
    const record2 = localStorage.getItem("STAGE2_RECORD") || "도전";
    
    portals.push({ target: "STAGE1", label: "STAGE1", destLabel: "LOBBY",
      x: centerX - 120, y: canvas.height - 90, w: 40, h: 70, record: record1 });
    portals.push({ target: "STAGE2", label: "STAGE2", destLabel: "LOBBY",
      x: centerX + 80,  y: canvas.height - 90, w: 40, h: 70, record: record2 });

  } else {
    gameState = stageName;
    startTime = Date.now(); // 타이머 시작
    timerRunning = true;

    // 태초마을 바닥 (공통)
    const startY = canvas.height - 20;
    platforms.push({ x: 0, y: startY, width: canvas.width, height: 20 });
    
    // 플레이어 시작 위치
    player.x = canvas.width / 2 - 15;
    player.y = startY - player.height;

    // 데이터 불러오기
    const data = mapData[stageName];
    
    // 발판 배치
    data.platforms.forEach(p => {
      platforms.push({ x: p.x, y: startY + p.y, width: p.w, height: p.h });
    });

    // 장애물 배치
    data.obstacles.forEach(o => {
      let obs = {
        x: o.x, 
        y: startY + o.y, 
        width: o.w, 
        height: o.h,
        speed: o.speed,
        axis: o.axis || "x", // 축 설정 (기본값 "x")
        direction: 1 
      };

      // 1. Y축 이동일 경우
      if (obs.axis === "y") {
        let startLimit = obs.y;
        let endLimit = obs.y + o.range;

        // range가 음수면(위로 이동) 시작/끝 뒤집기
        if (o.range < 0) {
          obs.direction = -1;
          startLimit = obs.y + o.range;
          endLimit = obs.y;
        }
        obs.minY = startLimit; // Y축 이동 범위 최소값
        obs.maxY = endLimit;   // Y축 이동 범위 최대값
      }

      else {
        let startLimit = o.x;
        let endLimit = o.x + o.range;

        if (o.range < 0) {
          obs.direction = -1;
          startLimit = o.x + o.range;
          endLimit = o.x;
        }
        obs.startX = startLimit; // X축 이동 범위 왼쪽
        obs.endX = endLimit;     // X축 이동 범위 오른쪽
      }

      obstacles.push(obs);
    });

    if (data.ropes) {
      data.ropes.forEach(r => {
        // y는 startY(바닥) 기준으로 위쪽(-)으로 배치
        ropes.push({ x: r.x, y: startY + r.y, h: r.h });
      });
    }

    // ❤️ [추가] 시작 지점에 로비 복귀 포탈 생성
    // 태초마을 바닥 왼쪽 구석(x: 30)에 배치하여 언제든 나갈 수 있게 함
    portals.push({ 
      target: "LOBBY", label: "LOBBY", destLabel: stageName,
      x: 30, y: startY - 70, w: 40, h: 70 
    });

    if (data.goal) {
      portals.push({ 
        target: "LOBBY", label: "GOAL", destLabel: stageName, isExit: true,
        x: data.goal.x,         // 설정한 x 좌표
        y: startY + data.goal.y, // 설정한 y 좌표 (바닥 기준 상대 좌표)
        w: 50, h: 80 
      });
      
      // 포탈 발판 (포탈 바로 아래에 자동으로 생성)
      // 포탈보다 살짝 넓게(w: 90), 포탈 바닥 높이(+80)에 맞춰 배치
      platforms.push({
         x: data.goal.x - 20,    // 포탈보다 약간 왼쪽부터 시작해서 중앙 정렬 느낌
         y: startY + data.goal.y + 80, 
         width: 180, 
         height: 10 
      });
    }
  }
  // ❤️ [핵심 로직] 지정된 포탈(spawnLabel) 위치로 플레이어 이동
  if (spawnLabel) {
    const spawnPortal = portals.find(p => p.label === spawnLabel);
    if (spawnPortal) {
      console.log("포탈 발견! 이동합니다:", spawnLabel, "좌표:", spawnPortal.x); // [추가] 로그 확인
      // 포탈의 중앙 하단에 플레이어 배치
      player.x = spawnPortal.x + (spawnPortal.w - player.width) / 2;
      player.y = spawnPortal.y + spawnPortal.h - player.height;
      
      // 약간의 띄움 (바닥에 파묻히지 않게)
      player.y -= 2;
    }
    else {
      console.log("포탈을 찾을 수 없습니다:", spawnLabel); // [추가] 오류 확인
    }
  }
}

// ========================================
// 그리기 함수
// ========================================

function drawPortals() {
  portals.forEach(p => {
    // 1. 포탈 그리기 (기존 동일)
    ctx.fillStyle = p.isExit ? "#8A2BE2" : "#00BFFF";
    ctx.beginPath();
    ctx.ellipse(
      p.x + p.w/2, p.y + p.h/2 - cameraY, 
      p.w/2, p.h/2, 
      0, 0, Math.PI * 2
    );
    ctx.fill();
    
    // 2. 텍스트 내용 결정 (기존 동일)
    let displayText = p.label;
    if (p.label === "START") displayText = "LOBBY";
    if (p.label === "GOAL") displayText = "출구";
    if (p.label.startsWith("STAGE")) displayText = p.label.replace("STAGE", "") + "단계";
    
    let recordText = "";
    if (p.record) {
        recordText = isNaN(p.record) ? p.record : p.record + "초";
    }

    // ❤️ [수정] 텍스트 배경 박스 위치 조정
    ctx.font = "12px Arial";
    const textWidth = ctx.measureText(displayText).width;
    const boxWidth = Math.max(textWidth, 40) + 20; // 여백 확보
    
    // 박스 높이 계산
    const boxHeight = p.record ? 40 : 25; 
    
    const boxX = p.x + p.w/2 - boxWidth/2;
    
    // ❤️ [핵심 수정] 박스 Y 위치 계산
    // (포탈 머리 - 박스 높이 - 간격 15px) 위치에서 시작
    // 이렇게 하면 박스 내용이 길어져도 위로 올라가므로 포탈을 절대 가리지 않습니다.
    const boxY = (p.y - cameraY) - boxHeight - 15;

    // 반투명 검은 박스
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)"; 
    ctx.fillRect(boxX, boxY, boxWidth, boxHeight);

    // 4. 텍스트 그리기 (박스 위치 기준)
    ctx.textAlign = "center";
    
    // 포탈 이름 (흰색)
    ctx.fillStyle = "white"; 
    // 박스 안쪽 적절한 위치에 텍스트 배치
    ctx.fillText(displayText, p.x + p.w/2, boxY + 20);

    // 기록 표시 (노란색)
    if (p.record) {
        ctx.fillStyle = "#FFD700"; 
        ctx.font = "10px Arial";
        ctx.fillText(recordText, p.x + p.w/2, boxY + 35);
    }
  });
}

function drawBackground() {
  // 배경 이미지가 로드되었을 때만 그림
  if (bgImage.complete) {
    ctx.drawImage(bgImage, 0, 0, canvas.width, canvas.height);
  } else {
    // 이미지가 없으면 기존처럼 지우기 (흰색 배경)
    ctx.clearRect(0, 0, canvas.width, canvas.height); // update 함수에서 호출하던 것 대체
  }
}

// 플레이어 그리기
function drawPlayer() {
  let img = charIdle;
  if (player.climbing) {
    img = charClimb;
  }
  else if (player.isHit || !player.grounded) {
    // 피격되거나 공중에 떠있으면 점프 이미지
    img = charJump;
  }
  else {
    // 가만히 있을 때
    img = charIdle;
  }

  ctx.save();

  // 플레이어 중심점으로 이동
  const centerX = player.x + player.width / 2;
  const centerY = player.y - cameraY + player.height / 2;
  ctx.translate(centerX, centerY);

  // 왼쪽을 보고 있으면 좌우 반전
  ctx.scale(player.direction, 1);
  
  const scale = 2.5; 
  
  const drawWidth = player.width * scale;   // 그릴 너비 (30 * 1.8 = 54)
  const drawHeight = player.height * scale; // 그릴 높이 (30 * 1.8 = 54)

  // ❤️ [핵심] 발바닥 위치 맞추기 (중요!)
  // 이미지가 커지면 중심 기준으로 커져서 발이 땅 속으로 파묻힙니다.
  // 판정 박스의 바닥(player.height/2)에 이미지의 바닥(drawHeight)을 맞추기 위해 Y 좌표를 올립니다.
  const xOffset = -drawWidth / 2;
  const yOffset = (player.height / 2) - drawHeight;

  // 이미지 그리기 (중심점 기준으로 그리기 때문에 좌표 보정)
  if (img.complete && img.naturalWidth !== 0) {
    // 조정된 크기(drawWidth, drawHeight)와 위치(xOffset, yOffset)로 그립니다.
    ctx.drawImage(img, xOffset, yOffset, drawWidth, drawHeight);
  } else {
    // 이미지가 없을 때는 판정 박스 크기 그대로 그림 (디버깅용)
    if (player.flyMode) ctx.fillStyle = "cyan";
    else if (player.isHit) ctx.fillStyle = "red";
    else ctx.fillStyle = "blue";
    ctx.fillRect(-player.width / 2, -player.height / 2, player.width, player.height);
  }

  ctx.restore(); // 캔버스 상태 복구
}

// 플랫폼 그리기
function drawPlatforms() {
  platforms.forEach(p => {
    if (p.isGoal) ctx.fillStyle = "gold"; // 골인 지점은 금색
    else ctx.fillStyle = "green";
    
    ctx.fillRect(p.x, p.y - cameraY, p.width, p.height);
  });
}

function drawRopes() {
  ctx.fillStyle = "#8B4513"; // 갈색 (밧줄 색)
  ropes.forEach(r => {
    // 밧줄 두께는 4px 정도로 설정
    ctx.fillRect(r.x - 2, r.y - cameraY, 4, r.h);
  });
}

// [추가] 장애물 그리기
function drawObstacles() {
  ctx.fillStyle = "red"; // 위험한 색깔
  obstacles.forEach(o => {
    ctx.fillRect(o.x, o.y - cameraY, o.width, o.height);
  });
}

function drawUI() {
  // 1. 상단 UI (스테이지 정보, 시간) 배경 박스
  // 좌측 상단에 고정된 박스
  ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
  ctx.fillRect(5, 5, 150, 60); // 넉넉한 크기

  // 2. 텍스트 그리기
  ctx.fillStyle = "white";
  ctx.font = "16px Arial";
  ctx.textAlign = "left";
  
  if (gameState === "LOBBY") {
    ctx.fillText("STAGE SELECT", 15, 30);
    ctx.font = "12px Arial";
    ctx.fillText("포탈 앞에서 ↑ 키 입력", 15, 50);

    // ❤️ [추가] 로비 조작법 표지판 (화면 중앙)
    // 표지판 위치 및 크기
    const signW = 300;
    const signH = 200;
    const signX = canvas.width / 2 - signW / 2;
    const signY = canvas.height / 2 - 100; // 약간 위쪽

    // 표지판 판자 (갈색)
    ctx.fillStyle = "#8B4513"; // 나무 색
    ctx.fillRect(signX, signY, signW, signH);
    
    // 표지판 테두리 (진한 갈색)
    ctx.strokeStyle = "#5D4037";
    ctx.lineWidth = 5;
    ctx.strokeRect(signX, signY, signW, signH);

    // 나사 못 (장식)
    ctx.fillStyle = "silver";
    ctx.beginPath(); ctx.arc(signX + 10, signY + 10, 5, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(signX + signW - 10, signY + 10, 5, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(signX + 10, signY + signH - 10, 5, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(signX + signW - 10, signY + signH - 10, 5, 0, Math.PI*2); ctx.fill();

    // 표지판 내용
    ctx.fillStyle = "#FFD700"; // 제목 (금색)
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "center";
    ctx.fillText("- 조 작 법 -", canvas.width / 2, signY + 40);

    ctx.fillStyle = "white"; // 본문 (흰색)
    ctx.font = "15px Arial";
    const lineHeight = 25;
    let textY = signY + 80;

    ctx.fillText("이동: ← → 방향키", canvas.width / 2, textY);
    ctx.fillText("점프: Space Bar", canvas.width / 2, textY + lineHeight);
    ctx.fillText("밧줄 타기: 밧줄에서 ↑ (하강 ↓)", canvas.width / 2, textY + lineHeight * 2);
    ctx.fillText("포탈 이용: 포탈 앞에서 ↑", canvas.width / 2, textY + lineHeight * 3);

  } else {
    // 게임 중일 때 UI 텍스트
    ctx.fillText(gameState, 15, 30);
    ctx.fillText("Time: " + elapsedTime + "s", 15, 50);
  }
}

function drawDebugLayer() {
  // 1. 히트박스 그리기 (켜져 있을 때만)
  if (showHitboxes) {
    ctx.lineWidth = 2;

    // 플레이어 (빨간색 테두리)
    ctx.strokeStyle = "red";
    ctx.strokeRect(player.x, player.y - cameraY, player.width, player.height);
  }

  // 2. 토글 버튼 그리기 (항상 표시, UI이므로 cameraY 적용 안 함)
  ctx.fillStyle = showHitboxes ? "rgba(0, 255, 0, 0.5)" : "rgba(0, 0, 0, 0.5)";
  ctx.fillRect(debugBtn.x, debugBtn.y, debugBtn.w, debugBtn.h);
  
  ctx.strokeStyle = "white";
  ctx.lineWidth = 2;
  ctx.strokeRect(debugBtn.x, debugBtn.y, debugBtn.w, debugBtn.h);

  ctx.fillStyle = "white";
  ctx.font = "14px Arial";
  ctx.textAlign = "center";
  ctx.fillText(showHitboxes ? "Hitbox: ON" : "Hitbox: OFF", debugBtn.x + debugBtn.w / 2, debugBtn.y + 20);
}

// ========================================
// 게임 로직 함수
// ========================================

function updateCamera() {
  if (gameState === "LOBBY") {
    cameraY = 0; // 로비에서는 카메라 고정
    return;
  }
  
  const targetCameraY = player.y - canvas.height / 2;
  cameraY = targetCameraY;
  if (cameraY > 0) cameraY = 0;
}

// 포탈 이용 로직 (핵심)
function checkPortalInteraction() {
  // 위쪽 화살표를 눌렀을 때만 작동
  if (portalCooldown > 0) return;
  if (!keys["ArrowUp"]) return;

  for (let p of portals) {
    // 플레이어와 포탈이 겹치는지 확인 (간단한 AABB 충돌)
    const isOverlapping = 
      player.x < p.x + p.w &&
      player.x + player.width > p.x &&
      player.y < p.y + p.h &&
      player.y + player.height > p.y;

    if (isOverlapping) {
      if (p.isExit) {
        // ❤️ [추가] 클리어 기록 저장 로직
        // 현재 스테이지 이름 (예: STAGE1)
        const currentStage = gameState; 
        const clearTime = parseFloat(elapsedTime); // 현재 기록 (숫자)
        
        // 로컬 스토리지에서 기존 기록 불러오기
        const bestRecord = localStorage.getItem(currentStage + "_RECORD");
        
        let msg = "🎉 " + currentStage + " 클리어! 기록: " + clearTime + "초";

        // 기록 갱신 확인 (기존 기록이 없거나, 새 기록이 더 빠르면 저장)
        if (!bestRecord || clearTime < parseFloat(bestRecord)) {
          localStorage.setItem(currentStage + "_RECORD", clearTime);
          msg += "\n🏆 신기록 달성!";
        } else {
            msg += "\n(최고 기록: " + bestRecord + "초)";
        }
        
        alert(msg);
      } 
      loadStage(p.target, p.destLabel);
      // 키 입력 중복 방지 (선택적)
      keys["ArrowUp"] = false; 
      break; 
    }
  }
}

// 플레이어 이동 처리
function updatePlayerMovement(tick) {
  if (player.flyMode) {
    const flySpeed = 5; // 비행 속도 (빠르게)

    // 상하좌우 자유 이동
    if (keys["ArrowUp"])    player.y -= flySpeed * tick;
    if (keys["ArrowDown"])  player.y += flySpeed * tick;
    if (keys["ArrowLeft"])  player.x -= flySpeed * tick;
    if (keys["ArrowRight"]) player.x += flySpeed * tick;

    // 화면 밖으로 나가는 것만 방지
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > canvas.width) player.x = canvas.width - player.width;
    
    // 여기서 함수 종료 (밑에 있는 중력/물리 연산 실행 안 함)
    return; 
  }
  if (player.isHit) {
    player.climbing = false;
    // 넉백 이동에도 보정 적용
    player.x += player.xSpeed * tick; 

    player.ySpeed += player.gravity * tick;
    player.y += player.ySpeed * tick;
    if (player.ySpeed > 9) {
      player.ySpeed = 9;
    }
    
    // 타이머 감소도 프레임 기준이 아닌 시간 기준으로 보정
    player.knockbackTimer -= tick; 
    
    // ❤️ [핵심 수정] 시간이 아니라, '바닥에 닿았을 때' 넉백 상태 해제
    if (player.grounded) { 
        player.isHit = false; 
        player.xSpeed = 0; // 미끄러짐 방지
    } 
    
  }
  // 2. 밧줄 타기 상태 처리
  else if (player.climbing) {
    player.xSpeed = 0;
    player.ySpeed = 0; // 중력 무시

    // 위아래 이동
    if (keys["ArrowUp"]) player.y -= player.moveSpeed * tick;
    if (keys["ArrowDown"]) player.y += player.moveSpeed * tick;
    platforms.forEach(p => {
        // 플레이어 발(y+height)이 발판 상단(p.y)과 겹치는지 확인
        if (player.x + player.width > p.x && 
            player.x < p.x + p.width &&
            player.y + player.height >= p.y && 
            player.y + player.height <= p.y + p.height) { // 발판 두께(높이) 안쪽으로 들어왔을 때
            
            player.climbing = false;     // 밧줄 해제
            player.grounded = true;      // 착지 처리
            player.y = p.y - player.height; // 위치 보정 (발판 위로)
        }
      });

    // 점프하면 밧줄에서 탈출
    if (keys[" "]) {
      player.climbing = false;
      player.ySpeed = -5; // 살짝 점프하며 놓기

      if (keys["ArrowLeft"]) player.xSpeed = -2;
      if (keys["ArrowRight"]) player.xSpeed = 2;
    }

    // 밧줄 범위 제한 (위/아래 벗어나지 않게)
    // 현재 잡고 있는 밧줄을 찾아서 범위 체크
    // (간단하게 하기 위해 모든 밧줄 검사 - 성능 문제 없음)
    let onRope = false;
    ropes.forEach(r => {
      // X축이 밧줄과 가깝고
      if (Math.abs(player.x + player.width/2 - r.x) < 10) {
        // Y축 범위 보정 (밧줄 위아래로 너무 벗어나지 않게)
        if (player.y < r.y - player.height/2) player.y = r.y - player.height/2;
        
        // 밧줄 범위 안인지 확인
        if (player.y + player.height/2 >= r.y && player.y <= r.y + r.h) {
            onRope = true;
        }
      }
    });
    
    if (!onRope) player.climbing = false;
  }
  else {
    if (player.grounded) {
      if (keys["ArrowLeft"]) {
        player.xSpeed = -player.moveSpeed;
        player.direction = 1; // ❤️ [추가] 왼쪽 보기
      } 
      else if (keys["ArrowRight"]) {
        player.xSpeed = player.moveSpeed;
        player.direction = -1;  // ❤️ [추가] 오른쪽 보기
      } 
      else {
        player.xSpeed = 0;
      }

      if (keys[" "]) {
        player.ySpeed = player.jumpPower;
        player.grounded = false;
      }
      if (keys["ArrowDown"]) {
        ropes.forEach(r => {
          // 1. X축 정렬 확인
          // 2. 플레이어 발(y + height)이 밧줄 머리(r.y) 근처인지 확인 (거리 20px 이내)
          if (Math.abs((player.x + player.width/2) - r.x) < 20 && 
              Math.abs(r.y - (player.y + player.height)) < 20) {
            
            player.climbing = true;
            player.grounded = false;
            player.x = r.x - player.width / 2; // 밧줄 중앙으로 이동
            player.y = r.y + 5; // 밧줄 머리보다 살짝 아래로 이동 (즉시 잡기 위해)
          }
        });
      }
    }
    // (2) 공중에서 밧줄 잡기 (상승)
    if (keys["ArrowUp"]) {
      ropes.forEach(r => {
        if (Math.abs((player.x + player.width/2) - r.x) < 20 &&
            player.y + player.height > r.y && 
            player.y < r.y + r.h) {
          
          player.climbing = true;
          player.grounded = false;
          player.x = r.x - player.width / 2;
          player.xSpeed = 0;
        }
      });
    }
    
    // ❤️ [핵심] 이동과 중력에 tick 곱하기
    // xSpeed는 이미 속도이므로 tick만 곱함
    player.x += player.xSpeed * tick; 
    
    // 중력 가속도 적용: (기존속도 + (중력 * 보정))
    player.ySpeed += player.gravity * tick; 
    if (player.ySpeed > 9) {
      player.ySpeed = 9;
    }
    
    // y 이동 적용: (속도 * 보정)
    player.y += player.ySpeed * tick;

  }

  if (player.x < 0) {
    player.x = 0;
    if(!player.grounded && !player.isHit) player.xSpeed = 0;
  }
  if (player.x + player.width > canvas.width) {
    player.x = canvas.width - player.width;
    if(!player.grounded && !player.isHit) player.xSpeed = 0;
  }
}

// [추가] 장애물 이동 처리
function updateObstacles(tick) {
  obstacles.forEach(o => {
    if (o.speed === 0) return;

    if (o.axis === "y") {
      o.y += o.speed * o.direction * tick;

      // 아래쪽 끝에 닿았을 때
      if (o.y > o.maxY) {
        o.y = o.maxY;       // 끼임 방지 (Clamp)
        o.direction = -1;   // 위로 전환
      }
      // 위쪽 끝에 닿았을 때
      else if (o.y < o.minY) {
        o.y = o.minY;       // 끼임 방지
        o.direction = 1;    // 아래로 전환
      }
    }

    else {
      o.x += o.speed * o.direction * tick;
      
      if (o.x + o.width > o.endX) {
        o.x = o.endX - o.width;
        o.direction = -1;
      } 
      else if (o.x < o.startX) {
        o.x = o.startX;
        o.direction = 1;
      }
    }
  });
}

// 플랫폼 충돌 검사 (AABB 충돌 검사)
function checkPlatformCollision() {
  player.grounded = false;
  
  platforms.forEach(p => {
    // AABB 충돌 검사: 두 사각형이 겹치는지 확인
    const isColliding = 
      player.x + player.width > p.x &&           // 플레이어 오른쪽이 플랫폼 왼쪽보다 오른쪽
      player.x < p.x + p.width &&                // 플레이어 왼쪽이 플랫폼 오른쪽보다 왼쪽
      player.y + player.height > p.y &&          // 플레이어 아래쪽이 플랫폼 위쪽보다 아래
      player.y + player.height < p.y + p.height && // 플레이어 아래쪽이 플랫폼 아래쪽보다 위
      player.ySpeed >= 0;                        // 플레이어가 아래로 떨어지고 있을 때만
    
    if (isColliding) {
      // 플랫폼 위에 서있도록 설정
      player.y = p.y - player.height;
      player.ySpeed = 0;
      player.grounded = true;
    }
  });
}

// [추가] 장애물 충돌 검사
function checkObstacleCollision() {
  if (player.flyMode) return;
  // 무적 시간(연속 피격 방지) 체크
  if (player.invincibleTimer > 0) {
    player.invincibleTimer--;
    return;
  }

  obstacles.forEach(o => {
    const isColliding = 
      player.x + player.width > o.x &&
      player.x < o.x + o.width &&
      player.y + player.height > o.y &&
      player.y < o.y + o.height;

    if (isColliding) {
      // ❤️ [수정] 게임오버 대신 넉백 적용
      player.isHit = true;
      player.grounded = false;
      player.climbing = false;
      player.knockbackTimer = 20; // 약 0.5초간 통제 불능 (60fps 기준)
      player.invincibleTimer = 60; // 약 1초간 무적

      // 충돌 방향 계산: 플레이어가 장애물보다 왼쪽에 있으면 왼쪽으로 튕김
      if (player.x + player.width/2 < o.x + o.width/2) {
        player.xSpeed = -2; // 왼쪽으로 튕김
      } else {
        player.xSpeed = 2;  // 오른쪽으로 튕김
      }
      
      // 위로 살짝 튕겨 오름 (반동)
      player.ySpeed = -3;
      
      console.log("으악! 넉백!");
    }
  });
}

// ========================================
// 게임 메인 루프
// ========================================
function update() {

  // ❤️ [추가] 델타 타임 계산
  const now = performance.now();
  const dt = now - lastTime;
  lastTime = now;

  tick = dt / (1000 / 60);
  if (tick > 3) tick = 3;

  if (portalCooldown > 0) {
    portalCooldown--;
  }
  
  checkPortalInteraction(); // ❤️ 포탈 체크
  updatePlayerMovement(tick); // 플레이어 이동 처리
  updateObstacles(tick); // [추가] 장애물 움직임 업데이트
  updateCamera(); // ❤️ [추가] 카메라 위치 업데이트
  
  // 플랫폼 충돌 검사
  checkPlatformCollision();
  checkObstacleCollision(); // [추가] 장애물 충돌 검사
  
  // 경과 시간 계산 (밀리초를 초로 변환, 소수점 1자리)
  if (timerRunning) elapsedTime = ((Date.now() - startTime) / 1000).toFixed(2);
  
  // 게임 요소 그리기
  drawBackground();
  drawPortals(); // ❤️ 포탈 그리기
  drawPlatforms();
  drawRopes();
  drawPlayer();
  drawObstacles(); // [추가] 장애물 그리기
  drawUI();
  drawDebugLayer();

  
  // 다음 프레임 예약 (약 60 FPS)
  requestAnimationFrame(update);
}

// ========================================
// 게임 시작
// ========================================
loadStage("LOBBY");
update();
