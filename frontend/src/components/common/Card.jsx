 
import React from 'react';

const Card = ({ 
  children, 
  title, 
  subtitle, 
  action, 
  className = '', 
  hover = false,
  onClick 
}) => {
  return (
    <div 
      className={`bg-white rounded-lg shadow-card p-6 ${hover ? 'card-hover cursor-pointer' : ''} ${className}`}
      onClick={onClick}
    >
      {(title || action) && (
        <div className="flex justify-between items-center mb-4">
          <div>
            {title && <h3 className="text-lg font-semibold text-gray-800">{title}</h3>}
            {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      <div>{children}</div>
    </div>
  );
};

export default Card;