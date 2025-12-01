 
import React from 'react';
import { FiCheckCircle, FiXCircle, FiAlertCircle } from 'react-icons/fi';

const ValidationStatus = ({ validation }) => {
  if (!validation) return null;

  const { valid, error } = validation;

  return (
    <div className={`rounded-lg p-4 ${
      valid ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
    }`}>
      <div className="flex items-start space-x-3">
        {valid ? (
          <FiCheckCircle className="text-green-600 flex-shrink-0 mt-0.5" size={24} />
        ) : (
          <FiXCircle className="text-red-600 flex-shrink-0 mt-0.5" size={24} />
        )}
        <div className="flex-1">
          <h4 className={`font-semibold ${valid ? 'text-green-900' : 'text-red-900'}`}>
            {valid ? 'Blockchain Valid ✓' : 'Blockchain Invalid ✗'}
          </h4>
          {error && (
            <p className="text-sm text-red-700 mt-1">{error}</p>
          )}
          {valid && (
            <p className="text-sm text-green-700 mt-1">
              All blocks are properly linked and meet PoW requirements.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ValidationStatus;