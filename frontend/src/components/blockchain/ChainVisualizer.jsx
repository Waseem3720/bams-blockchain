 import React from 'react';
import { FiArrowRight } from 'react-icons/fi';
import { HiOutlineCube } from 'react-icons/hi';
import { truncateHash } from '../../utils/helpers';

const ChainVisualizer = ({ blocks, chainName, difficulty = 4 }) => {
  if (!blocks || blocks.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <HiOutlineCube size={48} className="mx-auto mb-3 text-gray-400" />
        <p>No blocks to visualize</p>
      </div>
    );
  }

  const getBlockColor = (blockIndex) => {
    if (blockIndex === 0) return 'from-purple-500 to-purple-600'; // Genesis
    return 'from-blue-500 to-blue-600'; // Regular blocks
  };

  const meetsPoW = (hash) => {
    const target = '0'.repeat(difficulty);
    return hash && hash.substring(0, difficulty) === target;
  };

  return (
    <div className="space-y-6">
      {/* Chain Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-4 text-white">
        <h3 className="text-xl font-bold mb-2">{chainName}</h3>
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <p className="opacity-80">Total Blocks</p>
            <p className="text-2xl font-bold">{blocks.length}</p>
          </div>
          <div>
            <p className="opacity-80">Difficulty</p>
            <p className="text-2xl font-bold">{difficulty}</p>
          </div>
          <div>
            <p className="opacity-80">PoW Target</p>
            <p className="text-lg font-mono">{'0'.repeat(difficulty)}...</p>
          </div>
        </div>
      </div>

      {/* Blocks Visualization - Horizontal Scroll */}
      <div className="overflow-x-auto pb-4">
        <div className="flex items-center space-x-4 min-w-max">
          {blocks.map((block, index) => (
            <React.Fragment key={index}>
              {/* Block Card */}
              <div className="relative">
                <div className={`w-64 bg-gradient-to-br ${getBlockColor(index)} rounded-lg shadow-lg p-4 text-white transition-transform hover:scale-105`}>
                  {/* Block Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <HiOutlineCube size={24} />
                      <span className="font-bold text-lg">Block #{block.index}</span>
                    </div>
                    {meetsPoW(block.hash) ? (
                      <span className="bg-green-500 text-white text-xs px-2 py-1 rounded-full">✓ Valid</span>
                    ) : (
                      <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">✗ Invalid</span>
                    )}
                  </div>

                  {/* Block Info */}
                  <div className="space-y-2 text-sm">
                    <div>
                      <p className="opacity-80 text-xs">Hash</p>
                      <p className="font-mono text-xs break-all">{truncateHash(block.hash, 10, 10)}</p>
                    </div>
                    <div>
                      <p className="opacity-80 text-xs">Previous Hash</p>
                      <p className="font-mono text-xs break-all">
                        {block.previousHash === '0' ? 'Genesis' : truncateHash(block.previousHash, 10, 10)}
                      </p>
                    </div>
                    <div className="flex justify-between">
                      <div>
                        <p className="opacity-80 text-xs">Nonce</p>
                        <p className="font-bold">{block.nonce}</p>
                      </div>
                      <div>
                        <p className="opacity-80 text-xs">Transactions</p>
                        <p className="font-bold">{block.transactions?.length || 0}</p>
                      </div>
                    </div>
                  </div>

                  {/* Transaction Preview */}
                  {block.transactions && block.transactions.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-white border-opacity-20">
                      <p className="text-xs opacity-80 mb-1">Latest Transaction:</p>
                      <p className="text-xs font-semibold truncate">
                        {block.transactions[0].type || 'Unknown'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Genesis Block Badge */}
                {index === 0 && (
                  <div className="absolute -top-3 -right-3 bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1 rounded-full shadow-lg">
                    GENESIS
                  </div>
                )}
              </div>

              {/* Arrow Connector */}
              {index < blocks.length - 1 && (
                <div className="flex items-center">
                  <FiArrowRight className="text-gray-400" size={32} />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Vertical Timeline View (Alternative) */}
      <div className="lg:hidden">
        <h4 className="font-semibold text-gray-900 mb-4">Timeline View</h4>
        <div className="space-y-4">
          {blocks.map((block, index) => (
            <div key={index} className="flex items-start space-x-4">
              {/* Timeline Line */}
              <div className="flex flex-col items-center">
                <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${getBlockColor(index)} flex items-center justify-center text-white font-bold shadow-lg`}>
                  {block.index}
                </div>
                {index < blocks.length - 1 && (
                  <div className="w-1 h-16 bg-gray-300"></div>
                )}
              </div>

              {/* Block Info */}
              <div className="flex-1 bg-white rounded-lg shadow p-4">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="font-semibold text-gray-900">Block #{block.index}</h5>
                  {meetsPoW(block.hash) ? (
                    <span className="badge badge-success">Valid</span>
                  ) : (
                    <span className="badge badge-danger">Invalid</span>
                  )}
                </div>
                <div className="text-sm text-gray-600 space-y-1">
                  <p><span className="font-medium">Hash:</span> {truncateHash(block.hash, 8, 8)}</p>
                  <p><span className="font-medium">Nonce:</span> {block.nonce}</p>
                  <p><span className="font-medium">Transactions:</span> {block.transactions?.length || 0}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chain Statistics */}
      <div className="bg-gray-50 rounded-lg p-6">
        <h4 className="font-semibold text-gray-900 mb-4">Chain Statistics</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-1">Genesis Hash</p>
            <p className="font-mono text-xs text-gray-900">{truncateHash(blocks[0]?.hash, 6, 6)}</p>
          </div>
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-1">Latest Hash</p>
            <p className="font-mono text-xs text-gray-900">{truncateHash(blocks[blocks.length - 1]?.hash, 6, 6)}</p>
          </div>
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-1">Total Nonces</p>
            <p className="text-xl font-bold text-gray-900">
              {blocks.reduce((sum, block) => sum + (block.nonce || 0), 0).toLocaleString()}
            </p>
          </div>
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-1">Total Transactions</p>
            <p className="text-xl font-bold text-gray-900">
              {blocks.reduce((sum, block) => sum + (block.transactions?.length || 0), 0)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChainVisualizer;