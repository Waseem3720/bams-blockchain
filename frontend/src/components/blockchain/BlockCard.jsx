 import React from 'react';
import { FiHash, FiClock, FiLock } from 'react-icons/fi';
import { HiOutlineCube } from 'react-icons/hi';
import { truncateHash, formatDateTime, meetsPoW } from '../../utils/helpers';
import { toast } from 'react-toastify';

const BlockCard = ({ block, difficulty = 4 }) => {
  const copyHash = (hash) => {
    navigator.clipboard.writeText(hash);
    toast.success('Hash copied to clipboard!');
  };

  const isValidPoW = meetsPoW(block.hash, difficulty);

  return (
    <div className="bg-white rounded-lg shadow-card p-6 border-l-4 border-blue-500 hover:shadow-lg transition-all duration-200">
      {/* Block Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
            isValidPoW ? 'bg-green-100' : 'bg-red-100'
          }`}>
            <HiOutlineCube className={isValidPoW ? 'text-green-600' : 'text-red-600'} size={24} />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Block #{block.index}</h3>
            <p className="text-sm text-gray-500">
              {isValidPoW ? '✓ Valid PoW' : '✗ Invalid PoW'}
            </p>
          </div>
        </div>
        <span className="badge badge-info">Nonce: {block.nonce}</span>
      </div>

      {/* Block Details */}
      <div className="space-y-3">
        {/* Hash */}
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <FiHash className="text-gray-400" size={16} />
            <span className="text-xs font-medium text-gray-600">Block Hash</span>
          </div>
          <div 
            className="bg-gray-50 p-3 rounded-lg font-mono text-sm text-gray-800 break-all cursor-pointer hover:bg-gray-100 transition-colors"
            onClick={() => copyHash(block.hash)}
            title="Click to copy"
          >
            {block.hash}
          </div>
        </div>

        {/* Previous Hash */}
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <FiLock className="text-gray-400" size={16} />
            <span className="text-xs font-medium text-gray-600">Previous Hash</span>
          </div>
          <div 
            className="bg-gray-50 p-3 rounded-lg font-mono text-sm text-gray-800 break-all cursor-pointer hover:bg-gray-100 transition-colors"
            onClick={() => copyHash(block.previousHash)}
            title="Click to copy"
          >
            {block.previousHash === '0' ? 'Genesis Block' : block.previousHash}
          </div>
        </div>

        {/* Timestamp */}
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <FiClock className="text-gray-400" size={16} />
            <span className="text-xs font-medium text-gray-600">Timestamp</span>
          </div>
          <div className="bg-gray-50 p-3 rounded-lg text-sm text-gray-800">
            {formatDateTime(block.timestamp)}
          </div>
        </div>

        {/* Transactions */}
        <div>
          <span className="text-xs font-medium text-gray-600">Transactions ({block.transactions?.length || 0})</span>
          <div className="mt-2 space-y-2 max-h-40 overflow-y-auto">
            {block.transactions?.map((tx, idx) => (
              <div key={idx} className="bg-blue-50 p-3 rounded-lg text-sm">
                <div className="font-medium text-blue-900">{tx.type}</div>
                {tx.status && (
                  <div className="text-blue-700 mt-1">
                    Status: <span className="font-semibold">{tx.status}</span>
                  </div>
                )}
                {tx.studentName && (
                  <div className="text-blue-700 mt-1">
                    Student: {tx.studentName}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlockCard;
