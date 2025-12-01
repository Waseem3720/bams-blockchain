const Blockchain = require('./Blockchain');

class StudentChain extends Blockchain {
  constructor(studentId, studentName, rollNumber, departmentId, classId, classChain, difficulty = 4) {
    super(`Student: ${studentName} (${rollNumber})`, difficulty);
    this.studentId = studentId;
    this.studentName = studentName;
    this.rollNumber = rollNumber;
    this.departmentId = departmentId;
    this.classId = classId;
    this.classChain = classChain;
    
    // CRITICAL: Genesis block uses parent class's latest hash
    const parentHash = classChain.getLatestHash();
    
    this.createGenesisBlock(parentHash, {
      studentId: this.studentId,
      studentName: this.studentName,
      rollNumber: this.rollNumber,
      classId: this.classId,
      className: classChain.className,
      departmentId: this.departmentId,
      departmentName: classChain.departmentChain.departmentName,
      type: 'student_creation',
      parentChainHash: parentHash,
      createdAt: new Date().toISOString()
    });

    // Register this student chain with parent class
    classChain.registerStudentChain(studentId, this);
  }

  /**
   * Add student metadata update block
   */
  addStudentUpdate(updateData) {
    const transactions = [{
      type: 'student_update',
      studentId: this.studentId,
      studentName: this.studentName,
      rollNumber: this.rollNumber,
      classId: this.classId,
      departmentId: this.departmentId,
      updateType: updateData.updateType || 'metadata_update',
      updates: updateData.updates || {},
      updatedBy: updateData.updatedBy || 'admin',
      timestamp: new Date().toISOString()
    }];

    return this.addBlock(transactions);
  }

  /**
   * Mark student as deleted (soft delete - adds block, doesn't remove)
   */
  deleteStudent(deletedBy = 'admin') {
    const transactions = [{
      type: 'student_deletion',
      studentId: this.studentId,
      studentName: this.studentName,
      rollNumber: this.rollNumber,
      classId: this.classId,
      departmentId: this.departmentId,
      status: 'deleted',
      deletedBy: deletedBy,
      deletedAt: new Date().toISOString(),
      reason: 'Student marked as deleted'
    }];

    return this.addBlock(transactions);
  }

  /**
   * Update student name
   */
  updateStudentName(newName, updatedBy = 'admin') {
    const transactions = [{
      type: 'student_name_update',
      studentId: this.studentId,
      oldName: this.studentName,
      newName: newName,
      rollNumber: this.rollNumber,
      classId: this.classId,
      departmentId: this.departmentId,
      updatedBy: updatedBy,
      timestamp: new Date().toISOString()
    }];

    const block = this.addBlock(transactions);
    this.studentName = newName;
    this.chainName = `Student: ${newName} (${this.rollNumber})`;
    return block;
  }

  /**
   * Update student roll number
   */
  updateRollNumber(newRollNumber, updatedBy = 'admin') {
    const transactions = [{
      type: 'student_rollnumber_update',
      studentId: this.studentId,
      studentName: this.studentName,
      oldRollNumber: this.rollNumber,
      newRollNumber: newRollNumber,
      classId: this.classId,
      departmentId: this.departmentId,
      updatedBy: updatedBy,
      timestamp: new Date().toISOString()
    }];

    const block = this.addBlock(transactions);
    this.rollNumber = newRollNumber;
    this.chainName = `Student: ${this.studentName} (${newRollNumber})`;
    return block;
  }

  /**
   * CRITICAL: Mark attendance - Creates attendance block
   * @param {string} status - 'Present', 'Absent', or 'Leave'
   * @param {string} markedBy - Who marked the attendance
   * @param {string} remarks - Optional remarks
   */
  markAttendance(status, markedBy = 'admin', remarks = '') {
    // Validate status
    const validStatuses = ['Present', 'Absent', 'Leave'];
    if (!validStatuses.includes(status)) {
      throw new Error(`Invalid attendance status. Must be one of: ${validStatuses.join(', ')}`);
    }

    const attendanceDate = new Date();
    const transactions = [{
      type: 'attendance',
      studentId: this.studentId,
      studentName: this.studentName,
      rollNumber: this.rollNumber,
      classId: this.classId,
      className: this.classChain.className,
      departmentId: this.departmentId,
      departmentName: this.classChain.departmentChain.departmentName,
      status: status,
      date: attendanceDate.toISOString(),
      dateString: attendanceDate.toLocaleDateString(),
      timeString: attendanceDate.toLocaleTimeString(),
      markedBy: markedBy,
      remarks: remarks
    }];

    const block = this.addBlock(transactions);
    console.log(`✓ Attendance marked for ${this.studentName}: ${status}`);
    return block;
  }

