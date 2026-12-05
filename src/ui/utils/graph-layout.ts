import type cytoscape from "cytoscape";

// 全画面の寸法と間隔は dbt docs のリネージ（graph.service.js の left_right / node.horizontal）に
// 合わせている。詰めると辺がノードを横切って読めなくなるので、広さを優先する。
// ミニマップはモデルページ内の狭い枠に収めるため小さくする。
export const GRAPH_SIZES = {
  full: { font: 22, charWidth: 12.5, paddingX: 36, height: 50, nodeSep: 50, rankSep: 200, edgeWidth: 3 },
  mini: { font: 12, charWidth: 7, paddingX: 24, height: 30, nodeSep: 12, rankSep: 80, edgeWidth: 1.5 },
} as const;

/**
 * mini: モデルページ内の小さな図。クリックで即そのモデルへ移動し、ホイールはページのスクロールに譲る。
 * full: 全画面の図。クリックは選択（前後の強調と操作パネル）、ダブルクリックでモデルへ移動する。
 */
export type GraphMode = keyof typeof GRAPH_SIZES;

const COMPONENT_GAP = 120;
const MIN_NODE_WIDTH = 60;
const FIT_PADDING = 24;

/**
 * ノード幅はラベルの文字数から決める。cytoscape の `width: "label"` は描画後にしか
 * 寸法が確定せず、その前にレイアウトすると全ノードが幅 0 として配置されて重なる。
 * 全角文字は約2倍の幅を取るので2文字分に数える。
 */
export function nodeWidth(label: string, mode: GraphMode): number {
  const size = GRAPH_SIZES[mode];
  const units = [...label].reduce((sum, ch) => sum + (ch.charCodeAt(0) > 0xff ? 2 : 1), 0);
  return Math.max(MIN_NODE_WIDTH, units * size.charWidth + size.paddingX);
}

export interface Box {
  w: number;
  h: number;
}

export interface Position {
  x: number;
  y: number;
}

/**
 * 箱を左上から右へ並べ、棚の幅を超えたら次の段へ送る。boxes と同じ順で左上の座標を返す。
 * 棚の幅は、全体が aspect（横 / 縦）に近い長方形になるよう面積から決める。
 */
export function packShelves(boxes: readonly Box[], aspect: number, gap: number): Position[] {
  const area = boxes.reduce((sum, box) => sum + (box.w + gap) * (box.h + gap), 0);
  const widest = Math.max(...boxes.map((box) => box.w), 0);
  const shelfWidth = Math.max(Math.sqrt(area * aspect), widest);

  const positions: Position[] = [];
  let x = 0;
  let y = 0;
  let shelfHeight = 0;
  for (const box of boxes) {
    if (x > 0 && x + box.w > shelfWidth) {
      x = 0;
      y += shelfHeight + gap;
      shelfHeight = 0;
    }
    positions.push({ x, y });
    x += box.w + gap;
    shelfHeight = Math.max(shelfHeight, box.h);
  }
  return positions;
}

/**
 * 連結成分ごとに dagre でレイアウトし、画面の縦横比に近い長方形へ棚詰めする。
 * 全体を一度に dagre へ渡すと、互いに無関係な小さな系統が縦一列に積まれて
 * 極端に細長い図になるため。
 */
export function layoutComponents(cy: cytoscape.Core, aspect: number, mode: GraphMode): void {
  const size = GRAPH_SIZES[mode];
  const laidOut = cy
    .elements()
    .components()
    .map((component) => {
      component
        .layout({
          name: "dagre",
          rankDir: "LR",
          nodeSep: size.nodeSep,
          edgeSep: 30,
          rankSep: size.rankSep,
          fit: false,
        } as cytoscape.LayoutOptions)
        .run();
      return { component, box: component.boundingBox() };
    })
    // 背の高い成分から置くと、棚の高さが揃って隙間が減る
    .sort((a, b) => b.box.h - a.box.h);

  const positions = packShelves(
    laidOut.map(({ box }) => box),
    aspect,
    COMPONENT_GAP,
  );
  laidOut.forEach(({ component, box }, i) => {
    const position = positions[i];
    if (position) component.nodes().shift({ x: position.x - box.x1, y: position.y - box.y1 });
  });
}

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * target が cover に隠れないよう動かす量。重なっていなければ動かさない。
 * cover は右上に出るカードを想定し、左へ逃がすか下へ逃がすか、動きの小さいほうを選ぶ。
 */
export function shiftToReveal(target: Rect, cover: Rect, margin: number): Position {
  const overlaps = target.right > cover.left && target.left < cover.right && target.bottom > cover.top && target.top < cover.bottom;
  if (!overlaps) return { x: 0, y: 0 };
  const left = target.right - cover.left + margin;
  const down = cover.bottom - target.top + margin;
  return left <= down ? { x: -left, y: 0 } : { x: 0, y: down };
}

export function fitToView(cy: cytoscape.Core): void {
  cy.fit(undefined, FIT_PADDING);
  // ノードが少ないと fit が拡大しすぎるので、等倍を上限にする
  if (cy.zoom() > 1) {
    cy.zoom(1);
    cy.center();
  }
}
