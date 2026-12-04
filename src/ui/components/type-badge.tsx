import type { NodeType } from "../../core/types.js";
import { TYPE_COLORS, TYPE_LABELS } from "../models/node-type.js";

interface TypeBadgeProps {
  type: NodeType;
  /** 色の点だけにする（一覧の行頭など、種別名を並べる幅がない場所用） */
  compact?: boolean;
}

export const TypeBadge = ({ type, compact = false }: TypeBadgeProps) =>
  compact ? (
    <span className="type-dot" style={{ background: TYPE_COLORS[type] }} title={TYPE_LABELS[type]} role="img" aria-label={TYPE_LABELS[type]} />
  ) : (
    <span className="type-badge" style={{ background: TYPE_COLORS[type] }}>
      {TYPE_LABELS[type]}
    </span>
  );
