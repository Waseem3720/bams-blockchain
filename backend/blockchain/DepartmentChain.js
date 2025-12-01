const Blockchain = require('./Blockchain');

class DepartmentChain extends Blockchain {
  constructor(departmentId, departmentName, difficulty = 4) {
    super(`Department: ${departmentName}`, difficulty);
    this.departmentId = departmentId;
    this.departmentName = departmentName;
    this.classChains = new Map(); // Store references to child class chains
    
    // Create genesis block with no parent (top-level chain)
    this.createGenesisBlock('0', {
      departmentId: this.departmentId,
      departmentName: this.departmentName,
      type: 'department_creation',
      createdAt: new Date().toISOString()
    });
  }

  /**
   * Add department metadata update block
   */
  addDepartmentUpdate(updateData) {
    const transactions = [{
      type: 'department_update',
      departmentId: this.departmentId,
      departmentName: this.departmentName,
      updateType: updateData.updateType || 'metadata_update',
      updates: updateData.updates || {},
      updatedBy: updateData.updatedBy || 'admin',
      timestamp: new Date().toISOString()
    }];

    return this.addBlock(transactions);
  }

  /**
   * Mark department as deleted (soft delete - adds block, doesn't remove)
   */
  deleteDepartment(deletedBy = 'admin') {
    const transactions = [{
      type: 'department_deletion',
      departmentId: this.departmentId,
      departmentName: this.departmentName,
      status: 'deleted',
      deletedBy: deletedBy,
      deletedAt: new Date().toISOString(),
      reason: 'Department marked as deleted'
    }];

    return this.addBlock(transactions);
  }

  /**
   * Update department name
   */
  updateDepartmentName(newName, updatedBy = 'admin') {
    const transactions = [{
      type: 'department_name_update',
      departmentId: this.departmentId,
      oldName: this.departmentName,
      newName: newName,
      updatedBy: updatedBy,
      timestamp: new Date().toISOString()
    }];

    const block = this.addBlock(transactions);
    this.departmentName = newName; // Update in-memory name
    this.chainName = `Department: ${newName}`; // Update chain name
    return block;
  }

  /**
   * Register a child class chain
   */
  registerClassChain(classId, classChain) {
    this.classChains.set(classId, classChain);
    console.log(`✓ Class ${classId} registered under department ${this.departmentId}`);
  }

  /**
   * Get all registered class chains
   */
  getClassChains() {
    return Array.from(this.classChains.values());
  }

  /**
   * Get specific class chain by ID
   */
  getClassChain(classId) {
    return this.classChains.get(classId);
  }

  /**
   * Get current department status (check if deleted)
   */
  getDepartmentStatus() {
    // Scan chain from latest to oldest to find most recent status
    for (let i = this.chain.length - 1; i >= 0; i--) {
      const block = this.chain[i];
      for (const transaction of block.transactions) {
        if (transaction.type === 'department_deletion') {
          return {
            isActive: false,
            status: 'deleted',
            deletedAt: transaction.deletedAt,
            deletedBy: transaction.deletedBy
          };
        }
      }
    }

    return {
      isActive: true,
      status: 'active'
    };
  }

  /**
   * Get latest department name from chain
   */
  getLatestDepartmentName() {
    // Scan from latest to oldest to find most recent name update
    for (let i = this.chain.length - 1; i >= 0; i--) {
      const block = this.chain[i];
      for (const transaction of block.transactions) {
        if (transaction.type === 'department_name_update') {
          return transaction.newName;
        }
        if (transaction.type === 'genesis' || transaction.type === 'department_creation') {
          return transaction.data?.departmentName || this.departmentName;
        }
      }
    }

    return this.departmentName;
  }

  /**
   * Get department history (all updates chronologically)
   */
  getDepartmentHistory() {
    const history = [];

    for (const block of this.chain) {
      for (const transaction of block.transactions) {
        if (transaction.type.startsWith('department')) {
          history.push({
            blockIndex: block.index,
            blockHash: block.hash,
            timestamp: block.timestamp,
            transaction: transaction
          });
        }
      }
    }

    return history;
  }

  /**
   * Validate department chain and all child class chains
   */
  validateFullHierarchy() {
    const result = {
      departmentChain: this.isChainValid(),
      classChains: [],
      overallValid: true
    };

    // Validate department chain itself
    if (!result.departmentChain.valid) {
      result.overallValid = false;
    }

    // Validate each class chain
    for (const [classId, classChain] of this.classChains) {
      const classValidation = classChain.isChainValid();
      
      // Check if class chain's genesis block references correct department hash
      const classGenesisBlock = classChain.chain[0];
      const expectedParentHash = this.getLatestHash();
      
      // Note: Class genesis should reference the department hash at time of creation
      // We store this for reference but don't strictly validate here as department may have grown
      
      result.classChains.push({
        classId: classId,
        className: classChain.className,
        valid: classValidation.valid,
        error: classValidation.error || null,
        genesisParentHash: classGenesisBlock.previousHash
      });

      if (!classValidation.valid) {
        result.overallValid = false;
      }
    }

    return result;
  }

  /**
   * Export department chain with metadata
   */
  toJSON() {
    return {
      ...super.toJSON(),
      departmentId: this.departmentId,
      departmentName: this.departmentName,
      currentStatus: this.getDepartmentStatus(),
      latestName: this.getLatestDepartmentName(),
      totalClasses: this.classChains.size
    };
  }

  /**
   * Get department summary
   */
  getSummary() {
    const status = this.getDepartmentStatus();
    return {
      departmentId: this.departmentId,
      departmentName: this.getLatestDepartmentName(),
      status: status.status,
      isActive: status.isActive,
      totalBlocks: this.chain.length,
      totalClasses: this.classChains.size,
      latestHash: this.getLatestHash(),
      genesisHash: this.chain[0].hash,
      isValid: this.isChainValid().valid
    };
  }
}

module.exports = DepartmentChain;