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

window.addEventListener("load", () => {
  canvas = document.getElementById("gameCanvas");
  if (!(canvas instanceof HTMLCanvasElement)) return;

  ctx = canvas.getContext("2d");
  if (!ctx) return;

  // 헥스 그리드 생성
  createHexGrid();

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

  // 다음 프레임 요청
  requestAnimationFrame(gameLoop);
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