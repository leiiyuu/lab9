import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center h-[80vh]">
      <h2 className="text-3xl font-bold text-white">404</h2>
      <p className="text-slate-400 mt-2">Page not found</p>
      <Link to="/" className="mt-4 text-blue-400 hover:text-blue-300">
        Go back to Gallery
      </Link>
    </div>
  );
}
