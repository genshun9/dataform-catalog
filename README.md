# dataform-catalog

A static catalog and lineage viewer for [Dataform](https://github.com/dataform-co/dataform) projects, in the spirit of `dbt docs`. It turns the output of `dataform compile --json` into a single `index.html`.
It never connects to BigQuery, so it needs no credentials.

[日本語](README.ja.md)

![Narrowing the lineage graph and opening an action's page](https://raw.githubusercontent.com/genshun9/dataform-catalog/main/docs/demo.gif)

## Usage

Run the following in the root of a Dataform project.

```sh
npx dataform-catalog generate
npx dataform-catalog serve
```

- `generate` compiles the project and writes `dataform-catalog/index.html`.
- `serve` serves that folder on localhost.
- `npx dataform-catalog --help` lists the options, such as the output folder and the port.

## Requirements

- Node.js 22 or later.
- Dataform CLI (`@dataform/cli`).

## What the catalog shows

- A page per action (table, view, incremental, operation, notebook, assertion, declaration) with its description, documented columns, dependencies, assertions, compiled SQL and source file.
- A lineage graph of the whole project, and a one-hop graph on each page.
- Search across names, descriptions, columns, tags and SQL.

### Narrowing the lineage graph

The lineage page starts from the whole project. You narrow it down from the controls at the top of the page and from the card that opens when you click an action in the graph.

- **Start from**: Pick one or more actions to see only their lineage. You choose separately whether to include what they depend on (Dependencies) and what depends on them (Dependents).
- **Filter**: Narrow by tag, dataset or type. Lineage is traced through the whole project, so actions beyond a filtered-out one are still found.
- **Hide**: From the card, hide an action alone, or together with everything upstream or downstream of it.

Assertions and actions connected to nothing are left out until you ask for them. A graph of more than a few hundred actions asks for confirmation before it is drawn.

## License

MIT
