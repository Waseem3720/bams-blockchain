const mongoose = require('mongoose');

/**
 * Class Schema
 * Stores metadata and references to blockchain data
 */
const ClassSchema = new mongoose.Schema(
  {
    classId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    className: {
      type: String,
      required: true,
      trim: true
    },
    section: {
      type: String,
      default: 'A',
      trim: true
    },
    // Parent department reference
    departmentId: {
      type: String,
      required: true,
      ref: 'Department'
    },
    departmentName: {
      type: String,
      required: true
    },
    // Blockchain references
    chainData: {
      genesisHash: {
        type: String,
        required: true
      },
      latestHash: {
        type: String,
        required: true
      },
      parentChainHash: {
        type: String,
        required: true // Links to department chain
      },
      totalBlocks: {
        type: Number,
        default: 1
      },
      difficulty: {
        type: Number,
        default: 4
      }
    },
    // Status tracking
    status: {
      type: String,
      enum: ['active', 'deleted'],
      default: 'active'
    },
    // Statistics
    stats: {
      totalStudents: {
        type: Number,
        default: 0
      },
      totalAttendance: {
        type: Number,
        default: 0
      },
      averageAttendance: {
        type: Number,
        default: 0
      }
    },
    // Schedule information (optional)
    schedule: {
      semester: {
        type: String,
        default: ''
      },
      year: {
        type: Number,
        default: new Date().getFullYear()
      },
      startDate: {
        type: Date,
        default: null
      },
      endDate: {
        type: Date,
        default: null
      }
    },
    // Metadata
    createdBy: {
      type: String,
      default: 'admin'
    },
    updatedBy: {
      type: String,
      default: 'admin'
    },
    deletedBy: {
      type: String,
      default: null
    },
    deletedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Compound indexes for faster queries
ClassSchema.index({ classId: 1 });
ClassSchema.index({ departmentId: 1 });
ClassSchema.index({ className: 1 });
ClassSchema.index({ status: 1 });
ClassSchema.index({ departmentId: 1, status: 1 });

// Virtual for checking if active
ClassSchema.virtual('isActive').get(function() {
  return this.status === 'active';
});

// Virtual for full class name
ClassSchema.virtual('fullName').get(function() {
  return `${this.className} - Section ${this.section}`;
});

// Method to update blockchain data
ClassSchema.methods.updateChainData = function(chainData) {
  this.chainData = {
    ...this.chainData,
    ...chainData
  };
  return this.save();
};

// Method to increment student count
ClassSchema.methods.incrementStudentCount = function() {
  this.stats.totalStudents += 1;
  return this.save();
};

// Method to decrement student count
ClassSchema.methods.decrementStudentCount = function() {
  if (this.stats.totalStudents > 0) {
    this.stats.totalStudents -= 1;
  }
  return this.save();
};

// Method to increment attendance count
ClassSchema.methods.incrementAttendanceCount = function() {
  this.stats.totalAttendance += 1;
  return this.save();
};

// Method to update average attendance
ClassSchema.methods.updateAverageAttendance = function(average) {
  this.stats.averageAttendance = average;
  return this.save();
};

// Method to mark as deleted
ClassSchema.methods.markAsDeleted = function(deletedBy = 'admin') {
  this.status = 'deleted';
  this.deletedBy = deletedBy;
  this.deletedAt = new Date();
  return this.save();
};

// Static method to find active classes
ClassSchema.statics.findActive = function() {
  return this.find({ status: 'active' });
};

// Static method to find classes by department
ClassSchema.statics.findByDepartment = function(departmentId, activeOnly = true) {
  const query = { departmentId };
  if (activeOnly) {
    query.status = 'active';
  }
  return this.find(query);
};

// Static method to search classes
ClassSchema.statics.searchByName = function(searchTerm, departmentId = null) {
  const query = {
    className: { $regex: searchTerm, $options: 'i' }
  };
  if (departmentId) {
    query.departmentId = departmentId;
  }
  return this.find(query);
};

// Static method to get class statistics
ClassSchema.statics.getClassStatistics = async function(classId) {
  const classDoc = await this.findOne({ classId });
  if (!classDoc) return null;

  return {
    classId: classDoc.classId,
    className: classDoc.className,
    departmentName: classDoc.departmentName,
    totalStudents: classDoc.stats.totalStudents,
    totalAttendance: classDoc.stats.totalAttendance,
    averageAttendance: classDoc.stats.averageAttendance,
    status: classDoc.status
  };
};

// Pre-save middleware
ClassSchema.pre('save', function(next) {
  // Convert classId to uppercase for consistency
  if (this.isModified('classId')) {
    this.classId = this.classId.toUpperCase();
  }
  
  // Convert departmentId to uppercase
  if (this.isModified('departmentId')) {
    this.departmentId = this.departmentId.toUpperCase();
  }
  
  next();
});

// Post-save middleware to update department statistics
ClassSchema.post('save', async function(doc) {
  try {
    const Department = mongoose.model('Department');
    const department = await Department.findOne({ departmentId: doc.departmentId });
    
    if (department) {
      // Count total active classes in this department
      const activeClassCount = await mongoose.model('Class').countDocuments({
        departmentId: doc.departmentId,
        status: 'active'
      });
      
      department.stats.totalClasses = activeClassCount;
      await department.save();
    }
  } catch (error) {
    console.error('Error updating department statistics:', error);
  }
});

// toJSON transformation
ClassSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

const Class = mongoose.model('Class', ClassSchema);

module.exports = Class;