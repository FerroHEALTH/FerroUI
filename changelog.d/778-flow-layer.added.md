- `@ferrohealth/ui/flow`, the flow layer on React Flow and elkjs, for the plan
  graph, a mapping flow and a federation topology: `FlowView` shows a flow as
  a graph or as its outline, the only view below 40 rem; `FlowCanvas` in read
  or edit mode with the family theme, the zoom controls, a minimap above
  twelve nodes and React Flow's attribution; `useElkLayout` with the
  `pipeline`, `nested` and `hub` presets, kept by the graph's shape; the node
  types `StatusNode`, `ContainerNode`, `GatewayNode` and `EventNode` with
  `RepeatStack`, the edge types `StateEdge` and `BranchEdge`, beside which a
  console passes its own; `FlowOutline` as a WAI-ARIA tree;
  `FlowDetailSheet`; `FlowLegend`; and `@ferrohealth/ui/flow.css`. Every node
  is named and reachable by Tab. `scripts/checks/licences.sh` holds every
  package of the lockfile to the licence policy, which records elkjs under
  EPL-2.0.
