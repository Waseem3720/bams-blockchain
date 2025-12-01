const express = require('express');
const router = express.Router();
const {
  createClass,
  getAllClasses,
  getClassById,
  getClassesByDepartment,
  updateClass,
  deleteClass,
  searchClasses,
  getClassBlockchain,
  validateClass,
  getClassHistory,
  getClassStats
} = require('../controllers/classController');

/**
 * @route   POST /api/classes
 * @desc    Create a new class
 * @access  Admin
 */
router.post('/', createClass);

/**
 * @route   GET /api/classes
 * @desc    Get all classes
 * @access  Public
 */
router.get('/', getAllClasses);

/**
 * @route   GET /api/classes/search/:term
 * @desc    Search classes by name
 * @access  Public
 */
router.get('/search/:term', searchClasses);

/**
 * @route   GET /api/classes/department/:departmentId
 * @desc    Get all classes by department
 * @access  Public
 */
router.get('/department/:departmentId', getClassesByDepartment);

/**
 * @route   GET /api/classes/:id
 * @desc    Get class by ID
 * @access  Public
 */
router.get('/:id', getClassById);

/**
 * @route   GET /api/classes/:id/blockchain
 * @desc    Get complete blockchain for a class
 * @access  Public
 */
router.get('/:id/blockchain', getClassBlockchain);

/**
 * @route   GET /api/classes/:id/validate
 * @desc    Validate class blockchain and all child chains
 * @access  Public
 */
router.get('/:id/validate', validateClass);

/**
 * @route   GET /api/classes/:id/history
 * @desc    Get complete history of class changes
 * @access  Public
 */
router.get('/:id/history', getClassHistory);

/**
 * @route   GET /api/classes/:id/stats
 * @desc    Get class statistics
 * @access  Public
 */
router.get('/:id/stats', getClassStats);

/**
 * @route   PUT /api/classes/:id
 * @desc    Update class (adds new block)
 * @access  Admin
 */
router.put('/:id', updateClass);

/**
 * @route   DELETE /api/classes/:id
 * @desc    Delete class (soft delete - adds deletion block)
 * @access  Admin
 */
router.delete('/:id', deleteClass);

module.exports = router;