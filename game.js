// 헥스 타일 하나를 표현하는 클래스
class Tile {
  /**
   * @param {number} q Axial q 좌표
   * @param {number} r Axial r 좌표
   * @param {number} x 화면상의 중심 x 좌표
   * @param {number} y 화면상의 중심 y 좌표
   */
  constructor(q, r, x, y) {
    this.q = q;
    this.r = r;
    this.x = x;
    this.y = y;
  }

  /**
   * 타일을 캔버스에 그리기
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} size 육각형 한 변의 길이 (반지름)
   */
  draw(ctx, size) {
    const corners = getHexCorners(this.x, this.y, size);

    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < corners.length; i++) {
      ctx.lineTo(corners[i].x, corners[i].y);
    }
    ctx.closePath();

    // 내부 채우기 (연한 녹색, 동화 속 숲 느낌)
    ctx.fillStyle = "#a5d6a7";
    ctx.fill();

    // 테두리 (짙은 회색)
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#424242";
    ctx.stroke();
  }
}

// 전역 변수
const HEX_SIZE = 40; // 육각형 크기 (한 변의 길이)
const GRID_RADIUS = 2; // 축 좌표계 반경
let canvas;
let ctx;
/** @type {Tile[]} */
let tiles = [];

// 플레이어(빨간망토)
const player = {
  q: 0,
  r: 0,
  x: 0,
  y: 0,
};

window.addEventListener("load", () => {
  canvas = document.getElementById("gameCanvas");
  if (!(canvas instanceof HTMLCanvasElement)) return;

  ctx = canvas.getContext("2d");
  if (!ctx) return;

  // 헥스 그리드 생성
  createHexGrid();

  // 플레이어 초기 위치를 중앙 타일(q:0, r:0)의 픽셀 좌표로 설정
  const startPos = axialToPixel(player.q, player.r, HEX_SIZE);
  player.x = startPos.x;
  player.y = startPos.y;

  // 마우스 클릭 이벤트 등록
  canvas.addEventListener("click", onCanvasClick);

  // 게임 루프 시작
  requestAnimationFrame(gameLoop);
});

/**
 * Axial 좌표계(q, r)를 사용한 반경 2 헥스 그리드 생성
 * 중심(0, 0)을 기준으로 distance(q, r, 0, 0) <= GRID_RADIUS 인 타일을 만든다.
 */
function createHexGrid() {
  tiles = [];

  for (let q = -GRID_RADIUS; q <= GRID_RADIUS; q++) {
    for (let r = -GRID_RADIUS; r <= GRID_RADIUS; r++) {
      const s = -q - r; // cube 좌표계의 s
      if (Math.max(Math.abs(q), Math.abs(r), Math.abs(s)) <= GRID_RADIUS) {
        const { x, y } = axialToPixel(q, r, HEX_SIZE);
        tiles.push(new Tile(q, r, x, y));
      }
    }
  }
}

/**
 * 게임 루프 (매 프레임마다 화면 갱신)
 */
function gameLoop() {
  if (!ctx || !canvas) return;

  // 배경 지우기
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 헥스 그리드 그리기
  for (const tile of tiles) {
    tile.draw(ctx, HEX_SIZE);
  }

  // 플레이어(빨간 동그라미) 그리기
  drawPlayer(ctx);

  // 다음 프레임 요청
  requestAnimationFrame(gameLoop);
}

/**
 * 플레이어(빨간 동그라미)를 그리기
 * @param {CanvasRenderingContext2D} ctx
 */
