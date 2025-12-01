const Blockchain = require('./Blockchain');

class ClassChain extends Blockchain {
  constructor(classId, className, departmentId, departmentChain, difficulty = 4) {
    super(`Class: ${className}`, difficulty);
    this.classId = classId;
    this.className = className;
    this.departmentId = departmentId;
    this.departmentChain = departmentChain;
    this.studentChains = new Map(); // Store references to child student chains
    
    // CRITICAL: Genesis block uses parent department's latest hash
    const parentHash = departmentChain.getLatestHash();
    
    this.createGenesisBlock(parentHash, {
      classId: this.classId,
      className: this.className,
      departmentId: this.departmentId,
      departmentName: departmentChain.departmentName,
      type: 'class_creation',
      parentChainHash: parentHash,
      createdAt: new Date().toISOString()
    });

    // Register this class chain with parent department
    departmentChain.registerClassChain(classId, this);
  }

  /**
   * Add class metadata update block
   */
  addClassUpdate(updateData) {
    const transactions = [{
      type: 'class_update',
      classId: this.classId,
      className: this.className,
      departmentId: this.departmentId,
      updateType: updateData.updateType || 'metadata_update',
      updates: updateData.updates || {},
      updatedBy: updateData.updatedBy || 'admin',
      timestamp: new Date().toISOString()
    }];

    return this.addBlock(transactions);
  }

  /**
   * Mark class as deleted (soft delete - adds block, doesn't remove)
   */
  deleteClass(deletedBy = 'admin') {
    const transactions = [{
      type: 'class_deletion',
      classId: this.classId,
      className: this.className,
      departmentId: this.departmentId,
      status: 'deleted',
      deletedBy: deletedBy,
      deletedAt: new Date().toISOString(),
      reason: 'Class marked as deleted'
    }];

    return this.addBlock(transactions);
  }

  /**
   * Update class name
   */
  updateClassName(newName, updatedBy = 'admin') {
    const transactions = [{
      type: 'class_name_update',
      classId: this.classId,
      oldName: this.className,
      newName: newName,
      departmentId: this.departmentId,
      updatedBy: updatedBy,
      timestamp: new Date().toISOString()
    }];

    const block = this.addBlock(transactions);
    this.className = newName; // Update in-memory name
    this.chainName = `Class: ${newName}`; // Update chain name
    return block;
  }

  /**
   * Update class section or other metadata
   */
  updateClassMetadata(metadata, updatedBy = 'admin') {
    const transactions = [{
      type: 'class_metadata_update',
      classId: this.classId,
      className: this.className,
      departmentId: this.departmentId,
      metadata: metadata,
      updatedBy: updatedBy,
      timestamp: new Date().toISOString()
    }];

    return this.addBlock(transactions);
  }

  /**
   * Register a child student chain
   */
  registerStudentChain(studentId, studentChain) {
    this.studentChains.set(studentId, studentChain);
    console.log(`✓ Student ${studentId} registered under class ${this.classId}`);
  }

  /**
   * Get all registered student chains
   */
  getStudentChains() {
    return Array.from(this.studentChains.values());
  }

  /**
   * Get specific student chain by ID
   */
  getStudentChain(studentId) {
    return this.studentChains.get(studentId);
  }

