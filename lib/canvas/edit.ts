import type { CanvasProject } from './types.ts';

function planContent(project: CanvasProject): string {
  return JSON.stringify({
    id: project.id, title: project.title, groups: project.groups, edges: project.edges,
    nodes: project.nodes.map(({ job, ...node }) => ({
      ...node, active: Boolean(job && !['succeeded', 'failed'].includes(job.state)),
    })),
  });
}

/** View/poll saves retain the plan revision; storage has its own CAS revision. */
export function commitCanvasEdit(current: CanvasProject, edited: CanvasProject, now = new Date().toISOString()): CanvasProject {
  const sameGraph = current.id === edited.id && current.title === edited.title && current.nodes === edited.nodes && current.edges === edited.edges && current.groups === edited.groups;
  if (sameGraph || planContent(current) === planContent(edited)) return { ...edited, updatedAt: current.updatedAt };
  // Two meaningful edits within one millisecond must still invalidate an old plan.
  const updatedAt = new Date(Math.max(Date.parse(now), Date.parse(current.updatedAt) + 1)).toISOString();
  return { ...edited, updatedAt };
}
