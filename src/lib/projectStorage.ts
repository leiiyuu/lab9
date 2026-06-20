import { BaseDirectory, mkdir, readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';
import { save, open } from '@tauri-apps/plugin-dialog';
import type { Shape } from './shapes/Shape';
import { shapesFromJSON } from './shapeUtils';


export interface ProjectData {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  lineAlg: 'bresenham' | 'wu';
  shapes: any[];
}

const PROJECTS_DIR = 'VectorEngine/projects';
const INDEX_FILE = 'VectorEngine/index.json';

interface ProjectIndex {
  projects: {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
  }[];
}

function getProjectPath(id: string): string {
  return `${PROJECTS_DIR}/${id}.json`;
}

async function ensureProjectsDir(): Promise<void> {
  try {
    await mkdir(PROJECTS_DIR, { 
      baseDir: BaseDirectory.Document, 
      recursive: true 
    });
  } catch (e) {
    console.log('Directory already exists or error:', e);
  }
}


export async function saveProject(
  id: string,
  name: string,
  lineAlg: 'bresenham' | 'wu',
  shapes: Shape[]
): Promise<void> {
  await ensureProjectsDir();
  
  const projectData: ProjectData = {
    id,
    name,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lineAlg,  // ← lineAlg
    shapes: shapes.map(shape => shape.toJSON()),
  };
  
  const filePath = getProjectPath(id);
  await writeTextFile(filePath, JSON.stringify(projectData, null, 2), {
    baseDir: BaseDirectory.Document,
  });
  
  await updateProjectIndex(projectData);
}

export async function loadProject(id: string): Promise<ProjectData | null> {
  try {
    const filePath = getProjectPath(id);
    const content = await readTextFile(filePath, {
      baseDir: BaseDirectory.Document,
    });
    const data = JSON.parse(content) as ProjectData;
    return data;
  } catch (e) {
    console.error('Failed to load project:', e);
    return null;
  }
}


export async function loadProjectWithShapes(id: string): Promise<{
  lineAlg: 'bresenham' | 'wu';
  shapes: Shape[];
  name: string;
} | null> {
  const data = await loadProject(id);
  if (!data) return null;
  
  const shapes = shapesFromJSON(data.shapes);
  
  return {
    lineAlg: data.lineAlg,
    shapes,
    name: data.name,
  };
}

export async function loadProjectIndex(): Promise<ProjectIndex['projects']> {
  try {
    await ensureProjectsDir();
    const content = await readTextFile(INDEX_FILE, {
      baseDir: BaseDirectory.Document,
    });
    const index = JSON.parse(content) as ProjectIndex;
    return index.projects;
  } catch (e) {
    return [];
  }
}


async function updateProjectIndex(project: ProjectData): Promise<void> {
  const projects = await loadProjectIndex();
  
  const existingIndex = projects.findIndex(p => p.id === project.id);
  if (existingIndex !== -1) {
    projects[existingIndex] = {
      id: project.id,
      name: project.name,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    };
  } else {
    projects.push({
      id: project.id,
      name: project.name,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    });
  }
  
  await writeTextFile(INDEX_FILE, JSON.stringify({ projects }, null, 2), {
    baseDir: BaseDirectory.Document,
  });
}

export async function createNewProject(
  name: string, 
  lineAlg: 'bresenham' | 'wu', 
  shapes: Shape[]
): Promise<string> {
  const id = Date.now().toString();
  await saveProject(id, name, lineAlg, shapes);
  return id;
}