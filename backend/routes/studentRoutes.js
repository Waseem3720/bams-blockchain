const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/studentController');

/**
 * @route   POST /api/students
 * @desc    Create a new student
 * @access  Admin
 */
router.post('/', createStudent);

/**
 * @route   GET /api/students
 * @desc    Get all students
 * @access  Public
 */
router.get('/', getAllStudents);

/**
 * @route   GET /api/students/search/name/:term
 * @desc    Search students by name
 * @access  Public
 */
router.get('/search/name/:term', searchStudentsByName);

/**
 * @route   GET /api/students/search/roll/:term
 * @desc    Search students by roll number
 * @access  Public
 */
router.get('/search/roll/:term', searchStudentsByRoll);

/**
 * @route   GET /api/students/class/:classId
 * @desc    Get all students by class
 * @access  Public
 */
router.get('/class/:classId', getStudentsByClass);

/**
 * @route   GET /api/students/department/:departmentId
 * @desc    Get all students by department
 * @access  Public
 */
router.get('/department/:departmentId', getStudentsByDepartment);

/**
 * @route   GET /api/students/:id
 * @desc    Get student by ID
 * @access  Public
 */
router.get('/:id', getStudentById);

/**
 * @route   GET /api/students/:id/blockchain
 * @desc    Get complete blockchain for a student
 * @access  Public
 */
router.get('/:id/blockchain', getStudentBlockchain);

/**
 * @route   GET /api/students/:id/validate
 * @desc    Validate student blockchain and parent chains
 * @access  Public
 */
router.get('/:id/validate', validateStudent);

/**
 * @route   GET /api/students/:id/history
 * @desc    Get complete history of student changes
 * @access  Public
 */
router.get('/:id/history', getStudentHistory);

/**
 * @route   GET /api/students/:id/attendance
 * @desc    Get student attendance history from blockchain
 * @access  Public
 */
router.get('/:id/attendance', getStudentAttendance);

/**
 * @route   PUT /api/students/:id
 * @desc    Update student (adds new block)
 * @access  Admin
 */
router.put('/:id', updateStudent);

/**
 * @route   DELETE /api/students/:id
 * @desc    Delete student (soft delete - adds deletion block)
 * @access  Admin
 */
router.delete('/:id', deleteStudent);

module.exports = router;