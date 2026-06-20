import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, Save, Square, Circle, MousePointer2, Trash2, 
  ChevronUp, ChevronDown, Plus, Minus, 
  TrendingUp, PenTool, Triangle as TriangleIcon, LucideProps
} from 'lucide-react';
import { useState, useEffect, useCallback, useMemo } from 'react';
import CanvasScene, { createInitialShapes } from '../components/CanvasScene';
import { LineAlg } from '../lib/raster/RasterRenderer';
import type { Shape } from '../lib/shapes/Shape';
import { 
  Rect, Oval, Line, Triangle, QuadraticBezier, 
  CubicBezier, PathBezier 
} from '../lib/shapes';
import { saveProject, loadProjectWithShapes } from '../lib/projectStorage';

type ToolType = 'select' | 'rect' | 'oval' | 'line' | 'triangle' | 'quadratic' | 'cubic' | 'path';

const CubicIcon = (props: LucideProps) => (
  <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4 L20 20" />
    <path d="M20 4 L4 20" />
    <circle cx="4" cy="4" r="2" />
    <circle cx="20" cy="20" r="2" />
    <circle cx="20" cy="4" r="2" />
    <circle cx="4" cy="20" r="2" />
  </svg>
);

export default function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [selectedTool, setSelectedTool] = useState<ToolType>('select');
  const [lineAlg, setLineAlg] = useState<LineAlg>('bresenham');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [shapes, setShapes] = useState<Shape[]>(() => createInitialShapes());


  const selectedShape = useMemo(() => {
    if (selectedId && shapes.length) {
      return shapes.find(s => s.id === selectedId) || null;
    }
    return null;
  }, [selectedId, shapes]);

  const goBack = useCallback(() => navigate(-1), [navigate]);
  const saveAndGoHome = useCallback(() => navigate('/', { replace: true }), [navigate]);


  const handleDelete = useCallback(() => {
    if (selectedId) {
      setShapes(prevShapes => prevShapes.filter(s => s.id !== selectedId));
      setSelectedId(null);
    }
  }, [selectedId]);


  const moveLayerUp = useCallback(() => {
    setShapes(prevShapes => {
      const idx = prevShapes.findIndex(s => s.id === selectedId);
      if (idx !== -1 && idx < prevShapes.length - 1) {
        const newShapes = [...prevShapes];
        [newShapes[idx], newShapes[idx + 1]] = [newShapes[idx + 1], newShapes[idx]];
        return newShapes;
      }
      return prevShapes;
    });
  }, [selectedId]);


  const moveLayerDown = useCallback(() => {
    setShapes(prevShapes => {
      const idx = prevShapes.findIndex(s => s.id === selectedId);
      if (idx > 0) {
        const newShapes = [...prevShapes];
        [newShapes[idx], newShapes[idx - 1]] = [newShapes[idx - 1], newShapes[idx]];
        return newShapes;
      }
      return prevShapes;
    });
  }, [selectedId]);


  const randomColor = useCallback(() => ({
    r: Math.floor(Math.random() * 255),
    g: Math.floor(Math.random() * 255),
    b: Math.floor(Math.random() * 255),
    a: 255
  }), []);


  const addShape = useCallback(() => {
    const newId = `${selectedTool}_${Date.now()}`;
    const fillColor = randomColor();
    const style = {
      fillStyle: fillColor,
      fillOpacity: selectedTool === 'line' || selectedTool === 'quadratic' || selectedTool === 'cubic' || selectedTool === 'path' ? 0 : 0.7,
      strokeStyle: { r: 0, g: 0, b: 0, a: 255 },
      strokeWidth: 3,
      strokeOpacity: 1,
    };
    
    let newShape: Shape;
    const centerX = 500;
    const centerY = 400;
    
    switch (selectedTool) {
      case 'rect':
        newShape = new Rect(newId, { x: centerX, y: centerY, rotation: 0, scaleX: 1, scaleY: 1 }, style, { width: 120, height: 80 });
        break;
      case 'oval':
        newShape = new Oval(newId, { x: centerX, y: centerY, rotation: 0, scaleX: 1, scaleY: 1 }, style, { radiusX: 70, radiusY: 50 });
        break;
      case 'line':
        newShape = new Line(newId, { x: centerX, y: centerY, rotation: 0, scaleX: 1, scaleY: 1 }, 
          { ...style, fillOpacity: 0 }, { x1: -60, y1: -30, x2: 60, y2: 30 });
        break;
      case 'triangle':
        newShape = new Triangle(newId, { x: centerX, y: centerY, rotation: 0, scaleX: 1, scaleY: 1 }, style,
          { x1: -70, y1: -50, x2: 70, y2: -50, x3: 0, y3: 70 });
        break;
      case 'quadratic':
        newShape = new QuadraticBezier(newId, { x: centerX, y: centerY, rotation: 0, scaleX: 1, scaleY: 1 },
          { ...style, fillOpacity: 0, strokeWidth: 4 },
          { x0: -80, y0: 0, x1: 0, y1: -80, x2: 80, y2: 0 }, 40);
        break;
      case 'cubic':
        newShape = new CubicBezier(newId, { x: centerX, y: centerY, rotation: 0, scaleX: 1, scaleY: 1 },
          { ...style, fillOpacity: 0, strokeWidth: 4 },
          { x0: -100, y0: 0, x1: -50, y1: -80, x2: 50, y2: 80, x3: 100, y3: 0 }, 50);
        break;
      case 'path':
        newShape = new PathBezier(newId, { x: centerX, y: centerY, rotation: 0, scaleX: 1, scaleY: 1 },
          { ...style, fillOpacity: 0, strokeWidth: 4 },
          [{ x: -80, y: -40 }, { x: -40, y: -70 }, { x: 0, y: -20 }, { x: 40, y: -60 }, { x: 80, y: -30 }],
          'catmull', false, 50);
        break;
      default:
        newShape = new Rect(newId, { x: centerX, y: centerY, rotation: 0, scaleX: 1, scaleY: 1 }, style, { width: 120, height: 80 });
    }
    
    setShapes(prev => [...prev, newShape]);
    setSelectedId(newId);
  }, [selectedTool, randomColor]);


  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' && selectedId) {
        handleDelete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, handleDelete]);


  const getShapeIcon = (shape: Shape) => {
    if (shape instanceof Rect) return <Square size={14} />;
    if (shape instanceof Oval) return <Circle size={14} />;
    if (shape instanceof Line) return <Minus size={14} />;
    if (shape instanceof Triangle) return <TriangleIcon size={14} />;
    if (shape instanceof QuadraticBezier) return <TrendingUp size={14} />;
    if (shape instanceof CubicBezier) return <CubicIcon size={14} />;
    if (shape instanceof PathBezier) return <PenTool size={14} />;
    return <Square size={14} />;
  };

