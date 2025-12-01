const Student = require('../models/Student');
const Class = require('../models/Class');
const Department = require('../models/Department');
const StudentChain = require('../blockchain/StudentChain');
const { getDepartmentChains } = require('./departmentController');
const { validateStudentChain } = require('../blockchain/validation');

/**
 * @route   POST /api/students
 * @desc    Create a new student
 * @access  Admin
 */
const createStudent = async (req, res) => {
  try {
    const {
      studentId,
      studentName,
      rollNumber,
      classId,
      departmentId,
      email,
      phone,
      dateOfBirth,
      address,
      guardianName,
      guardianPhone
    } = req.body;

    // Validate input
    if (!studentId || !studentName || !rollNumber || !classId || !departmentId) {
      return res.status(400).json({
        success: false,
        message: 'Student ID, name, roll number, class ID, and department ID are required'
      });
    }

    // Check if student already exists
    const existingStudent = await Student.findOne({
      $or: [
        { studentId: studentId.toUpperCase() },
        { rollNumber: rollNumber.toUpperCase() }
      ]
    });

    if (existingStudent) {
      return res.status(400).json({
        success: false,
        message: 'Student with this ID or roll number already exists'
      });
    }

    // Check if class exists
    const classDoc = await Class.findOne({ classId: classId.toUpperCase() });
    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    if (classDoc.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Cannot add student to a deleted class'
      });
    }

    // Check if department exists
    const department = await Department.findOne({ departmentId: departmentId.toUpperCase() });
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }

    // Get parent class blockchain
    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(departmentId.toUpperCase());

    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Department blockchain not found'
      });
    }

    const classChain = deptChain.getClassChain(classId.toUpperCase());

    if (!classChain) {
      return res.status(404).json({
        success: false,
        message: 'Class blockchain not found'
      });
    }

    // Create student blockchain (genesis block links to class chain)
    const studentChain = new StudentChain(
      studentId.toUpperCase(),
      studentName,
      rollNumber.toUpperCase(),
      departmentId.toUpperCase(),
      classId.toUpperCase(),
      classChain
    );

    // Save to database
    const newStudent = new Student({
      studentId: studentId.toUpperCase(),
      studentName,
      rollNumber: rollNumber.toUpperCase(),
      email: email || '',
      phone: phone || '',
      departmentId: departmentId.toUpperCase(),
      departmentName: department.departmentName,
      classId: classId.toUpperCase(),
      className: classDoc.className,
      dateOfBirth: dateOfBirth || null,
      address: address || '',
      guardianName: guardianName || '',
      guardianPhone: guardianPhone || '',
      chainData: {
        genesisHash: studentChain.chain[0].hash,
        latestHash: studentChain.getLatestHash(),
        parentChainHash: studentChain.getParentChainHash(),
        totalBlocks: studentChain.chain.length,
        difficulty: studentChain.difficulty
      },
      createdBy: req.body.createdBy || 'admin'
    });

    await newStudent.save();

    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      data: {
        student: newStudent,
        blockchain: {
          genesisBlock: studentChain.chain[0].toJSON(),
          totalBlocks: studentChain.chain.length,
          latestHash: studentChain.getLatestHash(),
          parentChainHash: studentChain.getParentChainHash()
        }
      }
    });
  } catch (error) {
    console.error('Error creating student:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create student',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/students
 * @desc    Get all students
 * @access  Public
 */
const getAllStudents = async (req, res) => {
  try {
    const { status, classId, departmentId } = req.query;
    
    let query = {};
    if (status) query.status = status;
    if (classId) query.classId = classId.toUpperCase();
    if (departmentId) query.departmentId = departmentId.toUpperCase();

    const students = await Student.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: students.length,
      data: students
    });
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch students',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/students/:id
 * @desc    Get student by ID
 * @access  Public
 */
const getStudentById = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await Student.findOne({ studentId: id.toUpperCase() });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Get blockchain data
    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(student.departmentId);
    
    let blockchainData = null;
    if (deptChain) {
      const classChain = deptChain.getClassChain(student.classId);
      if (classChain) {
        const studentChain = classChain.getStudentChain(id.toUpperCase());
        if (studentChain) {
          blockchainData = {
            summary: studentChain.getSummary(),
            attendanceHistory: studentChain.getAttendanceHistory(),
            isValid: studentChain.isChainValid()
          };
        }
      }
    }

    res.status(200).json({
      success: true,
      data: {
        student,
        blockchain: blockchainData
      }
    });
  } catch (error) {
    console.error('Error fetching student:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch student',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/students/class/:classId
 * @desc    Get all students by class
 * @access  Public
 */
const getStudentsByClass = async (req, res) => {
  try {
    const { classId } = req.params;
    const { status } = req.query;

    const students = await Student.findByClass(
      classId.toUpperCase(),
      status !== 'all'
    );

    res.status(200).json({
      success: true,
      count: students.length,
      data: students
    });
  } catch (error) {
    console.error('Error fetching students by class:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch students',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/students/department/:departmentId
 * @desc    Get all students by department
 * @access  Public
 */
const getStudentsByDepartment = async (req, res) => {
  try {
    const { departmentId } = req.params;
    const { status } = req.query;

    const students = await Student.findByDepartment(
      departmentId.toUpperCase(),
      status !== 'all'
    );

    res.status(200).json({
      success: true,
      count: students.length,
      data: students
    });
  } catch (error) {
    console.error('Error fetching students by department:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch students',
      error: error.message
    });
  }
};

/**
 * @route   PUT /api/students/:id
 * @desc    Update student (adds new block, doesn't modify existing)
 * @access  Admin
 */
const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      studentName,
      rollNumber,
      email,
      phone,
      address,
      guardianName,
      guardianPhone,
      updatedBy
    } = req.body;

    const student = await Student.findOne({ studentId: id.toUpperCase() });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Get blockchain
    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(student.departmentId);
    
    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Department blockchain not found'
      });
    }

    const classChain = deptChain.getClassChain(student.classId);

    if (!classChain) {
      return res.status(404).json({
        success: false,
        message: 'Class blockchain not found'
      });
    }

    const studentChain = classChain.getStudentChain(id.toUpperCase());

    if (!studentChain) {
      return res.status(404).json({
        success: false,
        message: 'Student blockchain not found'
      });
    }

    // Add update block to blockchain
    const updates = {};
    if (studentName) updates.studentName = studentName;
    if (rollNumber) updates.rollNumber = rollNumber;
    if (email !== undefined) updates.email = email;
    if (phone !== undefined) updates.phone = phone;
    if (address !== undefined) updates.address = address;
    if (guardianName !== undefined) updates.guardianName = guardianName;
    if (guardianPhone !== undefined) updates.guardianPhone = guardianPhone;

    const updateBlock = studentChain.addStudentUpdate({
      updateType: 'metadata_update',
      updates: updates,
      updatedBy: updatedBy || 'admin'
    });

    // Update database
    if (studentName) student.studentName = studentName;
    if (rollNumber) student.rollNumber = rollNumber.toUpperCase();
    if (email !== undefined) student.email = email;
    if (phone !== undefined) student.phone = phone;
    if (address !== undefined) student.address = address;
    if (guardianName !== undefined) student.guardianName = guardianName;
    if (guardianPhone !== undefined) student.guardianPhone = guardianPhone;
    student.updatedBy = updatedBy || 'admin';
    
    student.chainData.latestHash = studentChain.getLatestHash();
    student.chainData.totalBlocks = studentChain.chain.length;

    await student.save();

    res.status(200).json({
      success: true,
      message: 'Student updated successfully (new block added)',
      data: {
        student,
        updateBlock: updateBlock.toJSON(),
        blockchain: {
          totalBlocks: studentChain.chain.length,
          latestHash: studentChain.getLatestHash()
        }
      }
    });
  } catch (error) {
    console.error('Error updating student:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update student',
      error: error.message
    });
  }
};

