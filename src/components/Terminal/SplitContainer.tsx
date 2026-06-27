import { useState, useRef, useCallback, type CSSProperties } from 'react';
import type { SplitNode } from '../../stores/useStore';
import { PaneTreeView } from './PaneTreeView';

interface Props {
  direction: 'horizontal' | 'vertical';
  ratio: number;
  path: boolean[];
  workspaceId: string;
  a: SplitNode;
  b: SplitNode;
}

const MIN_PANE_LENGTH = 100;

export function SplitContainer({ direction, ratio, path, workspaceId, a, b }: Props) {
  const [hovering, setHovering] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isHorizontal = direction === 'horizontal';

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      const baseRatio = ratio;

      const handleMouseMove = (e: MouseEvent) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const total = isHorizontal ? rect.width : rect.height;
        if (total <= 0) return;

        const pos = isHorizontal ? e.clientX - rect.left : e.clientY - rect.top;
        const minFraction = MIN_PANE_LENGTH / total;
        const newRatio = Math.max(minFraction, Math.min(1 - minFraction, pos / total));
        // In a real implementation, this would update the store.
        void newRatio;
        void baseRatio;
      };

      const handleMouseUp = () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    },
    [ratio, isHorizontal]
  );

  const containerStyle: CSSProperties = {
    display: 'flex',
    flexDirection: isHorizontal ? 'row' : 'column',
    width: '100%',
    height: '100%',
    position: 'relative',
  };

  const firstStyle: CSSProperties = isHorizontal
    ? { width: `${ratio * 100}%`, height: '100%', flexShrink: 0 }
    : { height: `${ratio * 100}%`, width: '100%', flexShrink: 0 };

  const dividerStyle: CSSProperties = {
    [isHorizontal ? 'width' : 'height']: 1,
    background: hovering ? 'rgba(255,255,255,0.18)' : 'var(--divider)',
    flexShrink: 0,
    transition: 'background 0.12s ease-out',
    cursor: isHorizontal ? 'col-resize' : 'row-resize',
    position: 'relative',
    zIndex: 2,
  };

  // Invisible wider grab area for easier dragging.
  const grabAreaStyle: CSSProperties = {
    position: 'absolute',
    [isHorizontal ? 'left' : 'top']: isHorizontal ? 'calc(50% - 4.5px)' : 'calc(50% - 4.5px)',
    [isHorizontal ? 'width' : 'height']: 9,
    [isHorizontal ? 'top' : 'left']: 0,
    [isHorizontal ? 'height' : 'width']: '100%',
    cursor: isHorizontal ? 'col-resize' : 'row-resize',
    zIndex: 3,
  };

  return (
    <div ref={containerRef} style={containerStyle}>
      <div style={firstStyle}>
        <PaneTreeView node={a} workspaceId={workspaceId} path={[...path, false]} />
      </div>
      <div style={dividerStyle}>
        <div
          style={grabAreaStyle}
          onMouseDown={handleMouseDown}
          onMouseEnter={() => setHovering(true)}
          onMouseLeave={() => setHovering(false)}
        />
      </div>
      <div style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
        <PaneTreeView node={b} workspaceId={workspaceId} path={[...path, true]} />
      </div>
    </div>
  );
}
