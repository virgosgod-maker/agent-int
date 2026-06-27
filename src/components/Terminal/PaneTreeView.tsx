import type { SplitNode } from '../../stores/useStore';
import { SplitContainer } from './SplitContainer';
import { TerminalPane } from './TerminalPane';

interface Props {
  node: SplitNode;
  workspaceId: string;
  path?: boolean[];
}

export function PaneTreeView({ node, workspaceId, path = [] }: Props) {
  if (node.type === 'leaf') {
    return (
      <TerminalPane paneId={node.paneId} workspaceId={workspaceId} />
    );
  }

  return (
    <SplitContainer
      direction={node.direction}
      ratio={node.ratio}
      path={path}
      workspaceId={workspaceId}
      a={node.a}
      b={node.b}
    />
  );
}
