import type { CatalogColumn } from "../../core/types.js";
import { nodeHref } from "../router.js";
import { Markdown } from "./markdown.js";

interface ColumnsTableProps {
  columns: readonly CatalogColumn[];
}

export const ColumnsTable = ({ columns }: ColumnsTableProps) => {
  // どのカラムにも検査が無ければ、空の列を出さない
  const hasTests = columns.some((c) => c.tests?.length);
  return (
    <table className="columns">
      <thead>
        <tr>
          <th scope="col">Column</th>
          <th scope="col">Description</th>
          {hasTests && <th scope="col">Assertions</th>}
        </tr>
      </thead>
      <tbody>
        {columns.map((column) => (
          <tr key={column.name}>
            <td>
              <code>{column.name}</code>
            </td>
            <td>
              <Markdown text={column.description} />
            </td>
            {hasTests && (
              <td>
                <span className="chips">
                  {column.tests?.map((test) => (
                    <a key={test.assertion + test.label} className="chip" href={nodeHref(test.assertion)}>
                      {test.label}
                    </a>
                  ))}
                </span>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
