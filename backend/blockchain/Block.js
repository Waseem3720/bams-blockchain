const crypto = require('crypto');

class Block {
  constructor(index, timestamp, transactions, previousHash = '', difficulty = 4) {
    this.index = index;
    this.timestamp = timestamp;
    this.transactions = transactions;
    this.previousHash = previousHash;
    this.nonce = 0;
    this.difficulty = difficulty;
    this.hash = this.calculateHash();
  }

  /**
   * Calculate SHA-256 hash for the block
   * Includes: timestamp, transactions, previousHash, nonce
   */
  calculateHash() {
    const data = 
      this.timestamp + 
      JSON.stringify(this.transactions) + 
      this.previousHash + 
      this.nonce;
    
    return crypto
      .createHash('sha256')
      .update(data)
      .digest('hex');
  }

  /**
   * Proof of Work: Mine block until hash starts with required number of zeros
   */
  mineBlock(difficulty = this.difficulty) {
    const target = '0'.repeat(difficulty);
    
    while (this.hash.substring(0, difficulty) !== target) {
      this.nonce++;
      this.hash = this.calculateHash();
    }
    
    console.log(`Block mined: ${this.hash} (nonce: ${this.nonce})`);
    return this.hash;
  }

  /**
   * Validate if block hash is correctly calculated
   */
  hasValidHash() {
    const calculatedHash = this.calculateHash();
    return calculatedHash === this.hash;
  }

  /**
   * Validate if block meets Proof of Work requirements
   */
  hasValidProofOfWork(difficulty = this.difficulty) {
    const target = '0'.repeat(difficulty);
    return this.hash.substring(0, difficulty) === target;
  }

  /**
   * Convert block to JSON format
   */
  toJSON() {
    return {
      index: this.index,
      timestamp: this.timestamp,
      transactions: this.transactions,
      previousHash: this.previousHash,
      nonce: this.nonce,
      hash: this.hash,
      difficulty: this.difficulty
    };
  }

  /**
   * Create block from JSON data
   */
  static fromJSON(data) {
    const block = new Block(
      data.index,
      data.timestamp,
      data.transactions,
      data.previousHash,
      data.difficulty || 4
    );
    block.nonce = data.nonce;
    block.hash = data.hash;
    return block;
  }
}

module.exports = Block;