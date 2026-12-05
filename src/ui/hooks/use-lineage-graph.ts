import cytoscape from "cytoscape";
import dagre from "cytoscape-dagre";
import { type RefObject, useEffect, useRef, useState } from "react";
import type { ActionId, CatalogNode } from "../../core/types.js";
import { navigate, nodeHref } from "../router.js";
import { buildElements, buildStyle, exportPng, highlight, readGraphColors } from "../utils/graph-elements.js";
import { type GraphMode, fitToView, layoutComponents, shiftToReveal } from "../utils/graph-layout.js";
import { useEscapeKey } from "./use-escape-key.js";

cytoscape.use(dagre);

const PNG_FILE_NAME = "dataform-lineage.png";
/** 選んだノードをカードの陰から出すときに、カードとの間に空ける幅 */
const REVEAL_MARGIN = 24;
const REVEAL_DURATION_MS = 200;

interface UseLineageGraphArgs {
  nodes: readonly CatalogNode[];
  /** 強調表示するノード（モデルページのミニマップで自分自身を示す） */
  focusId: ActionId | undefined;
  mode: GraphMode;
}

interface UseLineageGraphResult {
  /** グラフを描く先の要素に付ける */
  containerRef: RefObject<HTMLDivElement | null>;
  /** 選択中ノードのカードに付ける。カードが選んだノードを隠さないよう、位置を測るのに使う */
  cardRef: RefObject<HTMLDivElement | null>;
  /** full で選択中のノード */
  selected: CatalogNode | undefined;
  clearSelection: () => void;
  fitToScreen: () => void;
  downloadPng: () => void;
}

/**
 * cytoscape のグラフを containerRef の要素に描き、選択状態と操作を返す。
 * nodes / focusId / mode のどれかが変わるとグラフを作り直す（ズーム位置と選択は消える）ので、
 * 呼び出し側は中身が同じ間 nodes の参照を保つこと。
 */
export const useLineageGraph = ({ nodes, focusId, mode }: UseLineageGraphArgs): UseLineageGraphResult => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const [selectedId, setSelectedId] = useState<ActionId | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const cy = cytoscape({
      container,
      elements: buildElements(nodes, focusId, mode),
      style: buildStyle(mode, readGraphColors()),
      layout: { name: "preset" },
      minZoom: 0.02,
      maxZoom: 1.5,
      wheelSensitivity: 0.3,
      userZoomingEnabled: mode === "full",
      boxSelectionEnabled: false,
    });
    cyRef.current = cy;

    layoutComponents(cy, container.clientWidth / Math.max(container.clientHeight, 1), mode);
    fitToView(cy);

    const select = (id: ActionId | null) => {
      highlight(cy, id);
      setSelectedId(id);
    };
    if (mode === "mini") {
      cy.on("tap", "node", (event) => navigate(nodeHref(event.target.id() as ActionId)));
    } else {
      cy.on("tap", "node", (event) => select(event.target.id() as ActionId));
      cy.on("tap", (event) => {
        if (event.target === cy) select(null);
      });
      cy.on("dbltap", "node", (event) => navigate(nodeHref(event.target.id() as ActionId)));
    }
    cy.on("mouseover", "node", () => {
      container.style.cursor = "pointer";
    });
    cy.on("mouseout", "node", () => {
      container.style.cursor = "";
    });

    return () => {
      cyRef.current = null;
      setSelectedId(null);
      cy.destroy();
    };
  }, [nodes, focusId, mode]);

  // カードは図の右上に重ねて出すので、右上のノードを選ぶと選んだもの自身が隠れる。隠れたときだけ図をずらす
  useEffect(() => {
    const cy = cyRef.current;
    const container = containerRef.current;
    const card = cardRef.current;
    if (!selectedId || !cy || !container || !card) return;
    const node = cy.getElementById(selectedId);
    if (node.empty()) return;
    const origin = container.getBoundingClientRect();
    const cover = card.getBoundingClientRect();
    const box = node.renderedBoundingBox();
    const shift = shiftToReveal(
      { left: box.x1, top: box.y1, right: box.x2, bottom: box.y2 },
      { left: cover.left - origin.left, top: cover.top - origin.top, right: cover.right - origin.left, bottom: cover.bottom - origin.top },
      REVEAL_MARGIN,
    );
    if (shift.x !== 0 || shift.y !== 0) cy.animate({ panBy: shift }, { duration: REVEAL_DURATION_MS });
  }, [selectedId]);

  const clearSelection = () => {
    if (cyRef.current) highlight(cyRef.current, null);
    setSelectedId(null);
  };
  useEscapeKey(selectedId !== null, clearSelection);

  const fitToScreen = () => {
    if (cyRef.current) fitToView(cyRef.current);
  };

  const downloadPng = () => {
    if (!cyRef.current) return;
    const link = document.createElement("a");
    link.href = exportPng(cyRef.current);
    link.download = PNG_FILE_NAME;
    link.click();
  };

  const selected = selectedId ? nodes.find((n) => n.id === selectedId) : undefined;
  return { containerRef, cardRef, selected, clearSelection, fitToScreen, downloadPng };
};
