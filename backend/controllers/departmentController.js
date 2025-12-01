const Department = require('../models/Department');
const Class = require('../models/Class');
const Student = require('../models/Student');
const DepartmentChain = require('../blockchain/DepartmentChain');
const { validateDepartmentChain } = require('../blockchain/validation');

// In-memory storage for blockchain instances
const departmentChains = new Map();

/**
 * Initialize or retrieve a department chain
 */
const getDepartmentChain = (departmentId, departmentName) => {
  if (!departmentChains.has(departmentId)) {
    const chain = new DepartmentChain(departmentId, departmentName);
    departmentChains.set(departmentId, chain);
  }
  return departmentChains.get(departmentId);
};

/**
 * @route   POST /api/departments
 * @desc    Create a new department
 * @access  Admin
 */
const createDepartment = async (req, res) => {
  try {
    const { departmentId, departmentName, description } = req.body;

    // Validate input
    if (!departmentId || !departmentName) {
      return res.status(400).json({
        success: false,
        message: 'Department ID and name are required'
      });
    }

    // Check if department already exists
    const existingDept = await Department.findOne({ departmentId: departmentId.toUpperCase() });
    if (existingDept) {
      return res.status(400).json({
        success: false,
        message: 'Department with this ID already exists'
      });
    }

    // Create blockchain for department
    const deptChain = getDepartmentChain(departmentId.toUpperCase(), departmentName);

    // Save to database
    const department = new Department({
      departmentId: departmentId.toUpperCase(),
      departmentName,
      description: description || '',
      chainData: {
        genesisHash: deptChain.chain[0].hash,
        latestHash: deptChain.getLatestHash(),
        totalBlocks: deptChain.chain.length,
        difficulty: deptChain.difficulty
      },
      createdBy: req.body.createdBy || 'admin'
    });

    await department.save();

    res.status(201).json({
      success: true,
      message: 'Department created successfully',
      data: {
        department: department,
        blockchain: {
          genesisBlock: deptChain.chain[0].toJSON(),
          totalBlocks: deptChain.chain.length,
          latestHash: deptChain.getLatestHash()
        }
      }
    });
  } catch (error) {
    console.error('Error creating department:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create department',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/departments
 * @desc    Get all departments
 * @access  Public
 */
const getAllDepartments = async (req, res) => {
  try {
    const { status } = req.query;
    
    let query = {};
    if (status) {
      query.status = status;
    }

    const departments = await Department.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: departments.length,
      data: departments
    });
  } catch (error) {
    console.error('Error fetching departments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch departments',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/departments/:id
 * @desc    Get department by ID
 * @access  Public
 */
const getDepartmentById = async (req, res) => {
  try {
    const { id } = req.params;

    const department = await Department.findOne({ departmentId: id.toUpperCase() });

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }

    // Get blockchain data
    const deptChain = departmentChains.get(id.toUpperCase());
    let blockchainData = null;

    if (deptChain) {
      blockchainData = {
        summary: deptChain.getSummary(),
        totalClasses: deptChain.classChains.size,
        isValid: deptChain.isChainValid()
      };
    }

    res.status(200).json({
      success: true,
      data: {
        department,
        blockchain: blockchainData
      }
    });
  } catch (error) {
    console.error('Error fetching department:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch department',
      error: error.message
    });
  }
};

/**
 * @route   PUT /api/departments/:id
 * @desc    Update department (adds new block, doesn't modify existing)
 * @access  Admin
 */
const updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const { departmentName, description, updatedBy } = req.body;

    const department = await Department.findOne({ departmentId: id.toUpperCase() });

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }

    // Get or create blockchain
    const deptChain = getDepartmentChain(id.toUpperCase(), department.departmentName);

    // Add update block to blockchain
    const updates = {};
    if (departmentName) updates.departmentName = departmentName;
    if (description !== undefined) updates.description = description;

    const updateBlock = deptChain.addDepartmentUpdate({
      updateType: 'metadata_update',
      updates: updates,
      updatedBy: updatedBy || 'admin'
    });

    // Update database
    if (departmentName) department.departmentName = departmentName;
    if (description !== undefined) department.description = description;
    department.updatedBy = updatedBy || 'admin';
    
    department.chainData.latestHash = deptChain.getLatestHash();
    department.chainData.totalBlocks = deptChain.chain.length;

    await department.save();

    res.status(200).json({
      success: true,
      message: 'Department updated successfully (new block added)',
      data: {
        department,
        updateBlock: updateBlock.toJSON(),
        blockchain: {
          totalBlocks: deptChain.chain.length,
          latestHash: deptChain.getLatestHash()
        }
      }
    });
  } catch (error) {
    console.error('Error updating department:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update department',
      error: error.message
    });
  }
};

