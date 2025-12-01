/**
 * Comprehensive Blockchain Validation Module
 * Validates Department → Class → Student → Attendance hierarchy
 */

/**
 * Validate a single block's integrity
 */
function validateBlock(block, difficulty = 4) {
  const errors = [];

  // 1. Check if block has required fields
  if (block.index === undefined) errors.push('Block missing index');
  if (!block.timestamp) errors.push('Block missing timestamp');
  if (!block.transactions) errors.push('Block missing transactions');
  if (!block.previousHash && block.previousHash !== '0') errors.push('Block missing previousHash');
  if (block.nonce === undefined) errors.push('Block missing nonce');
  if (!block.hash) errors.push('Block missing hash');

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  // 2. Validate hash calculation
  const crypto = require('crypto');
  const calculatedHash = crypto
    .createHash('sha256')
    .update(
      block.timestamp +
      JSON.stringify(block.transactions) +
      block.previousHash +
      block.nonce
    )
    .digest('hex');

  if (calculatedHash !== block.hash) {
    errors.push(`Block #${block.index}: Hash mismatch (calculated: ${calculatedHash}, stored: ${block.hash})`);
  }

  // 3. Validate Proof of Work
  const target = '0'.repeat(difficulty);
  if (block.hash.substring(0, difficulty) !== target) {
    errors.push(`Block #${block.index}: Does not meet PoW requirements (needs ${difficulty} leading zeros)`);
  }

  return {
    valid: errors.length === 0,
    errors: errors.length > 0 ? errors : null
  };
}

/**
 * Validate chain linkage (previousHash matches previous block's hash)
 */