function drawPlayer(ctx) {
  const radius = HEX_SIZE * 0.5; // 타일보다 약간 작은 크기

  ctx.beginPath();
  ctx.arc(player.x, player.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#e53935";
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = "#b71c1c";
  ctx.stroke();
}

/**
 * 캔버스 클릭 핸들러
 * 1. 클릭 픽셀 좌표 → 헥스 축 좌표(q, r) 역변환
 * 2. 해당 위치에 타일 존재 여부 확인
 * 3. 플레이어와의 거리(distance)가 1인지 확인 후, 인접 타일이면 이동
 * 4. 클릭한 타일의 좌표를 콘솔에 출력
 * @param {MouseEvent} event
 */
function onCanvasClick(event) {
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;

  const { q, r } = pixelToAxial(x, y, HEX_SIZE);

  console.log(`Clicked tile axial coords: q=${q}, r=${r}`);

  // 2. 타일 존재 여부 확인
  const tile = tiles.find((t) => t.q === q && t.r === r);
  if (!tile) {
    return;
  }

  // 3. 플레이어와의 헥스 거리 계산
  const dist = hexDistance(player.q, player.r, q, r);

  // 4. 인접 타일(거리 1)일 때만 이동
  if (dist === 1) {
    player.q = q;
    player.r = r;

    const pos = axialToPixel(player.q, player.r, HEX_SIZE);
    player.x = pos.x;
    player.y = pos.y;
  }
}

/**
 * Axial 좌표(q, r)를 캔버스 중앙 기준 픽셀 좌표로 변환
 * Pointy-topped 육각형 기준
 * q축은 우하향, r축은 좌하향 방향으로 진행
 * @param {number} q
 * @param {number} r
 * @param {number} size 육각형 한 변의 길이
 * @returns {{x: number, y: number}}
 */
function axialToPixel(q, r, size) {
  // pointy-topped axial → pixel 변환 공식
  const x = size * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
  const y = size * ((3 / 2) * r);

  // 캔버스 중앙으로 평행 이동
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  return {
    x: cx + x,
    y: cy + y,
  };
}

/**
 * 픽셀 좌표(x, y)를 헥스 축 좌표(q, r)로 역변환
 * Red Blob Games의 pointy-topped "Pixel to Hex" 알고리즘 기반
 * @param {number} x 캔버스 내 픽셀 x (왼쪽 기준)
 * @param {number} y 캔버스 내 픽셀 y (위쪽 기준)
 * @param {number} size 육각형 한 변의 길이
 * @returns {{q: number, r: number}}
 */
function pixelToAxial(x, y, size) {
  // 캔버스 중앙을 원점으로 변환
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  const dx = x - cx;
  const dy = y - cy;

  // pointy-topped pixel → axial(cube) 변환 식
  const q_float = (Math.sqrt(3) / 3 * dx - 1 / 3 * dy) / size;
  const r_float = ((2 / 3) * dy) / size;
  const s_float = -q_float - r_float;

  const { x: rq, y: rr } = cubeToAxial(cubeRound(q_float, r_float, s_float));

  return { q: rq, r: rr };
}

/**
 * 중심이 (cx, cy) 이고 한 변의 길이가 size 인
 * pointy-topped 육각형의 꼭짓점 좌표를 계산
 * @param {number} cx
 * @param {number} cy
 * @param {number} size
 * @returns {{x: number, y: number}[]}
 */
function getHexCorners(cx, cy, size) {
  const corners = [];

  // 위쪽이 뾰족한 육각형: -90도부터 시계방향
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    const x = cx + size * Math.cos(angle);
    const y = cy + size * Math.sin(angle);
    corners.push({ x, y });
  }

  return corners;
}

/**
 * cube 좌표(x, y, z)를 가장 가까운 정수 격자로 반올림
 * Red Blob Games 의 cube_round 구현
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @returns {{x: number, y: number, z: number}}
 */
function cubeRound(x, y, z) {
  let rx = Math.round(x);
  let ry = Math.round(y);
  let rz = Math.round(z);

  const xDiff = Math.abs(rx - x);
  const yDiff = Math.abs(ry - y);
  const zDiff = Math.abs(rz - z);

  if (xDiff > yDiff && xDiff > zDiff) {
    rx = -ry - rz;
  } else if (yDiff > zDiff) {
    ry = -rx - rz;
  } else {
    rz = -rx - ry;
  }

  return { x: rx, y: ry, z: rz };
}

/**
 * cube 좌표를 axial(q, r)로 변환
 * @param {{x: number, y: number, z: number}} cube
 * @returns {{q: number, r: number}}
 */
function cubeToAxial(cube) {
  return { q: cube.x, r: cube.y };
}

/**
 * 두 헥스(axial) 좌표 간의 거리
 * @param {number} q1
 * @param {number} r1
 * @param {number} q2
 * @param {number} r2
 * @returns {number}
 */
function hexDistance(q1, r1, q2, r2) {
  const dq = q1 - q2;
  const dr = r1 - r2;
  const ds = -dq - dr;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(ds)) / 2;
}