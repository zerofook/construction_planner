import { ProjectContext, GeneratedPlan, Project } from '../types';

const API_BASE = '/api';

class ApiClient {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async generatePlan(context: ProjectContext): Promise<GeneratedPlan> {
    return this.request<GeneratedPlan>('/generate', {
      method: 'POST',
      body: JSON.stringify(context),
    });
  }

  async createProject(data: { title: string; context: ProjectContext; plan: GeneratedPlan }): Promise<{ id: string; title: string; context: ProjectContext; created_at: string }> {
    return this.request('/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getProject(id: string): Promise<Project> {
    return this.request<Project>(`/projects/${id}`);
  }

  async generatePlanFromDescription(description: string): Promise<{
    context: ProjectContext;
    baselineChoice: any;
    plan: GeneratedPlan;
    notesUsed: Array<{ id: string; title: string }>;
  }> {
    return this.request('/plan/freeform', {
      method: 'POST',
      body: JSON.stringify({ description }),
    });
  }
}

export const apiClient = new ApiClient();