function validateChainLinkage(chain) {
  const errors = [];

  for (let i = 1; i < chain.length; i++) {
    const currentBlock = chain[i];
    const previousBlock = chain[i - 1];

    if (currentBlock.previousHash !== previousBlock.hash) {
      errors.push(
        `Block #${i}: previousHash (${currentBlock.previousHash}) ` +
        `does not match previous block's hash (${previousBlock.hash})`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors: errors.length > 0 ? errors : null
  };
}

/**
 * Validate entire blockchain (single chain)
 */
function validateBlockchain(blockchain, difficulty = 4) {
  const errors = [];

  // Check if chain exists and has blocks
  if (!blockchain || !blockchain.chain || blockchain.chain.length === 0) {
    return {
      valid: false,
      errors: ['Blockchain is empty or undefined']
    };
  }

  // Validate each block
  for (const block of blockchain.chain) {
    const blockValidation = validateBlock(block, difficulty);
    if (!blockValidation.valid) {
      errors.push(...blockValidation.errors);
    }
  }

  // Validate chain linkage
  const linkageValidation = validateChainLinkage(blockchain.chain);
  if (!linkageValidation.valid) {
    errors.push(...linkageValidation.errors);
  }

  return {
    valid: errors.length === 0,
    chainName: blockchain.chainName || 'Unknown',
    totalBlocks: blockchain.chain.length,
    errors: errors.length > 0 ? errors : null
  };
}

/**
 * Validate Department Chain
 */
function validateDepartmentChain(departmentChain, difficulty = 4) {
  const result = validateBlockchain(departmentChain, difficulty);

  // Additional department-specific validation
  if (result.valid && departmentChain.chain.length > 0) {
    const genesisBlock = departmentChain.chain[0];
    
    // Genesis block should have previousHash = '0' (top-level chain)
    if (genesisBlock.previousHash !== '0') {
      result.valid = false;
      result.errors = result.errors || [];
      result.errors.push(
        `Department genesis block should have previousHash='0', found: ${genesisBlock.previousHash}`
      );
    }
  }

  result.departmentId = departmentChain.departmentId;
  result.departmentName = departmentChain.departmentName;

  return result;
}

/**
 * Validate Class Chain and its link to Department
 */
function validateClassChain(classChain, departmentChain, difficulty = 4) {
  const result = validateBlockchain(classChain, difficulty);

  // Additional class-specific validation
  if (classChain.chain.length > 0 && departmentChain) {
    const classGenesisBlock = classChain.chain[0];
    const expectedParentHash = classGenesisBlock.previousHash;

    // Check if parent hash exists in department chain
    const parentBlockExists = departmentChain.chain.some(
      block => block.hash === expectedParentHash
    );

    if (!parentBlockExists) {
      result.valid = false;
      result.errors = result.errors || [];
      result.errors.push(
        `Class genesis block references non-existent department block hash: ${expectedParentHash}`
      );
    }

    // Validate parent department chain
    const departmentValidation = validateDepartmentChain(departmentChain, difficulty);
    if (!departmentValidation.valid) {
      result.valid = false;
      result.errors = result.errors || [];
      result.errors.push('Parent department chain is invalid');
      result.parentChainErrors = departmentValidation.errors;
    }
  }

  result.classId = classChain.classId;
  result.className = classChain.className;
  result.departmentId = classChain.departmentId;

  return result;
}

/**
 * Validate Student Chain and its link to Class and Department
 */
function validateStudentChain(studentChain, classChain, departmentChain, difficulty = 4) {
  const result = validateBlockchain(studentChain, difficulty);

  // Additional student-specific validation
  if (studentChain.chain.length > 0 && classChain) {
    const studentGenesisBlock = studentChain.chain[0];
    const expectedParentHash = studentGenesisBlock.previousHash;

    // Check if parent hash exists in class chain
    const parentBlockExists = classChain.chain.some(
      block => block.hash === expectedParentHash
    );

    if (!parentBlockExists) {
      result.valid = false;
      result.errors = result.errors || [];
      result.errors.push(
        `Student genesis block references non-existent class block hash: ${expectedParentHash}`
      );
    }

    // Validate parent class chain
    const classValidation = validateClassChain(classChain, departmentChain, difficulty);
    if (!classValidation.valid) {
      result.valid = false;
      result.errors = result.errors || [];
      result.errors.push('Parent class chain is invalid');
      result.parentChainErrors = classValidation.errors;
    }
  }

  result.studentId = studentChain.studentId;
  result.studentName = studentChain.studentName;
  result.rollNumber = studentChain.rollNumber;
  result.classId = studentChain.classId;
  result.departmentId = studentChain.departmentId;

  return result;
}

/**
 * Validate entire hierarchical blockchain system
 * Department → Classes → Students → Attendance
 */
function validateEntireSystem(departmentChains, difficulty = 4) {
  const systemReport = {
    valid: true,
    timestamp: new Date().toISOString(),
    departments: [],
    totalDepartments: 0,
    totalClasses: 0,
    totalStudents: 0,
    totalBlocks: 0,
    errors: []
  };

  // Validate each department
  for (const [deptId, deptChain] of departmentChains) {
    const deptValidation = validateDepartmentChain(deptChain, difficulty);
    systemReport.totalDepartments++;
    systemReport.totalBlocks += deptChain.chain.length;

    const deptReport = {
      departmentId: deptId,
      departmentName: deptChain.departmentName,
      valid: deptValidation.valid,
      blocks: deptChain.chain.length,
      errors: deptValidation.errors,
      classes: []
    };

    if (!deptValidation.valid) {
      systemReport.valid = false;
      systemReport.errors.push(`Department ${deptId} is invalid`);
    }

    // Validate each class in the department
    for (const [classId, classChain] of deptChain.classChains) {
      const classValidation = validateClassChain(classChain, deptChain, difficulty);
      systemReport.totalClasses++;
      systemReport.totalBlocks += classChain.chain.length;

      const classReport = {
        classId: classId,
        className: classChain.className,
        valid: classValidation.valid,
        blocks: classChain.chain.length,
        errors: classValidation.errors,
        students: []
      };

      if (!classValidation.valid) {
        systemReport.valid = false;
        systemReport.errors.push(`Class ${classId} in department ${deptId} is invalid`);
      }

      // Validate each student in the class
      for (const [studentId, studentChain] of classChain.studentChains) {
        const studentValidation = validateStudentChain(
          studentChain,
          classChain,
          deptChain,
          difficulty
        );
        systemReport.totalStudents++;
        systemReport.totalBlocks += studentChain.chain.length;

        const studentReport = {
          studentId: studentId,
          studentName: studentChain.studentName,
          rollNumber: studentChain.rollNumber,
          valid: studentValidation.valid,
          blocks: studentChain.chain.length,
          attendanceRecords: studentChain.getAttendanceCount().total,
          errors: studentValidation.errors
        };

        if (!studentValidation.valid) {
          systemReport.valid = false;
          systemReport.errors.push(
            `Student ${studentId} (${studentChain.studentName}) is invalid`
          );
        }

        classReport.students.push(studentReport);
      }

      deptReport.classes.push(classReport);
    }

    systemReport.departments.push(deptReport);
  }

  return systemReport;
}

/**
 * Simulate tampering and show cascading invalidation
 */
function simulateTampering(departmentChain, blockIndex) {
  const report = {
    action: 'Tampering Simulation',
    targetChain: departmentChain.chainName,
    targetBlock: blockIndex,
    before: {},
    after: {},
    cascadingEffects: []
  };

  // Validate before tampering
  report.before = {
    departmentValid: departmentChain.isChainValid().valid,
    totalClasses: departmentChain.classChains.size,
    totalStudents: 0
  };

  for (const classChain of departmentChain.classChains.values()) {
    report.before.totalStudents += classChain.studentChains.size;
  }

  // Tamper with the block
  if (blockIndex >= 0 && blockIndex < departmentChain.chain.length) {
    const targetBlock = departmentChain.chain[blockIndex];
    const originalHash = targetBlock.hash;
    
    // Modify transaction data
    targetBlock.transactions[0].tampered = true;
    targetBlock.hash = 'TAMPERED_HASH_' + Date.now();

    report.tampering = {
      originalHash: originalHash,
      newHash: targetBlock.hash,
      modified: 'transactions and hash'
    };
  }

  // Validate after tampering
  const deptValidation = departmentChain.isChainValid();
  report.after.departmentValid = deptValidation.valid;
  report.after.departmentError = deptValidation.error;

  // Check cascading effects on classes
  for (const [classId, classChain] of departmentChain.classChains) {
    const classValidation = classChain.isChainValid();
    const classEffect = {
      classId: classId,
      className: classChain.className,
      classChainValid: classValidation.valid,
      affectedStudents: []
    };

    // Check students
    for (const [studentId, studentChain] of classChain.studentChains) {
      const studentValidation = studentChain.validateFullHierarchy();
      if (!studentValidation.overallValid) {
        classEffect.affectedStudents.push({
          studentId: studentId,
          studentName: studentChain.studentName,
          valid: studentValidation.overallValid
        });
      }
    }

    report.cascadingEffects.push(classEffect);
  }

  return report;
}

/**
 * Quick validation check (returns boolean)
 */
function isSystemValid(departmentChains, difficulty = 4) {
  try {
    const report = validateEntireSystem(departmentChains, difficulty);
    return report.valid;
  } catch (error) {
    console.error('Validation error:', error);
    return false;
  }
}

module.exports = {
  validateBlock,
  validateChainLinkage,
  validateBlockchain,
  validateDepartmentChain,
  validateClassChain,
  validateStudentChain,
  validateEntireSystem,
  simulateTampering,
  isSystemValid
};