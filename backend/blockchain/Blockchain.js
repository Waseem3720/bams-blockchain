const Block = require('./Block');

class Blockchain {
  constructor(chainName = 'Generic Chain', difficulty = 4) {
    this.chainName = chainName;
    this.chain = [];
    this.difficulty = difficulty;
  }

  /**
   * Create genesis block for the chain
   * @param {string} parentHash - Hash from parent chain (if applicable)
   * @param {object} genesisData - Initial data for genesis block
   */
  createGenesisBlock(parentHash = '0', genesisData = {}) {
    const genesisBlock = new Block(
      0,
      Date.now(),
      [{
        type: 'genesis',
        chainName: this.chainName,
        data: genesisData,
        message: `Genesis block for ${this.chainName}`
      }],
      parentHash,
      this.difficulty
    );
    
    genesisBlock.mineBlock(this.difficulty);
    this.chain.push(genesisBlock);
    
    console.log(`✓ Genesis block created for ${this.chainName}`);
    return genesisBlock;
  }

  /**
   * Get the latest block in the chain
   */
  getLatestBlock() {
    if (this.chain.length === 0) {
      throw new Error(`Chain ${this.chainName} is empty. Create genesis block first.`);
    }
    return this.chain[this.chain.length - 1];
  }

  /**
   * Get the latest block hash
   */
  getLatestHash() {
    if (this.chain.length === 0) {
      return '0';
    }
    return this.getLatestBlock().hash;
  }

  /**
   * Add a new block to the chain
   * @param {array} transactions - Array of transactions/data
   */
  addBlock(transactions) {
    if (this.chain.length === 0) {
      throw new Error('Cannot add block. Genesis block does not exist.');
    }

    const newBlock = new Block(
      this.chain.length,
      Date.now(),
      transactions,
      this.getLatestHash(),
      this.difficulty
    );

    newBlock.mineBlock(this.difficulty);
    this.chain.push(newBlock);

    console.log(`✓ Block #${newBlock.index} added to ${this.chainName}`);
    return newBlock;
  }

  /**
   * Validate the entire blockchain
   * Checks:
   * 1. Each block's hash is correctly calculated
   * 2. Each block's previousHash matches the previous block's hash
   * 3. Each block meets PoW requirements
   */
  isChainValid() {
    // Check if chain exists
    if (this.chain.length === 0) {
      return { valid: false, error: 'Chain is empty' };
    }

    // Validate each block
    for (let i = 0; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];

      // 1. Validate hash calculation
      if (!currentBlock.hasValidHash()) {
        return {
          valid: false,
          error: `Block #${i} has invalid hash`,
          blockIndex: i
        };
      }

      // 2. Validate Proof of Work
      if (!currentBlock.hasValidProofOfWork(this.difficulty)) {
        return {
          valid: false,
          error: `Block #${i} does not meet PoW requirements`,
          blockIndex: i
        };
      }

      // 3. Validate chain linkage (skip genesis block)
      if (i > 0) {
        const previousBlock = this.chain[i - 1];
        if (currentBlock.previousHash !== previousBlock.hash) {
          return {
            valid: false,
            error: `Block #${i} has invalid previousHash link`,
            blockIndex: i,
            expected: previousBlock.hash,
            actual: currentBlock.previousHash
          };
        }
      }
    }

    return { valid: true, message: `${this.chainName} is valid` };
  }

  /**
   * Get block by index
   */
  getBlock(index) {
    if (index < 0 || index >= this.chain.length) {
      return null;
    }
    return this.chain[index];
  }

  /**
   * Get all blocks in the chain
   */
  getAllBlocks() {
    return this.chain.map(block => block.toJSON());
  }

  /**
   * Get chain length
   */
  getChainLength() {
    return this.chain.length;
  }

  /**
   * Search blocks by transaction type or content
   */
  searchBlocks(searchTerm) {
    return this.chain.filter(block => {
      const blockString = JSON.stringify(block.transactions).toLowerCase();
      return blockString.includes(searchTerm.toLowerCase());
    });
  }

  /**
   * Get the genesis block's previous hash (parent chain link)
   */
  getParentChainHash() {
    if (this.chain.length === 0) {
      return null;
    }
    return this.chain[0].previousHash;
  }

  /**
   * Export chain to JSON
   */
  toJSON() {
    return {
      chainName: this.chainName,
      difficulty: this.difficulty,
      length: this.chain.length,
      chain: this.chain.map(block => block.toJSON())
    };
  }

  /**
   * Import chain from JSON
   */
  static fromJSON(data) {
    const blockchain = new Blockchain(data.chainName, data.difficulty);
    blockchain.chain = data.chain.map(blockData => Block.fromJSON(blockData));
    return blockchain;
  }

  /**
   * Get chain statistics
   */
  getChainStats() {
    return {
      chainName: this.chainName,
      totalBlocks: this.chain.length,
      difficulty: this.difficulty,
      latestHash: this.getLatestHash(),
      genesisHash: this.chain.length > 0 ? this.chain[0].hash : null,
      parentChainHash: this.getParentChainHash(),
      isValid: this.isChainValid().valid
    };
  }
}

module.exports = Blockchain;