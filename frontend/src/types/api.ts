export type ProjectColor = 'BLUE' | 'GREEN' | 'AMBER' | 'RED' | 'PURPLE' | 'TEAL';

export const PROJECT_COLORS: readonly ProjectColor[] = [
  'BLUE',
  'GREEN',
  'AMBER',
  'RED',
  'PURPLE',
  'TEAL',
] as const;

export type ProjectStatus = 'ACTIVE' | 'ARCHIVED';
export type AssigneeStatus = 'ACTIVE' | 'INACTIVE';
export type EntityId = string | number;

export interface AuthUser {
  username: string;
}

export interface ProjectInput {
  name: string;
  description?: string;
  color?: string;
  gitlabUrl?: string;
}

export interface Project extends ProjectInput {
  id: EntityId;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AssigneeInput {
  name: string;
  email?: string;
}

export interface InactivationWarning {
  code: string;
  message: string;
  count: number;
}

export interface Assignee extends AssigneeInput {
  id: EntityId;
  status: AssigneeStatus;
  createdAt: string;
  updatedAt: string;
  warning?: InactivationWarning;
}