/**
 * @route   DELETE /api/departments/:id
 * @desc    Delete department (soft delete - adds deletion block)
 * @access  Admin
 */
const deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const { deletedBy } = req.body;

    const department = await Department.findOne({ departmentId: id.toUpperCase() });

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }

    // Get blockchain
    const deptChain = getDepartmentChain(id.toUpperCase(), department.departmentName);

    // Add deletion block to blockchain
    const deletionBlock = deptChain.deleteDepartment(deletedBy || 'admin');

    // Update database (soft delete)
    await department.markAsDeleted(deletedBy || 'admin');

    // Update chain data
    department.chainData.latestHash = deptChain.getLatestHash();
    department.chainData.totalBlocks = deptChain.chain.length;
    await department.save();

    res.status(200).json({
      success: true,
      message: 'Department deleted successfully (deletion block added)',
      data: {
        department,
        deletionBlock: deletionBlock.toJSON(),
        blockchain: {
          totalBlocks: deptChain.chain.length,
          latestHash: deptChain.getLatestHash()
        }
      }
    });
  } catch (error) {
    console.error('Error deleting department:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete department',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/departments/search/:term
 * @desc    Search departments by name
 * @access  Public
 */
const searchDepartments = async (req, res) => {
  try {
    const { term } = req.params;

    const departments = await Department.searchByName(term);

    res.status(200).json({
      success: true,
      count: departments.length,
      data: departments
    });
  } catch (error) {
    console.error('Error searching departments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search departments',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/departments/:id/blockchain
 * @desc    Get complete blockchain for a department
 * @access  Public
 */
const getDepartmentBlockchain = async (req, res) => {
  try {
    const { id } = req.params;

    const department = await Department.findOne({ departmentId: id.toUpperCase() });

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }

    const deptChain = departmentChains.get(id.toUpperCase());

    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Blockchain not found for this department'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        departmentId: id.toUpperCase(),
        departmentName: department.departmentName,
        blockchain: deptChain.toJSON(),
        validation: deptChain.isChainValid()
      }
    });
  } catch (error) {
    console.error('Error fetching department blockchain:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch blockchain',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/departments/:id/validate
 * @desc    Validate department blockchain and all child chains
 * @access  Public
 */
const validateDepartment = async (req, res) => {
  try {
    const { id } = req.params;

    const deptChain = departmentChains.get(id.toUpperCase());

    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Blockchain not found for this department'
      });
    }

    const validation = deptChain.validateFullHierarchy();

    res.status(200).json({
      success: true,
      data: validation
    });
  } catch (error) {
    console.error('Error validating department:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to validate department',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/departments/:id/history
 * @desc    Get complete history of department changes
 * @access  Public
 */
const getDepartmentHistory = async (req, res) => {
  try {
    const { id } = req.params;

    const deptChain = departmentChains.get(id.toUpperCase());

    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Blockchain not found for this department'
      });
    }

    const history = deptChain.getDepartmentHistory();

    res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    console.error('Error fetching department history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch department history',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/departments/:id/stats
 * @desc    Get department statistics
 * @access  Public
 */
const getDepartmentStats = async (req, res) => {
  try {
    const { id } = req.params;

    const department = await Department.findOne({ departmentId: id.toUpperCase() });

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }

    // Get class count
    const totalClasses = await Class.countDocuments({
      departmentId: id.toUpperCase(),
      status: 'active'
    });

    // Get student count
    const totalStudents = await Student.countDocuments({
      departmentId: id.toUpperCase(),
      status: 'active'
    });

    const deptChain = departmentChains.get(id.toUpperCase());

    res.status(200).json({
      success: true,
      data: {
        departmentId: department.departmentId,
        departmentName: department.departmentName,
        status: department.status,
        totalClasses: totalClasses,
        totalStudents: totalStudents,
        totalAttendance: department.stats.totalAttendance,
        blockchain: deptChain ? {
          totalBlocks: deptChain.chain.length,
          latestHash: deptChain.getLatestHash(),
          isValid: deptChain.isChainValid().valid
        } : null
      }
    });
  } catch (error) {
    console.error('Error fetching department stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch department statistics',
      error: error.message
    });
  }
};

// Export department chains for use in other controllers
const getDepartmentChains = () => departmentChains;

module.exports = {
  createDepartment,
  getAllDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
  searchDepartments,
  getDepartmentBlockchain,
  validateDepartment,
  getDepartmentHistory,
  getDepartmentStats,
  getDepartmentChain,
  getDepartmentChains
};