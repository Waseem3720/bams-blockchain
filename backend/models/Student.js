const mongoose = require('mongoose');

/**
 * Student Schema
 * Stores metadata and references to blockchain data
 */
const StudentSchema = new mongoose.Schema(
  {
    studentId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    studentName: {
      type: String,
      required: true,
      trim: true
    },
    rollNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    email: {
      type: String,
      default: '',
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      default: '',
      trim: true
    },
    // Parent references
    departmentId: {
      type: String,
      required: true,
      ref: 'Department'
    },
    departmentName: {
      type: String,
      required: true
    },
    classId: {
      type: String,
      required: true,
      ref: 'Class'
    },
    className: {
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
        required: true // Links to class chain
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
      enum: ['active', 'deleted', 'suspended'],
      default: 'active'
    },
    // Attendance Statistics
    attendanceStats: {
      totalRecords: {
        type: Number,
        default: 0
      },
      present: {
        type: Number,
        default: 0
      },
      absent: {
        type: Number,
        default: 0
      },
      leave: {
        type: Number,
        default: 0
      },
      percentage: {
        type: Number,
        default: 0
      },
      lastMarked: {
        type: Date,
        default: null
      }
    },
    // Additional student info
    enrollmentDate: {
      type: Date,
      default: Date.now
    },
    dateOfBirth: {
      type: Date,
      default: null
    },
    address: {
      type: String,
      default: ''
    },
    guardianName: {
      type: String,
      default: ''
    },
    guardianPhone: {
      type: String,
      default: ''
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
StudentSchema.index({ studentId: 1 });
StudentSchema.index({ rollNumber: 1 });
StudentSchema.index({ departmentId: 1 });
StudentSchema.index({ classId: 1 });
StudentSchema.index({ status: 1 });
StudentSchema.index({ studentName: 1 });
StudentSchema.index({ departmentId: 1, classId: 1 });
StudentSchema.index({ classId: 1, status: 1 });

// Virtual for checking if active
StudentSchema.virtual('isActive').get(function() {
  return this.status === 'active';
});

// Virtual for full name with roll number
StudentSchema.virtual('displayName').get(function() {
  return `${this.studentName} (${this.rollNumber})`;
});

// Method to update blockchain data
StudentSchema.methods.updateChainData = function(chainData) {
  this.chainData = {
    ...this.chainData,
    ...chainData
  };
  return this.save();
};

// Method to update attendance statistics
StudentSchema.methods.updateAttendanceStats = function(stats) {
  this.attendanceStats = {
    ...this.attendanceStats,
    ...stats
  };
  
  // Calculate percentage if total records exist
  if (this.attendanceStats.totalRecords > 0) {
    this.attendanceStats.percentage = parseFloat(
      ((this.attendanceStats.present / this.attendanceStats.totalRecords) * 100).toFixed(2)
    );
  }
  
  this.attendanceStats.lastMarked = new Date();
  return this.save();
};

// Method to increment attendance count
StudentSchema.methods.incrementAttendance = function(status) {
  this.attendanceStats.totalRecords += 1;
  
  if (status === 'Present') {
    this.attendanceStats.present += 1;
  } else if (status === 'Absent') {
    this.attendanceStats.absent += 1;
  } else if (status === 'Leave') {
    this.attendanceStats.leave += 1;
  }
  
  // Recalculate percentage
  if (this.attendanceStats.totalRecords > 0) {
    this.attendanceStats.percentage = parseFloat(
      ((this.attendanceStats.present / this.attendanceStats.totalRecords) * 100).toFixed(2)
    );
  }
  
  this.attendanceStats.lastMarked = new Date();
  return this.save();
};

// Method to mark as deleted
StudentSchema.methods.markAsDeleted = function(deletedBy = 'admin') {
  this.status = 'deleted';
  this.deletedBy = deletedBy;
  this.deletedAt = new Date();
  return this.save();
};

// Method to suspend student
StudentSchema.methods.suspend = function(suspendedBy = 'admin') {
  this.status = 'suspended';
  this.updatedBy = suspendedBy;
  return this.save();
};

// Method to activate student
StudentSchema.methods.activate = function(activatedBy = 'admin') {
  this.status = 'active';
  this.updatedBy = activatedBy;
  return this.save();
};

// Static method to find active students
StudentSchema.statics.findActive = function() {
  return this.find({ status: 'active' });
};

// Static method to find students by class
StudentSchema.statics.findByClass = function(classId, activeOnly = true) {
  const query = { classId };
  if (activeOnly) {
    query.status = 'active';
  }
  return this.find(query);
};

// Static method to find students by department
StudentSchema.statics.findByDepartment = function(departmentId, activeOnly = true) {
  const query = { departmentId };
  if (activeOnly) {
    query.status = 'active';
  }
  return this.find(query);
};

// Static method to search students by name
StudentSchema.statics.searchByName = function(searchTerm, classId = null) {
  const query = {
    studentName: { $regex: searchTerm, $options: 'i' }
  };
  if (classId) {
    query.classId = classId;
  }
  return this.find(query);
};

// Static method to search students by roll number
StudentSchema.statics.searchByRollNumber = function(searchTerm, classId = null) {
  const query = {
    rollNumber: { $regex: searchTerm, $options: 'i' }
  };
  if (classId) {
    query.classId = classId;
  }
  return this.find(query);
};

// Static method to get low attendance students
StudentSchema.statics.getLowAttendanceStudents = function(threshold = 75, classId = null) {
  const query = {
    'attendanceStats.percentage': { $lt: threshold },
    status: 'active'
  };
  if (classId) {
    query.classId = classId;
  }
  return this.find(query).sort({ 'attendanceStats.percentage': 1 });
};

// Static method to get student statistics
StudentSchema.statics.getStudentStatistics = async function(studentId) {
  const student = await this.findOne({ studentId });
  if (!student) return null;

  return {
    studentId: student.studentId,
    studentName: student.studentName,
    rollNumber: student.rollNumber,
    className: student.className,
    departmentName: student.departmentName,
    attendanceStats: student.attendanceStats,
    status: student.status
  };
};

// Pre-save middleware
StudentSchema.pre('save', function(next) {
  // Convert IDs to uppercase for consistency
  if (this.isModified('studentId')) {
    this.studentId = this.studentId.toUpperCase();
  }
  
  if (this.isModified('rollNumber')) {
    this.rollNumber = this.rollNumber.toUpperCase();
  }
  
  if (this.isModified('departmentId')) {
    this.departmentId = this.departmentId.toUpperCase();
  }
  
  if (this.isModified('classId')) {
    this.classId = this.classId.toUpperCase();
  }
  
  next();
});

// Post-save middleware to update class and department statistics
StudentSchema.post('save', async function(doc) {
  try {
    const Class = mongoose.model('Class');
    const Department = mongoose.model('Department');
    
    // Update class statistics
    const classDoc = await Class.findOne({ classId: doc.classId });
    if (classDoc) {
      const activeStudentCount = await mongoose.model('Student').countDocuments({
        classId: doc.classId,
        status: 'active'
      });
      
      classDoc.stats.totalStudents = activeStudentCount;
      await classDoc.save();
    }
    
    // Update department statistics
    const department = await Department.findOne({ departmentId: doc.departmentId });
    if (department) {
      const totalStudents = await mongoose.model('Student').countDocuments({
        departmentId: doc.departmentId,
        status: 'active'
      });
      
      department.stats.totalStudents = totalStudents;
      await department.save();
    }
  } catch (error) {
    console.error('Error updating statistics:', error);
  }
});

// toJSON transformation
StudentSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

const Student = mongoose.model('Student', StudentSchema);

module.exports = Student;