  /**
   * Get current student status (check if deleted)
   */
  getStudentStatus() {
    // Scan chain from latest to oldest to find most recent status
    for (let i = this.chain.length - 1; i >= 0; i--) {
      const block = this.chain[i];
      for (const transaction of block.transactions) {
        if (transaction.type === 'student_deletion') {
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
   * Get latest student name from chain
   */
  getLatestStudentName() {
    for (let i = this.chain.length - 1; i >= 0; i--) {
      const block = this.chain[i];
      for (const transaction of block.transactions) {
        if (transaction.type === 'student_name_update') {
          return transaction.newName;
        }
        if (transaction.type === 'genesis' || transaction.type === 'student_creation') {
          return transaction.data?.studentName || this.studentName;
        }
      }
    }
    return this.studentName;
  }

  /**
   * Get latest roll number from chain
   */
  getLatestRollNumber() {
    for (let i = this.chain.length - 1; i >= 0; i--) {
      const block = this.chain[i];
      for (const transaction of block.transactions) {
        if (transaction.type === 'student_rollnumber_update') {
          return transaction.newRollNumber;
        }
        if (transaction.type === 'genesis' || transaction.type === 'student_creation') {
          return transaction.data?.rollNumber || this.rollNumber;
        }
      }
    }
    return this.rollNumber;
  }

  /**
   * Get complete attendance history
   */
  getAttendanceHistory() {
    const history = [];

    for (const block of this.chain) {
      for (const transaction of block.transactions) {
        if (transaction.type === 'attendance') {
          history.push({
            blockIndex: block.index,
            blockHash: block.hash,
            timestamp: block.timestamp,
            date: transaction.date,
            dateString: transaction.dateString,
            timeString: transaction.timeString,
            status: transaction.status,
            markedBy: transaction.markedBy,
            remarks: transaction.remarks,
            nonce: block.nonce
          });
        }
      }
    }

    return history;
  }

  /**
   * Get attendance count by status
   */
  getAttendanceCount() {
    const counts = {
      total: 0,
      present: 0,
      absent: 0,
      leave: 0
    };

    for (const block of this.chain) {
      for (const transaction of block.transactions) {
        if (transaction.type === 'attendance') {
          counts.total++;
          const status = transaction.status.toLowerCase();
          if (status === 'present') counts.present++;
          else if (status === 'absent') counts.absent++;
          else if (status === 'leave') counts.leave++;
        }
      }
    }

    return counts;
  }

  /**
   * Get attendance for a specific date
   */
  getAttendanceByDate(dateString) {
    const attendance = [];

    for (const block of this.chain) {
      for (const transaction of block.transactions) {
        if (transaction.type === 'attendance' && transaction.dateString === dateString) {
          attendance.push({
            blockIndex: block.index,
            blockHash: block.hash,
            status: transaction.status,
            time: transaction.timeString,
            markedBy: transaction.markedBy,
            remarks: transaction.remarks
          });
        }
      }
    }

    return attendance;
  }

  /**
   * Get attendance for date range
   */
  getAttendanceByDateRange(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const attendance = [];

    for (const block of this.chain) {
      for (const transaction of block.transactions) {
        if (transaction.type === 'attendance') {
          const txDate = new Date(transaction.date);
          if (txDate >= start && txDate <= end) {
            attendance.push({
              blockIndex: block.index,
              blockHash: block.hash,
              date: transaction.dateString,
              time: transaction.timeString,
              status: transaction.status,
              markedBy: transaction.markedBy,
              remarks: transaction.remarks
            });
          }
        }
      }
    }

    return attendance;
  }

  /**
   * Get attendance percentage
   */
  getAttendancePercentage() {
    const counts = this.getAttendanceCount();
    
    if (counts.total === 0) {
      return 0;
    }

    return ((counts.present / counts.total) * 100).toFixed(2);
  }

  /**
   * Verify parent class chain linkage
   */
  verifyParentChainLink() {
    const genesisBlock = this.chain[0];
    const parentChainHash = genesisBlock.previousHash;
    
    const classValidation = this.classChain.isChainValid();
    
    return {
      genesisParentHash: parentChainHash,
      currentClassHash: this.classChain.getLatestHash(),
      classChainValid: classValidation.valid,
      linkedToClass: this.classId,
      linkedToDepartment: this.departmentId
    };
  }

  /**
   * Get student history (all updates chronologically)
   */
  getStudentHistory() {
    const history = [];

    for (const block of this.chain) {
      for (const transaction of block.transactions) {
        history.push({
          blockIndex: block.index,
          blockHash: block.hash,
          timestamp: block.timestamp,
          transactionType: transaction.type,
          transaction: transaction
        });
      }
    }

    return history;
  }

  /**
   * Validate complete hierarchy (Department → Class → Student)
   */
  validateFullHierarchy() {
    const result = {
      studentChain: this.isChainValid(),
      parentClassLink: this.verifyParentChainLink(),
      classChainValidation: this.classChain.isChainValid(),
      departmentChainValidation: this.classChain.departmentChain.isChainValid(),
      overallValid: true
    };

    // Check each level
    if (!result.studentChain.valid) result.overallValid = false;
    if (!result.parentClassLink.classChainValid) result.overallValid = false;
    if (!result.classChainValidation.valid) result.overallValid = false;
    if (!result.departmentChainValidation.valid) result.overallValid = false;

    return result;
  }

  /**
   * Export student chain with metadata
   */
  toJSON() {
    return {
      ...super.toJSON(),
      studentId: this.studentId,
      studentName: this.studentName,
      rollNumber: this.rollNumber,
      classId: this.classId,
      departmentId: this.departmentId,
      currentStatus: this.getStudentStatus(),
      latestName: this.getLatestStudentName(),
      latestRollNumber: this.getLatestRollNumber(),
      attendanceCount: this.getAttendanceCount(),
      attendancePercentage: this.getAttendancePercentage(),
      parentChainHash: this.getParentChainHash()
    };
  }

  /**
   * Get student summary
   */
  getSummary() {
    const status = this.getStudentStatus();
    const attendance = this.getAttendanceCount();
    
    return {
      studentId: this.studentId,
      studentName: this.getLatestStudentName(),
      rollNumber: this.getLatestRollNumber(),
      classId: this.classId,
      departmentId: this.departmentId,
      status: status.status,
      isActive: status.isActive,
      totalBlocks: this.chain.length,
      attendanceRecords: attendance.total,
      presentCount: attendance.present,
      absentCount: attendance.absent,
      leaveCount: attendance.leave,
      attendancePercentage: this.getAttendancePercentage(),
      latestHash: this.getLatestHash(),
      genesisHash: this.chain[0].hash,
      parentHash: this.getParentChainHash(),
      isValid: this.isChainValid().valid
    };
  }
}

module.exports = StudentChain;