const express = require('express');
const router = express.Router();
const {
  createDepartment,
  getAllDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
  searchDepartments,
  getDepartmentBlockchain,
  validateDepartment,
  getDepartmentHistory,
  getDepartmentStats
} = require('../controllers/departmentController');

/**
 * @route   POST /api/departments
 * @desc    Create a new department
 * @access  Admin
 */
router.post('/', createDepartment);

/**
 * @route   GET /api/departments
 * @desc    Get all departments
 * @access  Public
 */
router.get('/', getAllDepartments);

/**
 * @route   GET /api/departments/search/:term
 * @desc    Search departments by name
 * @access  Public
 */
router.get('/search/:term', searchDepartments);

/**
 * @route   GET /api/departments/:id
 * @desc    Get department by ID
 * @access  Public
 */
router.get('/:id', getDepartmentById);

/**
 * @route   GET /api/departments/:id/blockchain
 * @desc    Get complete blockchain for a department
 * @access  Public
 */
router.get('/:id/blockchain', getDepartmentBlockchain);

/**
 * @route   GET /api/departments/:id/validate
 * @desc    Validate department blockchain and all child chains
 * @access  Public
 */
router.get('/:id/validate', validateDepartment);

/**
 * @route   GET /api/departments/:id/history
 * @desc    Get complete history of department changes
 * @access  Public
 */
router.get('/:id/history', getDepartmentHistory);

/**
 * @route   GET /api/departments/:id/stats
 * @desc    Get department statistics
 * @access  Public
 */
router.get('/:id/stats', getDepartmentStats);

/**
 * @route   PUT /api/departments/:id
 * @desc    Update department (adds new block)
 * @access  Admin
 */
router.put('/:id', updateDepartment);

/**
 * @route   DELETE /api/departments/:id
 * @desc    Delete department (soft delete - adds deletion block)
 * @access  Admin
 */
router.delete('/:id', deleteDepartment);

module.exports = router;