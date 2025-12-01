const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Department = require('../models/Department');
const { getDepartmentChains } = require('./departmentController');
const { v4: uuidv4 } = require('uuid');

/**
 * @route   POST /api/attendance/mark
 * @desc    Mark attendance for a student (creates blockchain block)
 * @access  Admin
 */
const markAttendance = async (req, res) => {
  try {
    const { studentId, status, remarks, markedBy } = req.body;

    // Validate input
    if (!studentId || !status) {
      return res.status(400).json({
        success: false,
        message: 'Student ID and status are required'
      });
    }

    // Validate status
    const validStatuses = ['Present', 'Absent', 'Leave'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    // Check if student exists
    const student = await Student.findOne({ studentId: studentId.toUpperCase() });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    if (student.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Cannot mark attendance for inactive student'
      });
    }

    // Get student blockchain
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

    const studentChain = classChain.getStudentChain(studentId.toUpperCase());

    if (!studentChain) {
      return res.status(404).json({
        success: false,
        message: 'Student blockchain not found'
      });
    }

    // Mark attendance (creates block in student blockchain)
    const attendanceBlock = studentChain.markAttendance(
      status,
      markedBy || 'admin',
      remarks || ''
    );

    // Update student chain data in database
    student.chainData.latestHash = studentChain.getLatestHash();
    student.chainData.totalBlocks = studentChain.chain.length;
    await student.save();

    // Save attendance record to database for quick queries
    const attendanceRecord = new Attendance({
      attendanceId: uuidv4(),
      studentId: student.studentId,
      studentName: student.studentName,
      rollNumber: student.rollNumber,
      classId: student.classId,
      className: student.className,
      departmentId: student.departmentId,
      departmentName: student.departmentName,
      status: status,
      date: new Date(),
      dateString: new Date().toLocaleDateString(),
      timeString: new Date().toLocaleTimeString(),
      remarks: remarks || '',
      markedBy: markedBy || 'admin',
      blockchainData: {
        blockIndex: attendanceBlock.index,
        blockHash: attendanceBlock.hash,
        previousHash: attendanceBlock.previousHash,
        nonce: attendanceBlock.nonce,
        timestamp: attendanceBlock.timestamp
      }
    });

    await attendanceRecord.save();

    res.status(201).json({
      success: true,
      message: 'Attendance marked successfully',
      data: {
        attendance: attendanceRecord,
        blockchainBlock: attendanceBlock.toJSON(),
        studentStats: {
          totalAttendance: studentChain.getAttendanceCount(),
          percentage: studentChain.getAttendancePercentage()
        }
      }
    });
  } catch (error) {
    console.error('Error marking attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark attendance',
      error: error.message
    });
  }
};

/**
 * @route   POST /api/attendance/mark-bulk
 * @desc    Mark attendance for multiple students
 * @access  Admin
 */
