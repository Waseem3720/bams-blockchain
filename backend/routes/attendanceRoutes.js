const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/attendanceController');

/**
 * @route   POST /api/attendance/mark
 * @desc    Mark attendance for a student (creates blockchain block)
 * @access  Admin
 */
router.post('/mark', markAttendance);

/**
 * @route   POST /api/attendance/mark-bulk
 * @desc    Mark attendance for multiple students
 * @access  Admin
 */
router.post('/mark-bulk', markBulkAttendance);

/**
 * @route   GET /api/attendance/today
 * @desc    Get today's attendance
 * @access  Public
 */
router.get('/today', getTodayAttendance);

/**
 * @route   GET /api/attendance/recent
 * @desc    Get recent attendance records
 * @access  Public
 */
router.get('/recent', getRecentAttendance);

/**
 * @route   GET /api/attendance/search
 * @desc    Search attendance records
 * @access  Public
 */
router.get('/search', searchAttendance);

/**
 * @route   GET /api/attendance/range
 * @desc    Get attendance for a date range
 * @access  Public
 */
router.get('/range', getAttendanceByDateRange);

/**
 * @route   GET /api/attendance/student/:studentId
 * @desc    Get attendance history for a student
 * @access  Public
 */
router.get('/student/:studentId', getStudentAttendance);

/**
 * @route   GET /api/attendance/class/:classId
 * @desc    Get attendance for a class
 * @access  Public
 */
router.get('/class/:classId', getClassAttendance);

/**
 * @route   GET /api/attendance/department/:departmentId
 * @desc    Get attendance for a department
 * @access  Public
 */
router.get('/department/:departmentId', getDepartmentAttendance);

/**
 * @route   GET /api/attendance/date/:date
 * @desc    Get attendance for a specific date
 * @access  Public
 */
router.get('/date/:date', getAttendanceByDate);

/**
 * @route   GET /api/attendance/stats/class/:classId
 * @desc    Get attendance statistics for a class
 * @access  Public
 */
router.get('/stats/class/:classId', getClassAttendanceStats);

/**
 * @route   GET /api/attendance/stats/department/:departmentId
 * @desc    Get attendance statistics for a department
 * @access  Public
 */
router.get('/stats/department/:departmentId', getDepartmentAttendanceStats);

/**
 * @route   GET /api/attendance/verify/:attendanceId
 * @desc    Verify attendance record against blockchain
 * @access  Public
 */
router.get('/verify/:attendanceId', verifyAttendanceRecord);

module.exports = router;