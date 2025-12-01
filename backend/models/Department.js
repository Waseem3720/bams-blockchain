const mongoose = require('mongoose');

/**
 * Department Schema
 * Stores metadata and references to blockchain data
 */
const DepartmentSchema = new mongoose.Schema(
  {
    departmentId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    departmentName: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: ''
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
      totalClasses: {
        type: Number,
        default: 0
      },
      totalStudents: {
        type: Number,
        default: 0
      },
      totalAttendance: {
        type: Number,
        default: 0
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
    timestamps: true // Adds createdAt and updatedAt automatically
  }
);

// Indexes for faster queries
DepartmentSchema.index({ departmentId: 1 });
DepartmentSchema.index({ departmentName: 1 });
DepartmentSchema.index({ status: 1 });

// Virtual for checking if active
DepartmentSchema.virtual('isActive').get(function() {
  return this.status === 'active';
});

// Method to update blockchain data
DepartmentSchema.methods.updateChainData = function(chainData) {
  this.chainData = {
    ...this.chainData,
    ...chainData
  };
  return this.save();
};

// Method to increment class count
DepartmentSchema.methods.incrementClassCount = function() {
  this.stats.totalClasses += 1;
  return this.save();
};

// Method to decrement class count
DepartmentSchema.methods.decrementClassCount = function() {
  if (this.stats.totalClasses > 0) {
    this.stats.totalClasses -= 1;
  }
  return this.save();
};

// Method to update student count
DepartmentSchema.methods.updateStudentCount = function(count) {
  this.stats.totalStudents = count;
  return this.save();
};

// Method to increment attendance count
DepartmentSchema.methods.incrementAttendanceCount = function() {
  this.stats.totalAttendance += 1;
  return this.save();
};

// Method to mark as deleted
DepartmentSchema.methods.markAsDeleted = function(deletedBy = 'admin') {
  this.status = 'deleted';
  this.deletedBy = deletedBy;
  this.deletedAt = new Date();
  return this.save();
};

// Static method to find active departments
DepartmentSchema.statics.findActive = function() {
  return this.find({ status: 'active' });
};

// Static method to search departments
DepartmentSchema.statics.searchByName = function(searchTerm) {
  return this.find({
    departmentName: { $regex: searchTerm, $options: 'i' }
  });
};

// Pre-save middleware
DepartmentSchema.pre('save', function(next) {
  // Convert departmentId to uppercase for consistency
  if (this.isModified('departmentId')) {
    this.departmentId = this.departmentId.toUpperCase();
  }
  next();
});

// toJSON transformation
DepartmentSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

const Department = mongoose.model('Department', DepartmentSchema);

module.exports = Department;