import API from './axios';

/**
 * Fetch all projects owned by the authenticated user.
 */
export const fetchProjects = async () => {
  const res = await API.get('/projects');
  return res.data;
};

/**
 * Register a new project in the user's inventory.
 */
export const createProject = async ({ name, description, baseUrl, mcpUrl }) => {
  const payload = { name, description, baseUrl };
  if (mcpUrl) {
    payload.mcpUrl = mcpUrl;
  }
  const res = await API.post('/projects', payload);
  return res.data;
};

/**
 * Delete a project by its UUID.
 */
export const deleteProject = async (projectId) => {
  const res = await API.delete(`/projects/${projectId}`);
  return res.data;
};

/**
 * Exchange a one-time approval code with the project's MCP connector.
 */
export const connectProject = async (projectId, { code, mcpUrl }) => {
  const payload = { code };
  if (mcpUrl) {
    payload.mcpUrl = mcpUrl;
  }
  const res = await API.post(`/projects/${projectId}/connect`, payload);
  return res.data;
};