  /**
   * Get current class status (check if deleted)
   */
  getClassStatus() {
    // Scan chain from latest to oldest to find most recent status
    for (let i = this.chain.length - 1; i >= 0; i--) {
      const block = this.chain[i];
      for (const transaction of block.transactions) {
        if (transaction.type === 'class_deletion') {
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
   * Get latest class name from chain
   */
  getLatestClassName() {
    // Scan from latest to oldest to find most recent name update
    for (let i = this.chain.length - 1; i >= 0; i--) {
      const block = this.chain[i];
      for (const transaction of block.transactions) {
        if (transaction.type === 'class_name_update') {
          return transaction.newName;
        }
        if (transaction.type === 'genesis' || transaction.type === 'class_creation') {
          return transaction.data?.className || this.className;
        }
      }
    }

    return this.className;
  }

  /**
   * Get class history (all updates chronologically)
   */
  getClassHistory() {
    const history = [];

    for (const block of this.chain) {
      for (const transaction of block.transactions) {
        if (transaction.type.startsWith('class')) {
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
   * Verify parent department chain linkage
   */
  verifyParentChainLink() {
    const genesisBlock = this.chain[0];
    const parentChainHash = genesisBlock.previousHash;
    
    // Check if parent department chain still exists and is valid
    const departmentValidation = this.departmentChain.isChainValid();
    
    return {
      genesisParentHash: parentChainHash,
      currentDepartmentHash: this.departmentChain.getLatestHash(),
      departmentChainValid: departmentValidation.valid,
      linkedToDepartment: this.departmentId
    };
  }

  /**
   * Validate class chain and all child student chains
   */
  validateFullHierarchy() {
    const result = {
      classChain: this.isChainValid(),
      parentLink: this.verifyParentChainLink(),
      studentChains: [],
      overallValid: true
    };

    // Validate class chain itself
    if (!result.classChain.valid) {
      result.overallValid = false;
    }

    // Validate parent department link
    if (!result.parentLink.departmentChainValid) {
      result.overallValid = false;
    }

    // Validate each student chain
    for (const [studentId, studentChain] of this.studentChains) {
      const studentValidation = studentChain.isChainValid();
      
      result.studentChains.push({
        studentId: studentId,
        studentName: studentChain.studentName,
        valid: studentValidation.valid,
        error: studentValidation.error || null,
        genesisParentHash: studentChain.chain[0].previousHash
      });

      if (!studentValidation.valid) {
        result.overallValid = false;
      }
    }

    return result;
  }

  /**
   * Get total attendance count for all students in this class
   */
  getTotalAttendanceCount() {
    let totalAttendance = 0;
    
    for (const studentChain of this.studentChains.values()) {
      // Count attendance blocks (exclude genesis and student metadata blocks)
      const attendanceBlocks = studentChain.chain.filter(block => 
        block.transactions.some(tx => tx.type === 'attendance')
      );
      totalAttendance += attendanceBlocks.length;
    }

    return totalAttendance;
  }

  /**
   * Get class attendance summary
   */
  getClassAttendanceSummary() {
    const summary = {
      classId: this.classId,
      className: this.getLatestClassName(),
      totalStudents: this.studentChains.size,
      studentAttendance: []
    };

    for (const [studentId, studentChain] of this.studentChains) {
      const attendanceCount = studentChain.getAttendanceCount();
      summary.studentAttendance.push({
        studentId: studentId,
        studentName: studentChain.getLatestStudentName(),
        totalAttendance: attendanceCount.total,
        present: attendanceCount.present,
        absent: attendanceCount.absent,
        leave: attendanceCount.leave
      });
    }

    return summary;
  }

  /**
   * Export class chain with metadata
   */
  toJSON() {
    return {
      ...super.toJSON(),
      classId: this.classId,
      className: this.className,
      departmentId: this.departmentId,
      currentStatus: this.getClassStatus(),
      latestName: this.getLatestClassName(),
      totalStudents: this.studentChains.size,
      parentChainHash: this.getParentChainHash()
    };
  }

  /**
   * Get class summary
   */
  getSummary() {
    const status = this.getClassStatus();
    return {
      classId: this.classId,
      className: this.getLatestClassName(),
      departmentId: this.departmentId,
      status: status.status,
      isActive: status.isActive,
      totalBlocks: this.chain.length,
      totalStudents: this.studentChains.size,
      totalAttendance: this.getTotalAttendanceCount(),
      latestHash: this.getLatestHash(),
      genesisHash: this.chain[0].hash,
      parentHash: this.getParentChainHash(),
      isValid: this.isChainValid().valid
    };
  }
}

module.exports = ClassChain;