const markBulkAttendance = async (req, res) => {
  try {
    const { attendanceRecords, markedBy } = req.body;

    // Validate input
    if (!attendanceRecords || !Array.isArray(attendanceRecords) || attendanceRecords.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Attendance records array is required'
      });
    }

    const results = {
      successful: [],
      failed: []
    };

    // Process each attendance record
    for (const record of attendanceRecords) {
      try {
        const { studentId, status, remarks } = record;

        // Find student
        const student = await Student.findOne({ studentId: studentId.toUpperCase() });
        if (!student || student.status !== 'active') {
          results.failed.push({
            studentId,
            reason: 'Student not found or inactive'
          });
          continue;
        }

        // Get blockchain
        const departmentChains = getDepartmentChains();
        const deptChain = departmentChains.get(student.departmentId);
        const classChain = deptChain?.getClassChain(student.classId);
        const studentChain = classChain?.getStudentChain(studentId.toUpperCase());

        if (!studentChain) {
          results.failed.push({
            studentId,
            reason: 'Blockchain not found'
          });
          continue;
        }

        // Mark attendance
        const attendanceBlock = studentChain.markAttendance(
          status,
          markedBy || 'admin',
          remarks || ''
        );

        // Update student
        student.chainData.latestHash = studentChain.getLatestHash();
        student.chainData.totalBlocks = studentChain.chain.length;
        await student.save();

        // Save to database
        const attendanceRecord = new Attendance({
          attendanceId: uuidv4(),
          studentId: student.studentId,
          studentName: student.studentName,
          rollNumber: student.rollNumber,
          classId: student.classId,
          className: student.className,
          departmentId: student.departmentId,
          departmentName: student.departmentName,
          status: status,
          date: new Date(),
          dateString: new Date().toLocaleDateString(),
          timeString: new Date().toLocaleTimeString(),
          remarks: remarks || '',
          markedBy: markedBy || 'admin',
          blockchainData: {
            blockIndex: attendanceBlock.index,
            blockHash: attendanceBlock.hash,
            previousHash: attendanceBlock.previousHash,
            nonce: attendanceBlock.nonce,
            timestamp: attendanceBlock.timestamp
          }
        });

        await attendanceRecord.save();

        results.successful.push({
          studentId: student.studentId,
          studentName: student.studentName,
          status: status,
          blockHash: attendanceBlock.hash
        });

      } catch (error) {
        results.failed.push({
          studentId: record.studentId,
          reason: error.message
        });
      }
    }

    res.status(200).json({
      success: true,
      message: 'Bulk attendance marking completed',
      data: {
        total: attendanceRecords.length,
        successful: results.successful.length,
        failed: results.failed.length,
        results: results
      }
    });
  } catch (error) {
    console.error('Error marking bulk attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark bulk attendance',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/attendance/student/:studentId
 * @desc    Get attendance history for a student
 * @access  Public
 */
const getStudentAttendance = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { limit } = req.query;

    const attendance = await Attendance.getByStudent(
      studentId.toUpperCase(),
      limit ? parseInt(limit) : 50
    );

    const stats = await Attendance.getStudentStats(studentId.toUpperCase());

    res.status(200).json({
      success: true,
      count: attendance.length,
      data: {
        attendance,
        statistics: stats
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

/**
 * @route   GET /api/attendance/class/:classId
 * @desc    Get attendance for a class
 * @access  Public
 */
const getClassAttendance = async (req, res) => {
  try {
    const { classId } = req.params;
    const { date } = req.query;

    const attendance = await Attendance.getByClass(
      classId.toUpperCase(),
      date || null
    );

    const stats = await Attendance.getClassStats(
      classId.toUpperCase(),
      date || null
    );

    res.status(200).json({
      success: true,
      count: attendance.length,
      data: {
        attendance,
        statistics: stats
      }
    });
  } catch (error) {
    console.error('Error fetching class attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch attendance',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/attendance/department/:departmentId
 * @desc    Get attendance for a department
 * @access  Public
 */
const getDepartmentAttendance = async (req, res) => {
  try {
    const { departmentId } = req.params;
    const { date } = req.query;

    const attendance = await Attendance.getByDepartment(
      departmentId.toUpperCase(),
      date || null
    );

    const stats = await Attendance.getDepartmentStats(
      departmentId.toUpperCase(),
      date || null
    );

    res.status(200).json({
      success: true,
      count: attendance.length,
      data: {
        attendance,
        statistics: stats
      }
    });
  } catch (error) {
    console.error('Error fetching department attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch attendance',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/attendance/today
 * @desc    Get today's attendance
 * @access  Public
 */
const getTodayAttendance = async (req, res) => {
  try {
    const { classId, departmentId } = req.query;

    let attendance;
    if (classId) {
      attendance = await Attendance.getTodayAttendance(classId.toUpperCase());
    } else if (departmentId) {
      const today = new Date().toLocaleDateString();
      attendance = await Attendance.getByDepartment(departmentId.toUpperCase(), today);
    } else {
      attendance = await Attendance.getTodayAttendance();
    }

    res.status(200).json({
      success: true,
      count: attendance.length,
      date: new Date().toLocaleDateString(),
      data: attendance
    });
  } catch (error) {
    console.error('Error fetching today\'s attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch today\'s attendance',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/attendance/date/:date
 * @desc    Get attendance for a specific date
 * @access  Public
 */
const getAttendanceByDate = async (req, res) => {
  try {
    const { date } = req.params;
    const { classId, departmentId } = req.query;

    let attendance;
    if (classId) {
      attendance = await Attendance.getByClass(classId.toUpperCase(), date);
    } else if (departmentId) {
      attendance = await Attendance.getByDepartment(departmentId.toUpperCase(), date);
    } else {
      attendance = await Attendance.getByDate(date);
    }

    res.status(200).json({
      success: true,
      count: attendance.length,
      date: date,
      data: attendance
    });
  } catch (error) {
    console.error('Error fetching attendance by date:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch attendance',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/attendance/range
 * @desc    Get attendance for a date range
 * @access  Public
 */
const getAttendanceByDateRange = async (req, res) => {
  try {
    const { startDate, endDate, studentId, classId } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required'
      });
    }

    const attendance = await Attendance.getByDateRange(
      startDate,
      endDate,
      studentId ? studentId.toUpperCase() : null
    );

    // Filter by class if specified
    let filteredAttendance = attendance;
    if (classId) {
      filteredAttendance = attendance.filter(
        record => record.classId === classId.toUpperCase()
      );
    }

    res.status(200).json({
      success: true,
      count: filteredAttendance.length,
      dateRange: { startDate, endDate },
      data: filteredAttendance
    });
  } catch (error) {
    console.error('Error fetching attendance by date range:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch attendance',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/attendance/search
 * @desc    Search attendance records
 * @access  Public
 */
const searchAttendance = async (req, res) => {
  try {
    const searchParams = req.query;

    const attendance = await Attendance.searchAttendance(searchParams);

    res.status(200).json({
      success: true,
      count: attendance.length,
      data: attendance
    });
  } catch (error) {
    console.error('Error searching attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search attendance',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/attendance/recent
 * @desc    Get recent attendance records
 * @access  Public
 */
const getRecentAttendance = async (req, res) => {
  try {
    const { limit } = req.query;

    const attendance = await Attendance.getRecentAttendance(
      limit ? parseInt(limit) : 100
    );

    res.status(200).json({
      success: true,
      count: attendance.length,
      data: attendance
    });
  } catch (error) {
    console.error('Error fetching recent attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent attendance',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/attendance/stats/class/:classId
 * @desc    Get attendance statistics for a class
 * @access  Public
 */
const getClassAttendanceStats = async (req, res) => {
  try {
    const { classId } = req.params;
    const { date } = req.query;

    const stats = await Attendance.getClassStats(
      classId.toUpperCase(),
      date || null
    );

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching class attendance stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/attendance/stats/department/:departmentId
 * @desc    Get attendance statistics for a department
 * @access  Public
 */
const getDepartmentAttendanceStats = async (req, res) => {
  try {
    const { departmentId } = req.params;
    const { date } = req.query;

    const stats = await Attendance.getDepartmentStats(
      departmentId.toUpperCase(),
      date || null
    );

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching department attendance stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/attendance/verify/:attendanceId
 * @desc    Verify attendance record against blockchain
 * @access  Public
 */
const verifyAttendanceRecord = async (req, res) => {
  try {
    const { attendanceId } = req.params;

    const attendanceRecord = await Attendance.findOne({ attendanceId });

    if (!attendanceRecord) {
      return res.status(404).json({
        success: false,
        message: 'Attendance record not found'
      });
    }

    // Get blockchain
    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(attendanceRecord.departmentId);

    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Department blockchain not found'
      });
    }

    const classChain = deptChain.getClassChain(attendanceRecord.classId);

    if (!classChain) {
      return res.status(404).json({
        success: false,
        message: 'Class blockchain not found'
      });
    }

    const studentChain = classChain.getStudentChain(attendanceRecord.studentId);

    if (!studentChain) {
      return res.status(404).json({
        success: false,
        message: 'Student blockchain not found'
      });
    }

    // Get the block from blockchain
    const block = studentChain.getBlock(attendanceRecord.blockchainData.blockIndex);

    if (!block) {
      return res.status(404).json({
        success: false,
        verified: false,
        message: 'Block not found in blockchain'
      });
    }

    // Verify hash matches
    const hashMatches = block.hash === attendanceRecord.blockchainData.blockHash;

    // Validate entire chain
    const chainValidation = studentChain.isChainValid();

    res.status(200).json({
      success: true,
      verified: hashMatches && chainValidation.valid,
      data: {
        attendanceRecord: attendanceRecord,
        blockchainBlock: block.toJSON(),
        hashMatches: hashMatches,
        chainValid: chainValidation.valid,
        chainValidation: chainValidation
      }
    });
  } catch (error) {
    console.error('Error verifying attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify attendance',
      error: error.message
    });
  }
};

module.exports = {
  markAttendance,
  markBulkAttendance,
  getStudentAttendance,
  getClassAttendance,
  getDepartmentAttendance,
  getTodayAttendance,
  getAttendanceByDate,
  getAttendanceByDateRange,
  searchAttendance,
  getRecentAttendance,
  getClassAttendanceStats,
  getDepartmentAttendanceStats,
  verifyAttendanceRecord
};