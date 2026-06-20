import { NavLink } from 'react-router-dom';

export default function NavBar() {
  return (
    <nav className="flex justify-between items-center px-6 py-4 border-b border-slate-800 bg-slate-900/50">
      <h1 className="text-xl font-bold text-white">VectorEngine</h1>
      <div className="flex gap-4">
        <NavLink 
          to="/" 
          className={({ isActive }) => 
            isActive ? 'text-blue-400' : 'text-slate-400 hover:text-white'
          }
          end
        >
          Gallery
        </NavLink>
        <NavLink 
          to="/editor/new" 
          className={({ isActive }) => 
            isActive ? 'text-blue-400' : 'text-slate-400 hover:text-white'
          }
        >
          Create
        </NavLink>
      </div>
    </nav>
  );
}