const [projectName, setProjectName] = useState(() => {
  return id === 'new' ? 'Новый проект' : `Проект ${id}`;
});

useEffect(() => {
  const loadProjectData = async () => {
    if (id && id !== 'new') {
      try {
        const projectData = await loadProjectWithShapes(id);
        if (projectData) {
          setLineAlg(projectData.lineAlg);
          setShapes(projectData.shapes);
          setProjectName(projectData.name);
        }
      } catch (error) {
        console.error('Error loading project:', error);
      }
    }
  };
  loadProjectData();
}, [id]);


const handleSave = async () => {
  const projectId = id === 'new' ? Date.now().toString() : id as string;
  
  await saveProject(
    projectId,
    projectName,
    lineAlg,
    shapes
  );
  

  if (id === 'new') {
    navigate(`/editor/${projectId}`, { replace: true });
  } else {
    alert('Проект сохранён!');
  }
};

  return (
    <div className="h-screen flex flex-col bg-slate-900">
      {/* Header */}
      <header className="h-14 border-b border-slate-800 flex items-center justify-between px-4 bg-slate-900 flex-shrink-0">
        <button
          onClick={goBack}
          className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={20} />
          Back
        </button>
        <h1 className="text-white font-semibold">
          {id === 'new' ? 'New Project' : `Editing Project ${id}`}
        </h1>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-800 rounded-lg p-1">
            <button
              onClick={() => setLineAlg('bresenham')}
              className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
                lineAlg === 'bresenham' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Брезенхем
            </button>
            <button
              onClick={() => setLineAlg('wu')}
              className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
                lineAlg === 'wu' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Сяолинь Ву
            </button>
          </div>
          <button
  onClick={handleSave}
  className="flex items-center gap-2 px-3 py-1.5 bg-green-600 hover:bg-green-500 rounded-lg transition-colors text-sm"
>
  <Save size={16} />
  Сохранить
</button>
        </div>
      </header>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left toolbar */}
        <aside className="w-16 border-r border-slate-800 bg-slate-900 flex flex-col items-center py-4 gap-2 flex-shrink-0 overflow-y-auto">
          <ToolButton
            icon={<MousePointer2 size={22} />}
            active={selectedTool === 'select'}
            onClick={() => setSelectedTool('select')}
            title="Select (V)"
          />
          <div className="w-8 h-px bg-slate-700 my-1" />
          <ToolButton
            icon={<Square size={22} />}
            active={selectedTool === 'rect'}
            onClick={() => setSelectedTool('rect')}
            title="Rectangle (R)"
          />
          <ToolButton
            icon={<Circle size={22} />}
            active={selectedTool === 'oval'}
            onClick={() => setSelectedTool('oval')}
            title="Ellipse (E)"
          />
          <ToolButton
            icon={<Minus size={22} />}
            active={selectedTool === 'line'}
            onClick={() => setSelectedTool('line')}
            title="Line (L)"
          />
          <ToolButton
            icon={<TriangleIcon size={22} />}
            active={selectedTool === 'triangle'}
            onClick={() => setSelectedTool('triangle')}
            title="Triangle (T)"
          />
          <div className="w-8 h-px bg-slate-700 my-1" />
          <ToolButton
            icon={<TrendingUp size={22} />}
            active={selectedTool === 'quadratic'}
            onClick={() => setSelectedTool('quadratic')}
            title="Quadratic Bezier (Q)"
          />
          <ToolButton
            icon={<CubicIcon size={22} />}
            active={selectedTool === 'cubic'}
            onClick={() => setSelectedTool('cubic')}
            title="Cubic Bezier (C)"
          />
          <ToolButton
            icon={<PenTool size={22} />}
            active={selectedTool === 'path'}
            onClick={() => setSelectedTool('path')}
            title="Catmull-Rom Path (P)"
          />
          <div className="w-8 h-px bg-slate-700 my-1" />
          <ToolButton
            icon={<Plus size={22} />}
            active={false}
            onClick={addShape}
            title="Add shape"
          />
          <ToolButton
            icon={<Trash2 size={20} />}
            active={false}
            onClick={handleDelete}
            title="Delete selected"
            disabled={!selectedId}
          />
          <ToolButton
            icon={<ChevronUp size={20} />}
            active={false}
            onClick={moveLayerUp}
            title="Move layer up"
            disabled={!selectedId}
          />
          <ToolButton
            icon={<ChevronDown size={20} />}
            active={false}
            onClick={moveLayerDown}
            title="Move layer down"
            disabled={!selectedId}
          />
        </aside>

        {/* Панель слоёв */}
        <aside className="w-64 border-r border-slate-800 bg-slate-900 flex flex-col flex-shrink-0">
          <div className="p-3 border-b border-slate-800">
            <h3 className="text-white font-semibold text-sm">Layers</h3>
            <p className="text-xs text-slate-500 mt-1">{shapes.length} objects</p>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {shapes.length === 0 ? (
              <div className="text-center text-slate-500 text-sm py-8">
                No shapes yet<br />
                Click + to add
              </div>
            ) : (
              <div className="space-y-1">
                {shapes.map((shape, index) => (
                  <div
                    key={shape.id}
                    className={`p-2 rounded-lg cursor-pointer transition-colors ${
                      selectedId === shape.id
                        ? 'bg-blue-600/30 border border-blue-500'
                        : 'hover:bg-slate-800 border border-transparent'
                    }`}
                    onClick={() => setSelectedId(shape.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded"
                          style={{ 
                            backgroundColor: `rgba(${shape.style.fillStyle.r}, ${shape.style.fillStyle.g}, ${shape.style.fillStyle.b}, ${shape.style.fillOpacity})` 
                          }}
                        />
                        <div className="text-slate-400">
                          {getShapeIcon(shape)}
                        </div>
                        <span className="text-white text-sm truncate max-w-[100px]">
                          {shape.constructor.name}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500">#{index + 1}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1 ml-5 truncate">
                      {shape.id}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Canvas */}
        <main className="flex-1 bg-slate-100 p-4 overflow-hidden">
          <div className="w-full h-full bg-white rounded-lg shadow-2xl overflow-hidden">
            <CanvasScene 
              lineAlg={lineAlg}
              shapes={shapes}
              selectedId={selectedId}
              onSelectShape={setSelectedId}
              onShapesChange={setShapes}
            />
          </div>
        </main>

        {/* Right properties panel */}
        <aside className="w-72 border-l border-slate-800 bg-slate-900 p-4 flex flex-col flex-shrink-0 overflow-y-auto">
          <h3 className="text-white font-semibold mb-4">Properties</h3>
          
          <div className="space-y-4">
            <div className="bg-slate-800/50 rounded-lg p-3">
              <label className="text-sm text-slate-400 block mb-2">Line Algorithm</label>
              <div className="flex gap-2">
                <span className={`text-xs px-2 py-1 rounded ${lineAlg === 'bresenham' ? 'bg-blue-600' : 'bg-slate-700'} text-white`}>
                  Bresenham
                </span>
                <span className={`text-xs px-2 py-1 rounded ${lineAlg === 'wu' ? 'bg-blue-600' : 'bg-slate-700'} text-white`}>
                  Wu (Anti-aliased)
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                {lineAlg === 'bresenham' 
                  ? 'Sharp stepped lines, fast algorithm' 
                  : 'Smooth anti-aliased lines, slower but beautiful'}
              </p>
            </div>

            {selectedShape && (
              <>
                <div className="bg-slate-800/50 rounded-lg p-3">
                  <h4 className="text-sm text-slate-300 font-medium mb-2 flex items-center gap-2">
                    {getShapeIcon(selectedShape)}
                    Selected Shape
                  </h4>
                  <div className="text-xs text-slate-400 space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Type:</span>
                      <span className="text-white">{selectedShape.constructor.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">ID:</span>
                      <span className="text-white font-mono text-[10px]">{selectedShape.id}</span>
                    </div>
                    <div className="border-t border-slate-700 my-2" />
                    <div className="flex justify-between">
                      <span className="text-slate-500">Position X:</span>
                      <span className="text-white">{selectedShape.transform.x.toFixed(0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Position Y:</span>
                      <span className="text-white">{selectedShape.transform.y.toFixed(0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Rotation:</span>
                      <span className="text-white">{(selectedShape.transform.rotation * 180 / Math.PI).toFixed(0)}°</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Scale X:</span>
                      <span className="text-white">{selectedShape.transform.scaleX.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Scale Y:</span>
                      <span className="text-white">{selectedShape.transform.scaleY.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
                
                <div className="bg-slate-800/50 rounded-lg p-3">
                  <h4 className="text-sm text-slate-300 font-medium mb-2">Fill</h4>
                  <div className="flex items-center justify-between">
                    <div 
                      className="w-10 h-10 rounded-lg border-2 border-slate-600 shadow-inner"
                      style={{ 
                        backgroundColor: `rgba(${selectedShape.style.fillStyle.r}, ${selectedShape.style.fillStyle.g}, ${selectedShape.style.fillStyle.b}, ${selectedShape.style.fillOpacity})` 
                      }}
                    />
                    <span className="text-xs text-slate-400">
                      Opacity: {(selectedShape.style.fillOpacity * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-2">
                    RGB: {selectedShape.style.fillStyle.r}, {selectedShape.style.fillStyle.g}, {selectedShape.style.fillStyle.b}
                  </div>
                </div>

                <div className="bg-slate-800/50 rounded-lg p-3">
                  <h4 className="text-sm text-slate-300 font-medium mb-2">Stroke</h4>
                  <div className="flex items-center justify-between">
                    <div 
                      className="w-8 h-8 rounded-lg border-2 border-slate-600"
                      style={{ 
                        backgroundColor: `rgba(${selectedShape.style.strokeStyle.r}, ${selectedShape.style.strokeStyle.g}, ${selectedShape.style.strokeStyle.b}, ${selectedShape.style.strokeOpacity})` 
                      }}
                    />
                    <span className="text-xs text-slate-400">Width: {selectedShape.style.strokeWidth}px</span>
                  </div>
                </div>

                <button
                  onClick={handleDelete}
                  className="w-full px-3 py-2 bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white rounded-lg text-sm transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 size={16} />
                  Delete Shape
                </button>
              </>
            )}

            {!selectedShape && shapes.length > 0 && (
              <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                <p className="text-xs text-slate-400">Select a shape to see its properties</p>
              </div>
            )}

            {shapes.length === 0 && (
              <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                <p className="text-xs text-slate-400">No shapes yet.<br />Use the toolbar to add shapes!</p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function ToolButton({ 
  icon, 
  active, 
  onClick, 
  title,
  disabled 
}: { 
  icon: React.ReactNode; 
  active: boolean; 
  onClick: () => void; 
  title?: string;
  disabled?: boolean;
}) {
  return (
    <motion.button
      whileHover={disabled ? {} : { scale: 1.05 }}
      whileTap={disabled ? {} : { scale: 0.95 }}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`p-2 rounded-lg transition-all duration-150 ${
        disabled 
          ? 'opacity-30 cursor-not-allowed text-slate-600' 
          : active 
            ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
            : 'text-slate-400 hover:text-white hover:bg-slate-800'
      }`}
    >
      {icon}
    </motion.button>
  );
}