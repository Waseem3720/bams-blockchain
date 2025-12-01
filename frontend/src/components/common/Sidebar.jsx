import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiGrid, FiUsers, FiBook, FiUserCheck, FiLayers, FiX } from 'react-icons/fi';
import { HiOutlineCube } from 'react-icons/hi';

const Sidebar = ({ isOpen, onClose }) => {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: FiGrid },
    { path: '/departments', label: 'Departments', icon: FiLayers },
    { path: '/classes', label: 'Classes', icon: FiBook },
    { path: '/students', label: 'Students', icon: FiUsers },
    { path: '/attendance', label: 'Attendance', icon: FiUserCheck },
    { path: '/blockchain', label: 'Blockchain', icon: HiOutlineCube },
  ];

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        ></div>
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out z-50 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 lg:static lg:shadow-none`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <HiOutlineCube className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">BAMS</h1>
              <p className="text-xs text-gray-500">Blockchain Attendance</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden text-gray-500 hover:text-gray-700"
          >
            <FiX size={24} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  isActive
                    ? 'bg-blue-50 text-blue-600 font-medium'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg p-4 text-white">
            <p className="text-sm font-semibold mb-1">🔐 Blockchain Secured</p>
            <p className="text-xs opacity-90">All records are immutable and cryptographically verified</p>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;