import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, FolderOpen } from 'lucide-react';
import { loadProjectIndex, createNewProject } from '../lib/projectStorage';

interface Project {
  id: string;
  name: string;
  date: string;
}

export default function Gallery() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);


  useEffect(() => {
    const loadProjects = async () => {
      setIsLoading(true);
      try {
        const index = await loadProjectIndex();
        setProjects(index.map(p => ({
          id: p.id,
          name: p.name,
          date: new Date(p.updatedAt).toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
        })));
      } catch (error) {
        console.error('Error loading projects:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadProjects();
  }, []);

  const addProject = async () => {
    try {
      const newId = await createNewProject(
        `Проект ${projects.length + 1}`,
        'bresenham',
        []
      );
      
      navigate(`/editor/${newId}`);
    } catch (error) {
      console.error('Error creating project:', error);
      alert('Не удалось создать проект. Проверьте доступ к папке Documents.');
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold text-white">Мои проекты</h2>
        <button
          onClick={addProject}
          disabled={isLoading}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors disabled:opacity-50"
        >
          <Plus size={20} />
          Новый проект
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-[60vh]">
          <p className="text-slate-400">Загрузка проектов...</p>
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <FolderOpen size={64} className="text-slate-600 mb-4" />
          <p className="text-slate-400 text-lg">Нет проектов</p>
          <p className="text-slate-500 text-sm mt-1">Создайте свой первый проект</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <motion.div
              key={project.id}
              whileHover={{ scale: 1.03, y: -5 }}
              transition={{ type: 'spring', stiffness: 300 }}
            >
              <Link to={`/editor/${project.id}`}>
                <div className="bg-slate-800 rounded-lg p-6 hover:bg-slate-700 transition-all hover:shadow-xl hover:shadow-blue-900/20">
                  <h3 className="text-xl font-semibold text-white mb-2 truncate">
                    {project.name}
                  </h3>
                  <p className="text-sm text-slate-400">{project.date}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}