/**
 * @route   DELETE /api/students/:id
 * @desc    Delete student (soft delete - adds deletion block)
 * @access  Admin
 */
const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const { deletedBy } = req.body;

    const student = await Student.findOne({ studentId: id.toUpperCase() });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Get blockchain
    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(student.departmentId);
    
    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Department blockchain not found'
      });
    }

    const classChain = deptChain.getClassChain(student.classId);

    if (!classChain) {
      return res.status(404).json({
        success: false,
        message: 'Class blockchain not found'
      });
    }

    const studentChain = classChain.getStudentChain(id.toUpperCase());

    if (!studentChain) {
      return res.status(404).json({
        success: false,
        message: 'Student blockchain not found'
      });
    }

    // Add deletion block to blockchain
    const deletionBlock = studentChain.deleteStudent(deletedBy || 'admin');

    // Update database (soft delete)
    await student.markAsDeleted(deletedBy || 'admin');

    // Update chain data
    student.chainData.latestHash = studentChain.getLatestHash();
    student.chainData.totalBlocks = studentChain.chain.length;
    await student.save();

    res.status(200).json({
      success: true,
      message: 'Student deleted successfully (deletion block added)',
      data: {
        student,
        deletionBlock: deletionBlock.toJSON(),
        blockchain: {
          totalBlocks: studentChain.chain.length,
          latestHash: studentChain.getLatestHash()
        }
      }
    });
  } catch (error) {
    console.error('Error deleting student:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete student',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/students/search/name/:term
 * @desc    Search students by name
 * @access  Public
 */
const searchStudentsByName = async (req, res) => {
  try {
    const { term } = req.params;
    const { classId } = req.query;

    const students = await Student.searchByName(
      term,
      classId ? classId.toUpperCase() : null
    );

    res.status(200).json({
      success: true,
      count: students.length,
      data: students
    });
  } catch (error) {
    console.error('Error searching students:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search students',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/students/search/roll/:term
 * @desc    Search students by roll number
 * @access  Public
 */
const searchStudentsByRoll = async (req, res) => {
  try {
    const { term } = req.params;
    const { classId } = req.query;

    const students = await Student.searchByRollNumber(
      term,
      classId ? classId.toUpperCase() : null
    );

    res.status(200).json({
      success: true,
      count: students.length,
      data: students
    });
  } catch (error) {
    console.error('Error searching students:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search students',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/students/:id/blockchain
 * @desc    Get complete blockchain for a student
 * @access  Public
 */
const getStudentBlockchain = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await Student.findOne({ studentId: id.toUpperCase() });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(student.departmentId);
    
    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Department blockchain not found'
      });
    }

    const classChain = deptChain.getClassChain(student.classId);

    if (!classChain) {
      return res.status(404).json({
        success: false,
        message: 'Class blockchain not found'
      });
    }

    const studentChain = classChain.getStudentChain(id.toUpperCase());

    if (!studentChain) {
      return res.status(404).json({
        success: false,
        message: 'Student blockchain not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        studentId: id.toUpperCase(),
        studentName: student.studentName,
        rollNumber: student.rollNumber,
        blockchain: studentChain.toJSON(),
        validation: studentChain.isChainValid()
      }
    });
  } catch (error) {
    console.error('Error fetching student blockchain:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch blockchain',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/students/:id/validate
 * @desc    Validate student blockchain and parent chains
 * @access  Public
 */
const validateStudent = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await Student.findOne({ studentId: id.toUpperCase() });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(student.departmentId);
    
    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Department blockchain not found'
      });
    }

    const classChain = deptChain.getClassChain(student.classId);

    if (!classChain) {
      return res.status(404).json({
        success: false,
        message: 'Class blockchain not found'
      });
    }

    const studentChain = classChain.getStudentChain(id.toUpperCase());

    if (!studentChain) {
      return res.status(404).json({
        success: false,
        message: 'Student blockchain not found'
      });
    }

    const validation = studentChain.validateFullHierarchy();

    res.status(200).json({
      success: true,
      data: validation
    });
  } catch (error) {
    console.error('Error validating student:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to validate student',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/students/:id/history
 * @desc    Get complete history of student changes
 * @access  Public
 */
const getStudentHistory = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await Student.findOne({ studentId: id.toUpperCase() });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(student.departmentId);
    
    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Department blockchain not found'
      });
    }

    const classChain = deptChain.getClassChain(student.classId);

    if (!classChain) {
      return res.status(404).json({
        success: false,
        message: 'Class blockchain not found'
      });
    }

    const studentChain = classChain.getStudentChain(id.toUpperCase());

    if (!studentChain) {
      return res.status(404).json({
        success: false,
        message: 'Student blockchain not found'
      });
    }

    const history = studentChain.getStudentHistory();

    res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    console.error('Error fetching student history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch student history',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/students/:id/attendance
 * @desc    Get student attendance history from blockchain
 * @access  Public
 */
const getStudentAttendance = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await Student.findOne({ studentId: id.toUpperCase() });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(student.departmentId);
    
    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Department blockchain not found'
      });
    }

    const classChain = deptChain.getClassChain(student.classId);

    if (!classChain) {
      return res.status(404).json({
        success: false,
        message: 'Class blockchain not found'
      });
    }

    const studentChain = classChain.getStudentChain(id.toUpperCase());

    if (!studentChain) {
      return res.status(404).json({
        success: false,
        message: 'Student blockchain not found'
      });
    }

    const attendanceHistory = studentChain.getAttendanceHistory();
    const attendanceCount = studentChain.getAttendanceCount();

    res.status(200).json({
      success: true,
      data: {
        studentId: student.studentId,
        studentName: student.studentName,
        rollNumber: student.rollNumber,
        statistics: attendanceCount,
        percentage: studentChain.getAttendancePercentage(),
        history: attendanceHistory
      }
    });
  } catch (error) {
    console.error('Error fetching student attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch attendance',
      error: error.message
    });
  }
};

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  getStudentsByClass,
  getStudentsByDepartment,
  updateStudent,
  deleteStudent,
  searchStudentsByName,
  searchStudentsByRoll,
  getStudentBlockchain,
  validateStudent,
  getStudentHistory,
  getStudentAttendance
};