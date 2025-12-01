const Class = require('../models/Class');
const Department = require('../models/Department');
const Student = require('../models/Student');
const ClassChain = require('../blockchain/ClassChain');
const { getDepartmentChain, getDepartmentChains } = require('./departmentController');
const { validateClassChain } = require('../blockchain/validation');

/**
 * @route   POST /api/classes
 * @desc    Create a new class
 * @access  Admin
 */
const createClass = async (req, res) => {
  try {
    const { classId, className, section, departmentId } = req.body;

    // Validate input
    if (!classId || !className || !departmentId) {
      return res.status(400).json({
        success: false,
        message: 'Class ID, name, and department ID are required'
      });
    }

    // Check if class already exists
    const existingClass = await Class.findOne({ classId: classId.toUpperCase() });
    if (existingClass) {
      return res.status(400).json({
        success: false,
        message: 'Class with this ID already exists'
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

    if (department.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Cannot add class to a deleted department'
      });
    }

    // Get parent department blockchain
    const deptChain = getDepartmentChain(departmentId.toUpperCase(), department.departmentName);

    // Create class blockchain (genesis block links to department chain)
    const classChain = new ClassChain(
      classId.toUpperCase(),
      className,
      departmentId.toUpperCase(),
      deptChain
    );

    // Save to database
    const newClass = new Class({
      classId: classId.toUpperCase(),
      className,
      section: section || 'A',
      departmentId: departmentId.toUpperCase(),
      departmentName: department.departmentName,
      chainData: {
        genesisHash: classChain.chain[0].hash,
        latestHash: classChain.getLatestHash(),
        parentChainHash: classChain.getParentChainHash(),
        totalBlocks: classChain.chain.length,
        difficulty: classChain.difficulty
      },
      createdBy: req.body.createdBy || 'admin'
    });

    await newClass.save();

    // Update department statistics
    await department.incrementClassCount();

    res.status(201).json({
      success: true,
      message: 'Class created successfully',
      data: {
        class: newClass,
        blockchain: {
          genesisBlock: classChain.chain[0].toJSON(),
          totalBlocks: classChain.chain.length,
          latestHash: classChain.getLatestHash(),
          parentChainHash: classChain.getParentChainHash()
        }
      }
    });
  } catch (error) {
    console.error('Error creating class:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create class',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/classes
 * @desc    Get all classes
 * @access  Public
 */
const getAllClasses = async (req, res) => {
  try {
    const { status, departmentId } = req.query;
    
    let query = {};
    if (status) query.status = status;
    if (departmentId) query.departmentId = departmentId.toUpperCase();

    const classes = await Class.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: classes.length,
      data: classes
    });
  } catch (error) {
    console.error('Error fetching classes:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch classes',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/classes/:id
 * @desc    Get class by ID
 * @access  Public
 */
const getClassById = async (req, res) => {
  try {
    const { id } = req.params;

    const classDoc = await Class.findOne({ classId: id.toUpperCase() });

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Get blockchain data
    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(classDoc.departmentId);
    
    let blockchainData = null;
    if (deptChain) {
      const classChain = deptChain.getClassChain(id.toUpperCase());
      if (classChain) {
        blockchainData = {
          summary: classChain.getSummary(),
          totalStudents: classChain.studentChains.size,
          isValid: classChain.isChainValid()
        };
      }
    }

    res.status(200).json({
      success: true,
      data: {
        class: classDoc,
        blockchain: blockchainData
      }
    });
  } catch (error) {
    console.error('Error fetching class:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch class',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/classes/department/:departmentId
 * @desc    Get all classes by department
 * @access  Public
 */
const getClassesByDepartment = async (req, res) => {
  try {
    const { departmentId } = req.params;
    const { status } = req.query;

    const classes = await Class.findByDepartment(
      departmentId.toUpperCase(),
      status !== 'all'
    );

    res.status(200).json({
      success: true,
      count: classes.length,
      data: classes
    });
  } catch (error) {
    console.error('Error fetching classes by department:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch classes',
      error: error.message
    });
  }
};

/**
 * @route   PUT /api/classes/:id
 * @desc    Update class (adds new block, doesn't modify existing)
 * @access  Admin
 */
const updateClass = async (req, res) => {
  try {
    const { id } = req.params;
    const { className, section, updatedBy } = req.body;

    const classDoc = await Class.findOne({ classId: id.toUpperCase() });

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Get blockchain
    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(classDoc.departmentId);
    
    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Department blockchain not found'
      });
    }

    const classChain = deptChain.getClassChain(id.toUpperCase());

    if (!classChain) {
      return res.status(404).json({
        success: false,
        message: 'Class blockchain not found'
      });
    }

    // Add update block to blockchain
    const updates = {};
    if (className) updates.className = className;
    if (section) updates.section = section;

    const updateBlock = classChain.addClassUpdate({
      updateType: 'metadata_update',
      updates: updates,
      updatedBy: updatedBy || 'admin'
    });

    // Update database
    if (className) classDoc.className = className;
    if (section) classDoc.section = section;
    classDoc.updatedBy = updatedBy || 'admin';
    
    classDoc.chainData.latestHash = classChain.getLatestHash();
    classDoc.chainData.totalBlocks = classChain.chain.length;

    await classDoc.save();

    res.status(200).json({
      success: true,
      message: 'Class updated successfully (new block added)',
      data: {
        class: classDoc,
        updateBlock: updateBlock.toJSON(),
        blockchain: {
          totalBlocks: classChain.chain.length,
          latestHash: classChain.getLatestHash()
        }
      }
    });
  } catch (error) {
    console.error('Error updating class:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update class',
      error: error.message
    });
  }
};

/**
 * @route   DELETE /api/classes/:id
 * @desc    Delete class (soft delete - adds deletion block)
 * @access  Admin
 */
const deleteClass = async (req, res) => {
  try {
    const { id } = req.params;
    const { deletedBy } = req.body;

    const classDoc = await Class.findOne({ classId: id.toUpperCase() });

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Get blockchain
    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(classDoc.departmentId);
    
    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Department blockchain not found'
      });
    }

    const classChain = deptChain.getClassChain(id.toUpperCase());

    if (!classChain) {
      return res.status(404).json({
        success: false,
        message: 'Class blockchain not found'
      });
    }

    // Add deletion block to blockchain
    const deletionBlock = classChain.deleteClass(deletedBy || 'admin');

    // Update database (soft delete)
    await classDoc.markAsDeleted(deletedBy || 'admin');

    // Update chain data
    classDoc.chainData.latestHash = classChain.getLatestHash();
    classDoc.chainData.totalBlocks = classChain.chain.length;
    await classDoc.save();

    // Update department class count
    const department = await Department.findOne({ departmentId: classDoc.departmentId });
    if (department) {
      await department.decrementClassCount();
    }

    res.status(200).json({
      success: true,
      message: 'Class deleted successfully (deletion block added)',
      data: {
        class: classDoc,
        deletionBlock: deletionBlock.toJSON(),
        blockchain: {
          totalBlocks: classChain.chain.length,
          latestHash: classChain.getLatestHash()
        }
      }
    });
  } catch (error) {
    console.error('Error deleting class:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete class',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/classes/search/:term
 * @desc    Search classes by name
 * @access  Public
 */
const searchClasses = async (req, res) => {
  try {
    const { term } = req.params;
    const { departmentId } = req.query;

    const classes = await Class.searchByName(
      term,
      departmentId ? departmentId.toUpperCase() : null
    );

    res.status(200).json({
      success: true,
      count: classes.length,
      data: classes
    });
  } catch (error) {
    console.error('Error searching classes:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search classes',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/classes/:id/blockchain
 * @desc    Get complete blockchain for a class
 * @access  Public
 */
const getClassBlockchain = async (req, res) => {
  try {
    const { id } = req.params;

    const classDoc = await Class.findOne({ classId: id.toUpperCase() });

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(classDoc.departmentId);
    
    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Department blockchain not found'
      });
    }

    const classChain = deptChain.getClassChain(id.toUpperCase());

    if (!classChain) {
      return res.status(404).json({
        success: false,
        message: 'Class blockchain not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        classId: id.toUpperCase(),
        className: classDoc.className,
        departmentId: classDoc.departmentId,
        blockchain: classChain.toJSON(),
        validation: classChain.isChainValid()
      }
    });
  } catch (error) {
    console.error('Error fetching class blockchain:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch blockchain',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/classes/:id/validate
 * @desc    Validate class blockchain and all child chains
 * @access  Public
 */
const validateClass = async (req, res) => {
  try {
    const { id } = req.params;

    const classDoc = await Class.findOne({ classId: id.toUpperCase() });

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(classDoc.departmentId);
    
    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Department blockchain not found'
      });
    }

    const classChain = deptChain.getClassChain(id.toUpperCase());

    if (!classChain) {
      return res.status(404).json({
        success: false,
        message: 'Class blockchain not found'
      });
    }

    const validation = classChain.validateFullHierarchy();

    res.status(200).json({
      success: true,
      data: validation
    });
  } catch (error) {
    console.error('Error validating class:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to validate class',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/classes/:id/history
 * @desc    Get complete history of class changes
 * @access  Public
 */
const getClassHistory = async (req, res) => {
  try {
    const { id } = req.params;

    const classDoc = await Class.findOne({ classId: id.toUpperCase() });

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(classDoc.departmentId);
    
    if (!deptChain) {
      return res.status(404).json({
        success: false,
        message: 'Department blockchain not found'
      });
    }

    const classChain = deptChain.getClassChain(id.toUpperCase());

    if (!classChain) {
      return res.status(404).json({
        success: false,
        message: 'Class blockchain not found'
      });
    }

    const history = classChain.getClassHistory();

    res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    console.error('Error fetching class history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch class history',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/classes/:id/stats
 * @desc    Get class statistics
 * @access  Public
 */
const getClassStats = async (req, res) => {
  try {
    const { id } = req.params;

    const classDoc = await Class.findOne({ classId: id.toUpperCase() });

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Get student count
    const totalStudents = await Student.countDocuments({
      classId: id.toUpperCase(),
      status: 'active'
    });

    const departmentChains = getDepartmentChains();
    const deptChain = departmentChains.get(classDoc.departmentId);
    let blockchainStats = null;

    if (deptChain) {
      const classChain = deptChain.getClassChain(id.toUpperCase());
      if (classChain) {
        blockchainStats = {
          totalBlocks: classChain.chain.length,
          latestHash: classChain.getLatestHash(),
          isValid: classChain.isChainValid().valid
        };
      }
    }

    res.status(200).json({
      success: true,
      data: {
        classId: classDoc.classId,
        className: classDoc.className,
        departmentName: classDoc.departmentName,
        status: classDoc.status,
        totalStudents: totalStudents,
        totalAttendance: classDoc.stats.totalAttendance,
        averageAttendance: classDoc.stats.averageAttendance,
        blockchain: blockchainStats
      }
    });
  } catch (error) {
    console.error('Error fetching class stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch class statistics',
      error: error.message
    });
  }
};

module.exports = {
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
};